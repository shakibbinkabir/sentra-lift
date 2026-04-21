/* ============================================================================
 * config.h — User-editable settings for SENTRA Firmware v2.2
 * ============================================================================
 * Edit the values in this file to match your installation. You should NOT
 * need to change anything in SENTRA_Firmware_v2.ino itself.
 * ============================================================================ */
#ifndef SENTRA_CONFIG_H
#define SENTRA_CONFIG_H

// ----------------------------------------------------------------------------
// DEVICE IDENTITY
// ----------------------------------------------------------------------------
// Give each elevator controller a unique ID. Used in MQTT topics, web UI
// title, WiFi AP SSID, and event logs. Keep it short and URL-safe.
#define DEVICE_ID           "lyceum-lift-1"

// Number of floors controlled. MUST be <= 8 and match your building.
#define NUM_FLOORS          8

// How long the floor button stays enabled after a successful swipe (ms).
#define FLOOR_UNLOCK_MS     10000UL

// ----------------------------------------------------------------------------
// NETWORK — MAC ADDRESS (Ethernet / W5500 only)
// ----------------------------------------------------------------------------
#define MAC_ADDRESS         { 0xDE, 0xAD, 0xBE, 0xEF, 0x00, 0x01 }

// ----------------------------------------------------------------------------
// NETWORK — STATIC FALLBACK (used if DHCP does not respond within 5 s)
// ----------------------------------------------------------------------------
#define STATIC_IP_A   192
#define STATIC_IP_B   168
#define STATIC_IP_C   1
#define STATIC_IP_D   77

#define GATEWAY_A     192
#define GATEWAY_B     168
#define GATEWAY_C     1
#define GATEWAY_D     1

#define SUBNET_A      255
#define SUBNET_B      255
#define SUBNET_C      255
#define SUBNET_D      0

#define DNS_A         8
#define DNS_B         8
#define DNS_C         8
#define DNS_D         8

// ----------------------------------------------------------------------------
// WIFI FALLBACK (v2.2) — starts an ESP32 access point if Ethernet is down
// ----------------------------------------------------------------------------
// If the W5500 cable is not connected (or the W5500 module is missing), the
// device will start its own WiFi access point so you can still reach the
// web admin UI for configuration. Connect your phone or laptop to the SSID,
// then browse to http://192.168.4.1/
//
// Set WIFI_AP_ENABLED to 0 to disable the fallback entirely (offline mode
// with only local LittleFS card database).

#define WIFI_AP_ENABLED        1

// Full SSID will be WIFI_AP_SSID_PREFIX + DEVICE_ID (e.g. "SENTRA-lyceum-lift-1")
#define WIFI_AP_SSID_PREFIX    "SENTRA-"

// WiFi AP password — MUST be at least 8 characters. Change for your deployment.
#define WIFI_AP_PASSWORD       "sentra1234"

// WiFi channel (1–13). 1, 6, 11 are the non-overlapping options in 2.4 GHz.
#define WIFI_AP_CHANNEL        1

// Maximum simultaneous clients on the AP. 1–4 is plenty for an admin panel.
#define WIFI_AP_MAX_CLIENTS    2

// ----------------------------------------------------------------------------
// MQTT — REMOTE TELEMETRY & COMMANDS
// ----------------------------------------------------------------------------
// MQTT is only used when Ethernet is up and has internet. In WiFi-AP
// fallback mode MQTT is automatically disabled (no upstream network).
// Leave MQTT_HOST as "" to disable MQTT entirely.
#define MQTT_HOST           "mqtt.ratsbd.com"
#define MQTT_PORT           1883
#define MQTT_USER           "lyceum"
#define MQTT_PASS           "CHANGE-ME"

// Topics automatically derived from DEVICE_ID:
//   sentra/<DEVICE_ID>/status   (online/offline retained)
//   sentra/<DEVICE_ID>/event    (card events)
//   sentra/<DEVICE_ID>/cmd/#    (commands from dashboard)

#endif // SENTRA_CONFIG_H