/* ============================================================================
 * SENTRA Elevator RFID Access Controller — Firmware v2.4
 * ============================================================================
 * Project:    Lyceum International School Elevator Access Control
 * Hardware:   RFID LEFT CONTROLLER PCB (RAT'S BD / Shieldit)
 * Date:       April 2026
 * Author:     CapeC Consulting for RAT'S BD
 *
 * v2.4 CHANGELOG — Wiegand noise rejection:
 *
 *  [J] ISR-level inter-bit debounce. Real Wiegand bits arrive every ~1-2 ms;
 *      RF noise glitches arrive in bursts 10-50 us apart. Any falling edge
 *      within WIEGAND_MIN_BIT_GAP_US (300 us default) of the previous one
 *      is rejected as noise. Kills ~95% of WiFi RF coupling without
 *      touching legitimate card data.
 *
 *  [K] Squelched short-frame logging. Frames with fewer than 20 bits are
 *      almost always pure noise (not a card read at all), so they no longer
 *      spam the Serial monitor. They're still counted though — see [L].
 *
 *  [L] Noise diagnostics in /api/status:
 *        noise_edges      — total rejected bit-level edges
 *        noise_frames     — total short frames discarded silently
 *      If these numbers keep climbing after the reader is physically still,
 *      you have ongoing RF pickup and should consider the hardware fix.
 *
 *  HARDWARE FIX (strongly recommended for noisy installs):
 *      Solder a 1 nF (1000 pF / "102") ceramic capacitor from each Wiegand
 *      line to GND at the X3 terminal:
 *         - one cap from the D0 pin to the GND pin
 *         - one cap from the D1 pin to the GND pin
 *      With the existing R3/R4 10 kΩ pullups this forms a low-pass filter
 *      with a 16 kHz cutoff — real Wiegand bits pass through, 2.4 GHz
 *      WiFi trash does not.
 *
 * v2.3 CHANGELOG (kept):
 *  [E] INDEX_HTML streamed from flash (zero-heap GET /)
 *  [F] JSON responses use static 4 KB BSS buffer
 *  [G] WiFi AP started with persistent=false, WIFI_PS_NONE
 *  [H] /api/status reports free_heap + min_heap
 *  [I] /favicon.ico fast 204
 *
 * v2.2 CHANGELOG (kept):
 *  [A] Default admin card seeded: UID 3431734, floors 1,2,4,6,8
 *  [B] Admin cards also grant floor access in the same swipe
 *  [C] WiFi AP fallback when Ethernet cable not connected
 *  [D] Generic Client& HTTP handler serves both transports
 *
 * v2.1 CHANGELOG (kept):
 *  [1] Card DB cached in RAM
 *  [2] mqtt.connect() blocking capped to 1 s
 *  [3] HTTP idle wait cut to 300 ms
 *  [4] loop() prioritises card processing
 *  [5] Access-granted flash 500→200 ms
 *
 * LIBRARIES REQUIRED:
 *  - Ethernet (by Arduino; v2.0.2+)
 *  - PubSubClient (by Nick O'Leary; v2.8+)
 *  - ArduinoJson (by Benoit Blanchon; v6.21+)
 *  - WiFi, LittleFS (built into ESP32 core)
 * ============================================================================ */

#include <Arduino.h>
#include <SPI.h>
#include <Ethernet.h>
#include <EthernetUdp.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <LittleFS.h>
#include <ArduinoJson.h>
#include <Update.h>

#include "config.h"

// ============================================================================
// PIN DEFINITIONS
// ============================================================================
#define PIN_WIEGAND_D0    34
#define PIN_WIEGAND_D1    35
#define PIN_LED_GREEN      2
#define PIN_LED_RED        4
#define PIN_BUZZER        15
#define PIN_W5500_CS       5

#define PIN_FLOOR_1       13
#define PIN_FLOOR_2       12
#define PIN_FLOOR_3       14
#define PIN_FLOOR_4       27
#define PIN_FLOOR_5       26
#define PIN_FLOOR_6       25
#define PIN_FLOOR_7       33
#define PIN_FLOOR_8       32

const uint8_t FLOOR_PINS[NUM_FLOORS] = {
  PIN_FLOOR_1, PIN_FLOOR_2, PIN_FLOOR_3, PIN_FLOOR_4,
  PIN_FLOOR_5, PIN_FLOOR_6, PIN_FLOOR_7, PIN_FLOOR_8
};

// ============================================================================
// LOGIC LEVEL MACROS
// ============================================================================
#define RELAY_ON      LOW
#define RELAY_OFF     HIGH
#define LED_ON        HIGH
#define LED_OFF       LOW
#define BUZZER_ON     HIGH
#define BUZZER_OFF    LOW

#define MQTT_CONNECT_TIMEOUT_MS   1000UL
#define MQTT_RECONNECT_INTERVAL   10000UL
#define HTTP_REQUEST_WAIT_MS      300UL

// v2.4: Wiegand noise rejection tunables
// Minimum µs between consecutive accepted edges. Real Wiegand bits are
// spaced 1000-2000 µs apart; noise bursts fire every 10-50 µs. If you're
// still seeing noise-driven frames, raise to 500 µs. If your reader is
// very fast and you get dropped bits, lower to 200 µs.
#define WIEGAND_MIN_BIT_GAP_US    300UL

// Frames shorter than this many bits are logged silently (noise, not a card)
#define WIEGAND_MIN_LOG_BITS      20

// ============================================================================
// DEFAULT ADMIN CARD
// ============================================================================
#define DEFAULT_ADMIN_UID      3431734UL
#define DEFAULT_ADMIN_NAME     "Admin"

static const uint8_t DEFAULT_ADMIN_FLOORS[]      = { 1, 2, 4, 6, 8 };
static const uint8_t DEFAULT_ADMIN_FLOORS_COUNT  = sizeof(DEFAULT_ADMIN_FLOORS);

// ============================================================================
// NETWORK MODE
// ============================================================================
enum NetworkMode { NET_NONE, NET_ETHERNET, NET_WIFI_AP };

// ============================================================================
// GLOBAL STATE
// ============================================================================
struct SystemState {
  bool        healthy              = false;
  NetworkMode net_mode             = NET_NONE;
  bool        mqtt_connected       = false;
  bool        littlefs_mounted     = false;
  bool        admin_mode           = false;
  uint32_t    admin_mode_entered   = 0;
  uint32_t    last_card_uid        = 0;
  uint32_t    last_card_time       = 0;
  uint32_t    last_mqtt_attempt    = 0;
  uint32_t    last_link_check      = 0;
  uint32_t    uptime_start         = 0;
  uint32_t    cards_read           = 0;
  uint32_t    access_granted_count = 0;
  uint32_t    access_denied_count  = 0;
  IPAddress   local_ip;
  char        fault_message[64]    = {0};
} state;

static char jsonBuf[4096];

// ============================================================================
// WIEGAND 26-BIT READER (v2.4: noise-immune ISRs)
// ============================================================================
volatile uint64_t wiegand_data        = 0;
volatile uint8_t  wiegand_bit_count   = 0;
volatile uint32_t wiegand_last_bit_us = 0;

// v2.4 diagnostics — volatile because ISRs update them
volatile uint32_t wiegand_noise_edges  = 0;   // debounce rejections
volatile uint32_t wiegand_noise_frames = 0;   // short silent-log frames

void IRAM_ATTR onWiegandD0() {
  uint32_t now = micros();
  // v2.4: reject edges too close to the previous one (noise burst)
  if (wiegand_bit_count > 0 && (now - wiegand_last_bit_us) < WIEGAND_MIN_BIT_GAP_US) {
    wiegand_noise_edges++;
    return;
  }
  wiegand_data <<= 1;
  wiegand_bit_count++;
  wiegand_last_bit_us = now;
}

void IRAM_ATTR onWiegandD1() {
  uint32_t now = micros();
  if (wiegand_bit_count > 0 && (now - wiegand_last_bit_us) < WIEGAND_MIN_BIT_GAP_US) {
    wiegand_noise_edges++;
    return;
  }
  wiegand_data = (wiegand_data << 1) | 1ULL;
  wiegand_bit_count++;
  wiegand_last_bit_us = now;
}

uint32_t wiegandPoll() {
  if (wiegand_bit_count == 0) return 0;
  if ((micros() - wiegand_last_bit_us) < 25000UL) return 0;

  noInterrupts();
  uint64_t data  = wiegand_data;
  uint8_t  count = wiegand_bit_count;
  wiegand_data = 0;
  wiegand_bit_count = 0;
  interrupts();

  if (count != 26) {
    // v2.4: squelch tiny noise frames to keep the log readable
    if (count >= WIEGAND_MIN_LOG_BITS) {
      Serial.printf("[WIEGAND] Bad frame: %u bits (noise edges rejected: %lu)\n",
                    count, (unsigned long)wiegand_noise_edges);
    } else {
      wiegand_noise_frames++;
    }
    return 0;
  }
  return (uint32_t)((data >> 1) & 0xFFFFFF);
}

// ============================================================================
// LED / BUZZER HELPERS
// ============================================================================
void setHealthyLED(bool on) { digitalWrite(PIN_LED_GREEN, on ? LED_ON : LED_OFF); }
void setRedLED    (bool on) { digitalWrite(PIN_LED_RED,   on ? LED_ON : LED_OFF); }

void beep(uint16_t ms) {
  digitalWrite(PIN_BUZZER, BUZZER_ON);
  delay(ms);
  digitalWrite(PIN_BUZZER, BUZZER_OFF);
}

void doubleBeep() { beep(60); delay(70); beep(60); }

void longDenyBeep() {
  digitalWrite(PIN_BUZZER, BUZZER_ON);
  delay(600);
  digitalWrite(PIN_BUZZER, BUZZER_OFF);
}

void enterFaultState(const char* message) {
  strncpy(state.fault_message, message, sizeof(state.fault_message) - 1);
  state.healthy = false;
  Serial.printf("\n[FAULT] %s\n", message);
  setHealthyLED(false);
  setRedLED(true);
  for (uint8_t i = 0; i < NUM_FLOORS; i++) digitalWrite(FLOOR_PINS[i], RELAY_OFF);
  while (true) {
    digitalWrite(PIN_BUZZER, BUZZER_ON);  delay(200);
    digitalWrite(PIN_BUZZER, BUZZER_OFF); delay(800);
    yield();
  }
}

void updateStatusLEDs() {
  if (!state.healthy) return;
  setHealthyLED(true);
  setRedLED(true);
}

// ============================================================================
// CARD DATABASE
// ============================================================================
static const char* CARD_DB_PATH = "/cards.json";
static const char* LOG_PATH     = "/events.log";

static DynamicJsonDocument cardDb(8192);
static bool                cardDbLoaded = false;

bool dbReload() {
  cardDb.clear();
  File f = LittleFS.open(CARD_DB_PATH, "r");
  if (!f) {
    cardDb.createNestedArray("admin");
    cardDb.createNestedObject("cards");
    cardDbLoaded = true;
    return true;
  }
  DeserializationError err = deserializeJson(cardDb, f);
  f.close();
  if (err) {
    Serial.printf("[DB] parse error: %s\n", err.c_str());
    cardDb.clear();
    cardDb.createNestedArray("admin");
    cardDb.createNestedObject("cards");
    cardDbLoaded = true;
    return false;
  }
  cardDbLoaded = true;
  return true;
}

bool dbFlush() {
  File f = LittleFS.open(CARD_DB_PATH, "w");
  if (!f) { Serial.println("[DB] cannot open cards.json for write"); return false; }
  size_t n = serializeJson(cardDb, f);
  f.close();
  Serial.printf("[DB] saved %u bytes\n", (unsigned)n);
  return n > 0;
}

bool isAdminCard(uint32_t uid) {
  if (!cardDbLoaded) return false;
  for (JsonVariant v : cardDb["admin"].as<JsonArray>()) {
    if (v.as<uint32_t>() == uid) return true;
  }
  return false;
}

uint8_t getFloorMaskForCard(uint32_t uid) {
  if (!cardDbLoaded) return 0;
  char key[16]; snprintf(key, sizeof(key), "%u", uid);
  JsonObject entry = cardDb["cards"][key];
  if (entry.isNull()) return 0;
  uint8_t mask = 0;
  for (JsonVariant f : entry["floors"].as<JsonArray>()) {
    uint8_t fnum = f.as<uint8_t>();
    if (fnum >= 1 && fnum <= NUM_FLOORS) mask |= (1 << (fnum - 1));
  }
  return mask;
}

void getCardName(uint32_t uid, char* out, size_t outlen) {
  if (!cardDbLoaded) { strncpy(out, "Unknown", outlen); out[outlen-1]=0; return; }
  char key[16]; snprintf(key, sizeof(key), "%u", uid);
  JsonObject entry = cardDb["cards"][key];
  if (entry.isNull()) { strncpy(out, "Unknown", outlen); out[outlen-1]=0; return; }
  const char* name = entry["name"] | "Unnamed";
  strncpy(out, name, outlen);
  out[outlen-1] = 0;
}

bool addOrUpdateCard(uint32_t uid, const char* name, const uint8_t* floors, uint8_t nfloors) {
  if (!cardDbLoaded) return false;
  char key[16]; snprintf(key, sizeof(key), "%u", uid);
  if (cardDb["cards"].containsKey(key)) cardDb["cards"].remove(key);
  JsonObject entry = cardDb["cards"].createNestedObject(key);
  entry["name"] = name;
  JsonArray arr = entry.createNestedArray("floors");
  for (uint8_t i = 0; i < nfloors; i++) {
    if (floors[i] >= 1 && floors[i] <= NUM_FLOORS) arr.add(floors[i]);
  }
  if (!dbFlush()) return false;
  dbReload();
  return true;
}

bool removeCard(uint32_t uid) {
  if (!cardDbLoaded) return false;
  char key[16]; snprintf(key, sizeof(key), "%u", uid);
  if (!cardDb["cards"].containsKey(key)) return false;
  cardDb["cards"].remove(key);
  if (!dbFlush()) return false;
  dbReload();
  return true;
}

void seedDefaultAdminCard() {
  if (!cardDbLoaded) return;

  bool in_admin_list = false;
  for (JsonVariant v : cardDb["admin"].as<JsonArray>()) {
    if (v.as<uint32_t>() == DEFAULT_ADMIN_UID) { in_admin_list = true; break; }
  }
  if (!in_admin_list) {
    cardDb["admin"].add(DEFAULT_ADMIN_UID);
    Serial.printf("[DB] Added UID %lu to admin list\n", (unsigned long)DEFAULT_ADMIN_UID);
  }

  char key[16]; snprintf(key, sizeof(key), "%lu", (unsigned long)DEFAULT_ADMIN_UID);
  bool needs_card_entry = !cardDb["cards"].containsKey(key);
  if (needs_card_entry) {
    JsonObject entry = cardDb["cards"].createNestedObject(key);
    entry["name"] = DEFAULT_ADMIN_NAME;
    JsonArray arr = entry.createNestedArray("floors");
    for (uint8_t i = 0; i < DEFAULT_ADMIN_FLOORS_COUNT; i++) arr.add(DEFAULT_ADMIN_FLOORS[i]);
    Serial.printf("[DB] Added default admin card UID=%lu floors=", (unsigned long)DEFAULT_ADMIN_UID);
    for (uint8_t i = 0; i < DEFAULT_ADMIN_FLOORS_COUNT; i++) {
      Serial.printf("%u%s", DEFAULT_ADMIN_FLOORS[i],
                    i + 1 < DEFAULT_ADMIN_FLOORS_COUNT ? "," : "\n");
    }
  }

  if (!in_admin_list || needs_card_entry) {
    dbFlush();
    dbReload();
  }
}

void logEvent(const char* kind, uint32_t uid, const char* extra) {
  File f = LittleFS.open(LOG_PATH, "a");
  if (!f) return;
  uint32_t ts = (millis() - state.uptime_start) / 1000;
  f.printf("%lu,%s,%u,%s\n", ts, kind, uid, extra ? extra : "");
  size_t sz = f.size();
  f.close();
  if (sz > 64UL * 1024UL) LittleFS.remove(LOG_PATH);
}

// ============================================================================
// RELAY CONTROL
// ============================================================================
struct FloorSession { uint8_t mask; uint32_t expire_at_ms; } floor_session = {0, 0};

void applyFloorMask(uint8_t mask) {
  for (uint8_t i = 0; i < NUM_FLOORS; i++) {
    bool enable = mask & (1 << i);
    digitalWrite(FLOOR_PINS[i], enable ? RELAY_ON : RELAY_OFF);
  }
}

void startFloorSession(uint8_t mask, uint32_t duration_ms) {
  floor_session.mask = mask;
  floor_session.expire_at_ms = millis() + duration_ms;
  applyFloorMask(mask);
  Serial.printf("[RELAY] Floor session start: mask=0x%02X for %lu ms\n", mask, duration_ms);
}

void tickFloorSession() {
  if (floor_session.mask == 0) return;
  if ((int32_t)(millis() - floor_session.expire_at_ms) >= 0) {
    floor_session.mask = 0;
    applyFloorMask(0);
    Serial.println("[RELAY] Floor session expired");
  }
}

// ============================================================================
// NETWORK
// ============================================================================
EthernetClient    ethClient;
PubSubClient      mqtt(ethClient);
EthernetServer    ethServer(80);
WiFiServer        wifiServer(80);

byte mac_address[6] = MAC_ADDRESS;

bool tryEthernet() {
  Ethernet.init(PIN_W5500_CS);
  pinMode(PIN_W5500_CS, OUTPUT);
  digitalWrite(PIN_W5500_CS, HIGH);

  Serial.println("[NET] W5500 init, trying DHCP...");
  if (Ethernet.begin(mac_address, 5000) == 0) {
    Serial.println("[NET] DHCP failed — using static fallback");
    IPAddress ip (STATIC_IP_A, STATIC_IP_B, STATIC_IP_C, STATIC_IP_D);
    IPAddress gw (GATEWAY_A,   GATEWAY_B,   GATEWAY_C,   GATEWAY_D);
    IPAddress sn (SUBNET_A,    SUBNET_B,    SUBNET_C,    SUBNET_D);
    IPAddress dns(DNS_A,       DNS_B,       DNS_C,       DNS_D);
    Ethernet.begin(mac_address, ip, dns, gw, sn);
  }
  delay(500);

  if (Ethernet.hardwareStatus() == EthernetNoHardware) {
    Serial.println("[NET] No W5500 hardware detected");
    return false;
  }
  if (Ethernet.linkStatus() == LinkOFF) {
    Serial.println("[NET] Ethernet cable not connected");
    return false;
  }

  ethClient.setConnectionTimeout(MQTT_CONNECT_TIMEOUT_MS);
  ethServer.begin();

  state.local_ip = Ethernet.localIP();
  Serial.print("[NET] IP: ");   Serial.println(Ethernet.localIP());
  Serial.println("[WEB] HTTP server (Ethernet) listening on port 80");
  return true;
}

bool startWiFiAP() {
#if WIFI_AP_ENABLED
  char ssid[48];
  snprintf(ssid, sizeof(ssid), "%s%s", WIFI_AP_SSID_PREFIX, DEVICE_ID);

  WiFi.persistent(false);
  WiFi.mode(WIFI_AP);

  bool ok = WiFi.softAP(ssid, WIFI_AP_PASSWORD, WIFI_AP_CHANNEL, /*hidden=*/0,
                        WIFI_AP_MAX_CLIENTS);
  if (!ok) { Serial.println("[WIFI] softAP() failed"); return false; }

  WiFi.setSleep(WIFI_PS_NONE);
  delay(200);

  state.local_ip = WiFi.softAPIP();
  Serial.printf("[WIFI] AP up: SSID=\"%s\"  PASS=\"%s\"\n", ssid, WIFI_AP_PASSWORD);
  Serial.print  ("[WIFI] Connect then browse to http://");
  Serial.print  (WiFi.softAPIP());
  Serial.println("/");
  wifiServer.begin();
  Serial.println("[WEB] HTTP server (WiFi-AP) listening on port 80");
  Serial.printf("[HEAP] Free after AP up: %u bytes\n", (unsigned)ESP.getFreeHeap());
  return true;
#else
  Serial.println("[WIFI] AP fallback disabled in config.h");
  return false;
#endif
}

void networkInit() {
  if (tryEthernet()) { state.net_mode = NET_ETHERNET; return; }
  if (startWiFiAP()) { state.net_mode = NET_WIFI_AP; return; }
  state.net_mode = NET_NONE;
  Serial.println("[NET] Offline mode (no Ethernet, no WiFi)");
}

void networkTick() {
  if (state.net_mode != NET_ETHERNET) return;
  if ((millis() - state.last_link_check) < 5000UL) return;
  state.last_link_check = millis();

  auto link = Ethernet.linkStatus();
  bool link_up = (link == LinkON);

  if (!link_up) {
    Serial.println("[NET] Link lost (reboot to use WiFi fallback)");
    state.mqtt_connected = false;
  } else {
    Ethernet.maintain();
  }
}

// --- MQTT -------------------------------------------------------------------
void mqttCallback(char* topic, byte* payload, unsigned int len) {
  String t(topic);
  String body; body.reserve(len + 1);
  for (unsigned int i = 0; i < len; i++) body += (char)payload[i];
  Serial.printf("[MQTT] RX %s: %s\n", topic, body.c_str());

  DynamicJsonDocument doc(512);
  if (deserializeJson(doc, body)) return;

  if (t.endsWith("/cmd/open")) {
    uint8_t floor = doc["floor"] | 0;
    uint32_t dur  = doc["duration"] | FLOOR_UNLOCK_MS;
    if (floor >= 1 && floor <= NUM_FLOORS) {
      startFloorSession(1 << (floor - 1), dur * 1000);
      beep(50);
    }
  } else if (t.endsWith("/cmd/reboot")) {
    Serial.println("[MQTT] Reboot requested");
    delay(500);
    ESP.restart();
  } else if (t.endsWith("/cmd/admin_mode")) {
    state.admin_mode = doc["enable"] | false;
    state.admin_mode_entered = millis();
    beep(state.admin_mode ? 150 : 30);
  }
}

bool mqttConnect() {
  if (state.net_mode != NET_ETHERNET) return false;
  if (strlen(MQTT_HOST) == 0) return false;
  if ((millis() - state.last_mqtt_attempt) < MQTT_RECONNECT_INTERVAL) return false;
  state.last_mqtt_attempt = millis();

  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  mqtt.setCallback(mqttCallback);
  mqtt.setSocketTimeout(2);

  char client_id[32];  snprintf(client_id, sizeof(client_id), "sentra-%s", DEVICE_ID);
  char will_topic[64]; snprintf(will_topic, sizeof(will_topic), "sentra/%s/status", DEVICE_ID);

  Serial.printf("[MQTT] Connecting to %s:%u (capped)...\n", MQTT_HOST, MQTT_PORT);
  uint32_t t0 = millis();
  bool ok = mqtt.connect(client_id, MQTT_USER, MQTT_PASS, will_topic, 0, true, "offline");
  uint32_t dt = millis() - t0;
  if (!ok) {
    Serial.printf("[MQTT] FAIL rc=%d (took %lu ms) — retry in %lu s\n",
                  mqtt.state(), dt, MQTT_RECONNECT_INTERVAL / 1000);
    state.mqtt_connected = false;
    return false;
  }
  state.mqtt_connected = true;
  mqtt.publish(will_topic, "online", true);

  char sub_topic[64]; snprintf(sub_topic, sizeof(sub_topic), "sentra/%s/cmd/#", DEVICE_ID);
  mqtt.subscribe(sub_topic);
  Serial.printf("[MQTT] OK (%lu ms), subscribed to %s\n", dt, sub_topic);
  return true;
}

void mqttPublishEvent(const char* event, uint32_t uid, const char* name,
                      uint8_t floor_mask, bool granted) {
  if (!state.mqtt_connected) return;
  char topic[64]; snprintf(topic, sizeof(topic), "sentra/%s/event", DEVICE_ID);

  StaticJsonDocument<256> doc;
  doc["event"]   = event;
  doc["uid"]     = uid;
  doc["name"]    = name;
  doc["floors"]  = floor_mask;
  doc["granted"] = granted;
  doc["ts"]      = (millis() - state.uptime_start) / 1000;

  char buf[256];
  size_t n = serializeJson(doc, buf, sizeof(buf));
  mqtt.publish(topic, buf, n);
}

// ============================================================================
// WEB UI
// ============================================================================
static const char INDEX_HTML[] PROGMEM = R"HTML(<!DOCTYPE html><html><head><meta charset="utf-8">
<title>SENTRA Admin</title>
<style>
body{font-family:system-ui,sans-serif;max-width:720px;margin:2rem auto;padding:1rem;color:#222}
h1{margin:0 0 .25rem}small{color:#888}
.card{border:1px solid #ddd;border-radius:8px;padding:1rem;margin-top:1rem}
table{width:100%;border-collapse:collapse}th,td{padding:.5rem;text-align:left;border-bottom:1px solid #eee}
input,button{font:inherit;padding:.5rem;border:1px solid #ccc;border-radius:4px}
button{background:#1565c0;color:#fff;border:0;cursor:pointer}
button.danger{background:#c62828}
label{display:block;margin:.5rem 0 .25rem;font-size:.9rem;color:#444}
.stat{display:inline-block;padding:.2rem .5rem;border-radius:4px;font-size:.85rem;margin-right:.25rem}
.ok{background:#c8e6c9;color:#1b5e20}.bad{background:#ffcdd2;color:#b71c1c}
.info{background:#bbdefb;color:#0d47a1}
.warn{background:#fff3cd;color:#856404}
</style></head><body>
<h1>SENTRA Elevator Controller</h1>
<small id="dev"></small>
<div class="card"><h2>Status</h2><div id="status">loading…</div></div>
<div class="card"><h2>Add / Update Card</h2>
  <label>Card UID (decimal):</label><input id="uid" type="number" placeholder="e.g. 12345678">
  <label>Cardholder name:</label><input id="name" type="text" placeholder="e.g. John Doe">
  <label>Allowed floors (comma-separated, 1-8):</label><input id="floors" type="text" placeholder="1,2,3">
  <div style="margin-top:.75rem"><button onclick="saveCard()">Save Card</button></div>
  <div id="msg"></div>
</div>
<div class="card"><h2>Registered Cards</h2><div id="cards">loading…</div></div>
<div class="card"><h2>Danger Zone</h2>
  <button class="danger" onclick="if(confirm('Reboot device?'))fetch('/api/reboot',{method:'POST'})">Reboot Device</button>
</div>
<script>
async function load(){
  const s=await (await fetch('/api/status')).json();
  document.getElementById('dev').textContent='Device: '+s.device_id+' — IP: '+s.ip+' — Mode: '+s.net_mode+' — Uptime: '+s.uptime+'s — Heap: '+s.free_heap+'B';
  const noiseWarn=(s.noise_edges>1000||s.noise_frames>100);
  document.getElementById('status').innerHTML=
    '<span class="stat '+(s.healthy?'ok':'bad')+'">'+(s.healthy?'Healthy':'Fault')+'</span>'+
    '<span class="stat info">'+s.net_mode+'</span>'+
    '<span class="stat '+(s.mqtt?'ok':'bad')+'">MQTT</span>'+
    '<span class="stat '+(noiseWarn?'warn':'ok')+'">Noise: '+s.noise_edges+' edges / '+s.noise_frames+' frames</span>'+
    '<p>Cards read: '+s.cards_read+' | Granted: '+s.granted+' | Denied: '+s.denied+'</p>';
  const c=await (await fetch('/api/cards')).json();
  let html='<table><tr><th>UID</th><th>Name</th><th>Floors</th><th>Admin</th><th></th></tr>';
  const admins=(c.admin||[]).map(x=>x.toString());
  for(const uid in c.cards){
    const e=c.cards[uid];
    const isAdmin=admins.includes(uid.toString());
    html+='<tr><td>'+uid+'</td><td>'+e.name+'</td><td>'+e.floors.join(',')+'</td>'+
      '<td>'+(isAdmin?'✓':'')+'</td>'+
      '<td><button class="danger" onclick="delCard(\''+uid+'\')">Delete</button></td></tr>';
  }
  html+='</table>';
  document.getElementById('cards').innerHTML=html;
}
async function saveCard(){
  const uid=document.getElementById('uid').value;
  const name=document.getElementById('name').value;
  const floors=document.getElementById('floors').value;
  const r=await fetch('/api/card',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:'uid='+uid+'&name='+encodeURIComponent(name)+'&floors='+encodeURIComponent(floors)});
  document.getElementById('msg').textContent=r.ok?'Saved.':'Error.';load();
}
async function delCard(uid){
  if(!confirm('Delete card '+uid+'?'))return;
  await fetch('/api/card/delete',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'uid='+uid});
  load();
}
load();setInterval(load,10000);
</script></body></html>)HTML";

static const size_t INDEX_HTML_LEN = sizeof(INDEX_HTML) - 1;

struct HttpRequest { String method; String path; String body; };

bool readHttpRequest(Client& c, HttpRequest& req) {
  uint32_t start = millis();
  while (!c.available() && (millis() - start) < HTTP_REQUEST_WAIT_MS) delay(1);
  if (!c.available()) return false;

  String line = c.readStringUntil('\n');
  int sp1 = line.indexOf(' ');
  int sp2 = line.indexOf(' ', sp1 + 1);
  if (sp1 < 0 || sp2 < 0) return false;
  req.method = line.substring(0, sp1);
  req.path   = line.substring(sp1 + 1, sp2);

  int content_length = 0;
  while (c.available()) {
    String h = c.readStringUntil('\n');
    h.trim();
    if (h.length() == 0) break;
    if (h.startsWith("Content-Length:")) content_length = h.substring(15).toInt();
  }

  if (content_length > 4096) content_length = 4096;

  if (content_length > 0) {
    req.body.reserve(content_length);
    uint32_t body_start = millis();
    while ((int)req.body.length() < content_length && c.connected()) {
      if (c.available()) req.body += (char)c.read();
      else {
        if (millis() - body_start > 2000) break;
        delay(1);
      }
    }
  }
  return true;
}

String urlDecode(const String& s) {
  String out; out.reserve(s.length());
  for (size_t i = 0; i < s.length(); i++) {
    char c = s[i];
    if (c == '+') out += ' ';
    else if (c == '%' && i + 2 < s.length()) {
      char hex[3] = { s[i+1], s[i+2], 0 };
      out += (char)strtol(hex, nullptr, 16);
      i += 2;
    } else out += c;
  }
  return out;
}

String getFormField(const String& body, const String& field) {
  String key = field + "=";
  int i = body.indexOf(key);
  if (i < 0) return "";
  int start = i + key.length();
  int end = body.indexOf('&', start);
  if (end < 0) end = body.length();
  return urlDecode(body.substring(start, end));
}

static void writeHeaders(Client& c, int code, const char* status,
                         const char* contentType, size_t contentLength) {
  char hdr[192];
  int n = snprintf(hdr, sizeof(hdr),
                   "HTTP/1.1 %d %s\r\n"
                   "Content-Type: %s\r\n"
                   "Content-Length: %u\r\n"
                   "Connection: close\r\n\r\n",
                   code, status, contentType, (unsigned)contentLength);
  c.write((const uint8_t*)hdr, n);
}

static void sendResponseP(Client& c, int code, const char* contentType,
                          const char* body_P, size_t len) {
  const char* status = (code == 200) ? "OK" : (code == 204) ? "No Content"
                                                           : (code == 404) ? "Not Found" : "Error";
  writeHeaders(c, code, status, contentType, len);
  const size_t CHUNK = 512;
  for (size_t i = 0; i < len; i += CHUNK) {
    size_t n = (len - i < CHUNK) ? len - i : CHUNK;
    c.write((const uint8_t*)(body_P + i), n);
  }
}

static void sendResponseBuf(Client& c, int code, const char* contentType,
                            const char* body, size_t len) {
  const char* status = (code == 200) ? "OK" : (code == 404) ? "Not Found" : "Error";
  writeHeaders(c, code, status, contentType, len);
  c.write((const uint8_t*)body, len);
}

static void sendSmall(Client& c, int code, const char* contentType, const char* body) {
  sendResponseBuf(c, code, contentType, body, strlen(body));
}

const char* netModeName() {
  switch (state.net_mode) {
    case NET_ETHERNET: return "Ethernet";
    case NET_WIFI_AP:  return "WiFi-AP";
    default:           return "Offline";
  }
}

void processHttpRequest(Client& c, HttpRequest& req) {
  Serial.printf("[WEB] %s %s\n", req.method.c_str(), req.path.c_str());

  if (req.path == "/" || req.path == "/index.html") {
    sendResponseP(c, 200, "text/html; charset=utf-8", INDEX_HTML, INDEX_HTML_LEN);
    return;
  }

  if (req.path == "/favicon.ico") {
    writeHeaders(c, 204, "No Content", "image/x-icon", 0);
    return;
  }

  if (req.path == "/api/status") {
    StaticJsonDocument<512> doc;
    doc["device_id"]    = DEVICE_ID;
    doc["ip"]           = state.local_ip.toString();
    doc["net_mode"]     = netModeName();
    doc["uptime"]       = (millis() - state.uptime_start) / 1000;
    doc["healthy"]      = state.healthy;
    doc["mqtt"]         = state.mqtt_connected;
    doc["cards_read"]   = state.cards_read;
    doc["granted"]      = state.access_granted_count;
    doc["denied"]       = state.access_denied_count;
    doc["admin_mode"]   = state.admin_mode;
    doc["free_heap"]    = (uint32_t)ESP.getFreeHeap();
    doc["min_heap"]     = (uint32_t)ESP.getMinFreeHeap();
    // v2.4: Wiegand diagnostics
    doc["noise_edges"]  = (uint32_t)wiegand_noise_edges;
    doc["noise_frames"] = (uint32_t)wiegand_noise_frames;
    size_t n = serializeJson(doc, jsonBuf, sizeof(jsonBuf));
    sendResponseBuf(c, 200, "application/json", jsonBuf, n);
    return;
  }

  if (req.path == "/api/cards") {
    size_t n = serializeJson(cardDb, jsonBuf, sizeof(jsonBuf));
    if (n == 0 || n >= sizeof(jsonBuf)) {
      sendSmall(c, 500, "application/json", "{\"error\":\"db_too_large\"}");
      return;
    }
    sendResponseBuf(c, 200, "application/json", jsonBuf, n);
    return;
  }

  if (req.method == "POST" && req.path == "/api/card") {
    uint32_t uid = (uint32_t)getFormField(req.body, "uid").toInt();
    String name  = getFormField(req.body, "name");
    String floorsStr = getFormField(req.body, "floors");
    uint8_t floors[NUM_FLOORS]; uint8_t nf = 0;
    int start = 0;
    while (start < (int)floorsStr.length() && nf < NUM_FLOORS) {
      int comma = floorsStr.indexOf(',', start);
      String tok = (comma < 0) ? floorsStr.substring(start) : floorsStr.substring(start, comma);
      tok.trim();
      if (tok.length()) floors[nf++] = (uint8_t)tok.toInt();
      if (comma < 0) break;
      start = comma + 1;
    }
    bool ok = addOrUpdateCard(uid, name.c_str(), floors, nf);
    sendSmall(c, ok ? 200 : 500, "application/json",
              ok ? "{\"ok\":true}" : "{\"ok\":false}");
    return;
  }

  if (req.method == "POST" && req.path == "/api/card/delete") {
    uint32_t uid = (uint32_t)getFormField(req.body, "uid").toInt();
    bool ok = removeCard(uid);
    sendSmall(c, ok ? 200 : 404, "application/json",
              ok ? "{\"ok\":true}" : "{\"ok\":false}");
    return;
  }

  if (req.method == "POST" && req.path == "/api/reboot") {
    sendSmall(c, 200, "application/json", "{\"ok\":true}");
    delay(200);
    c.stop();
    ESP.restart();
    return;
  }

  sendSmall(c, 404, "text/plain", "Not Found");
}

void handleWebClients() {
  if (state.net_mode == NET_ETHERNET) {
    EthernetClient c = ethServer.available();
    if (!c) return;
    HttpRequest req;
    if (readHttpRequest(c, req)) processHttpRequest(c, req);
    delay(10);
    c.stop();
  } else if (state.net_mode == NET_WIFI_AP) {
    WiFiClient c = wifiServer.available();
    if (!c) return;
    HttpRequest req;
    if (readHttpRequest(c, req)) processHttpRequest(c, req);
    delay(10);
    c.stop();
  }
}

// ============================================================================
// CARD PROCESSING
// ============================================================================
void processCard(uint32_t uid) {
  state.cards_read++;
  state.last_card_uid  = uid;
  state.last_card_time = millis();

  setHealthyLED(false);
  beep(40);

  char name[48] = "Unknown";
  getCardName(uid, name, sizeof(name));
  Serial.printf("[CARD] UID=%u Name=%s\n", uid, name);

  bool is_admin = isAdminCard(uid);
  uint8_t mask  = getFloorMaskForCard(uid);

  if (is_admin) {
    state.admin_mode = !state.admin_mode;
    state.admin_mode_entered = millis();
    Serial.printf("[ADMIN] mode=%s\n", state.admin_mode ? "ON" : "OFF");
    doubleBeep();
    logEvent(state.admin_mode ? "admin_on" : "admin_off", uid, name);
    mqttPublishEvent("admin_toggle", uid, name, 0, state.admin_mode);

    if (mask != 0) {
      state.access_granted_count++;
      Serial.printf("[ACCESS] GRANTED (admin) mask=0x%02X\n", mask);
      setRedLED(false); delay(200); setRedLED(true);
      startFloorSession(mask, FLOOR_UNLOCK_MS);
      logEvent("granted_admin", uid, name);
      mqttPublishEvent("granted", uid, name, mask, true);
    }
    setHealthyLED(true);
    return;
  }

  if (mask == 0) {
    state.access_denied_count++;
    Serial.println("[ACCESS] DENIED");
    for (uint8_t i = 0; i < 3; i++) {
      setRedLED(false); delay(80);
      setRedLED(true);  delay(80);
    }
    longDenyBeep();
    logEvent("denied", uid, name);
    mqttPublishEvent("denied", uid, name, 0, false);
  } else {
    state.access_granted_count++;
    Serial.printf("[ACCESS] GRANTED mask=0x%02X\n", mask);
    setHealthyLED(true);
    setRedLED(false); delay(200); setRedLED(true);
    doubleBeep();
    startFloorSession(mask, FLOOR_UNLOCK_MS);
    logEvent("granted", uid, name);
    mqttPublishEvent("granted", uid, name, mask, true);
  }

  setHealthyLED(true);
}

// ============================================================================
// SETUP
// ============================================================================
void setup() {
  for (uint8_t i = 0; i < NUM_FLOORS; i++) {
    pinMode(FLOOR_PINS[i], OUTPUT);
    digitalWrite(FLOOR_PINS[i], RELAY_OFF);
  }

  pinMode(PIN_LED_GREEN, OUTPUT); digitalWrite(PIN_LED_GREEN, LED_OFF);
  pinMode(PIN_LED_RED,   OUTPUT); digitalWrite(PIN_LED_RED,   LED_ON);
  pinMode(PIN_BUZZER,    OUTPUT); digitalWrite(PIN_BUZZER,    BUZZER_OFF);

  pinMode(PIN_WIEGAND_D0, INPUT);
  pinMode(PIN_WIEGAND_D1, INPUT);
  attachInterrupt(digitalPinToInterrupt(PIN_WIEGAND_D0), onWiegandD0, FALLING);
  attachInterrupt(digitalPinToInterrupt(PIN_WIEGAND_D1), onWiegandD1, FALLING);

  Serial.begin(115200);
  delay(200);
  Serial.println();
  Serial.println("========================================");
  Serial.println(" SENTRA Elevator Controller  v2.4");
  Serial.printf (" Device ID: %s\n", DEVICE_ID);
  Serial.printf (" Wiegand debounce: %lu us\n", (unsigned long)WIEGAND_MIN_BIT_GAP_US);
  Serial.printf (" Free heap at boot: %u bytes\n", (unsigned)ESP.getFreeHeap());
  Serial.println("========================================");

  state.uptime_start = millis();

  if (!LittleFS.begin(true)) enterFaultState("LittleFS mount failed");
  state.littlefs_mounted = true;
  Serial.printf("[FS] LittleFS OK, %u / %u bytes used\n",
                (unsigned)LittleFS.usedBytes(), (unsigned)LittleFS.totalBytes());

  if (!LittleFS.exists(CARD_DB_PATH)) {
    cardDb.clear();
    cardDb.createNestedArray("admin");
    cardDb.createNestedObject("cards");
    cardDbLoaded = true;
    Serial.println("[FS] Created empty cards.json");
  } else {
    dbReload();
  }

  seedDefaultAdminCard();

  Serial.printf("[DB] Cached %u cards in RAM (%u admins)\n",
                (unsigned)cardDb["cards"].as<JsonObject>().size(),
                (unsigned)cardDb["admin"].as<JsonArray>().size());

  for (uint8_t i = 0; i < 3; i++) {
    setHealthyLED(true);  beep(60); delay(60);
    setHealthyLED(false); delay(60);
  }

  networkInit();

  state.healthy = true;
  setHealthyLED(true);
  setRedLED(true);

  Serial.printf("[BOOT] Ready. Mode: %s. Free heap: %u. Awaiting cards.\n",
                netModeName(), (unsigned)ESP.getFreeHeap());
}

// ============================================================================
// LOOP
// ============================================================================
void loop() {
  uint32_t card = wiegandPoll();
  if (card != 0) { processCard(card); return; }

  tickFloorSession();
  networkTick();

  if (state.net_mode == NET_ETHERNET && strlen(MQTT_HOST) > 0) {
    if (!mqtt.connected()) { state.mqtt_connected = false; mqttConnect(); }
    else                   { mqtt.loop(); }
  }

  if (state.net_mode != NET_NONE && wiegand_bit_count == 0) {
    handleWebClients();
  }

  if (state.admin_mode && (millis() - state.admin_mode_entered) > 60000UL) {
    state.admin_mode = false;
    Serial.println("[ADMIN] auto-exit");
    doubleBeep();
  }

  updateStatusLEDs();
}