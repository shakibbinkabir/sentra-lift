# SENTRA Elevator RFID Access Controller — Firmware v2.0

Production-grade Arduino firmware for the **RFID LEFT CONTROLLER PCB** built for Lyceum International School.

---

## 1. Quick Start

### 1.1 Hardware you need

- **SENTRA motherboard PCB** (80×60 mm, already built & soldered)
- **ESP32-DEVKITC-32U** (38-pin, U.FL or external WiFi antenna)
- **W5500 Ethernet module** (plugged into J2)
- **8-channel 5 V relay module** (active LOW, plugged into J4)
- **ZKTeco KR500E** RFID reader (Wiegand 26-bit), wired to the X3 terminals
- **12 V DC power supply** (1 A minimum recommended; 2 A if driving 8 relays + reader simultaneously)
- **USB cable** (USB-A to Micro-USB) for flashing

### 1.2 Software you need

1. **Arduino IDE 2.x** — <https://www.arduino.cc/en/software>
2. **ESP32 board support** — in Arduino IDE:
   `File → Preferences → Additional Board URLs:`
   ```
   https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
   ```
   Then `Tools → Board → Boards Manager…` → search `esp32` by Espressif Systems → install (3.0.0 or newer)
3. **Libraries** (see `libraries.txt`, install via Library Manager):
   - Ethernet by Arduino (v2.0.2+)
   - PubSubClient by Nick O'Leary (v2.8+)
   - ArduinoJson by Benoît Blanchon (v6.21+)

### 1.3 Flash it

1. Open `SENTRA_Firmware_v2.ino` in Arduino IDE.
2. `Tools → Board → ESP32 Arduino → ESP32 Dev Module`
3. Apply these board settings:
   - Upload Speed: `921600`
   - CPU Frequency: `240MHz (WiFi/BT)`
   - Flash Size: `4MB (32Mb)`
   - Partition Scheme: `Default 4MB with spiffs (1.2MB APP/1.5MB SPIFFS)`
   - PSRAM: `Disabled`
4. Edit `config.h` with your `DEVICE_ID`, MAC, MQTT credentials (or leave MQTT disabled).
5. Connect ESP32 via USB, pick the port under `Tools → Port`, click **Upload**.

That's it. The green LED should flash three times at boot, then stay solid on.

---

## 2. What the LEDs and Buzzer mean

| State                     | Green LED       | Red LED (external)          | Reader LED    | Buzzer          |
|---------------------------|-----------------|-----------------------------|---------------|-----------------|
| Healthy, idle             | **Solid ON**    | Solid ON                    | Red           | Silent          |
| Processing a card         | Brief flicker   | Stays ON                    | Red → Green   | 1 short chirp   |
| Access granted            | ON              | OFF ~500 ms                 | Green ~500 ms | Double beep     |
| Access denied             | ON              | Flashes 3× quickly          | Stays red     | 1 long beep     |
| Admin mode ON             | ON              | ON                          | Red           | Double beep     |
| **FAULT** (anything bad)  | **OFF**         | ON                          | Red           | **Buzz 0.2/0.8 s loop** |

The philosophy is dead simple: **as long as the green LED is ON, the board is healthy.** If green is off and the buzzer is sounding, something is wrong and the unit needs attention.

Faults that trigger the lockout state:
- LittleFS (flash filesystem) mount failure
- Firmware crash (caught by watchdog, forces reboot)

---

## 3. First-time setup after flashing

1. Connect an Ethernet cable with internet / LAN access to the W5500 module.
2. Open Serial Monitor (115200 baud). You will see the assigned IP address:
   ```
   [NET] IP: 192.168.1.123
   [WEB] HTTP server listening on port 80
   [BOOT] Ready. Awaiting cards.
   ```
3. Open a browser on the same LAN and go to `http://192.168.1.123/` (your IP).
4. You will see the **SENTRA Admin** web panel.

### 3.1 Adding your first cards

**You need at least one admin card** before anyone can use the system. Get the UID of the cards you want to enrol:

1. Watch the Serial Monitor.
2. Swipe the card on the reader.
3. You will see a line like:
   ```
   [CARD] UID=12345678 Name=Unknown
   [ACCESS] DENIED
   ```
4. Copy that UID into the web form to register it:
   - **Card UID**: `12345678`
   - **Name**: `John Doe`
   - **Allowed floors**: `1,2,3` (comma-separated; 1–8)
5. Click **Save Card**.

### 3.2 Designating admin cards

Admin cards are edited directly in `/cards.json` on the device. The easiest way to add one is via an MQTT command or by editing the file via the filesystem uploader plugin. A simpler path for field technicians: add the card normally, then fetch `GET /api/cards`, copy the JSON, add the UID to the `"admin"` array, and POST it back. For v2.0 we kept this intentionally minimal; the next revision will add a button for it in the web UI.

When an admin card is swiped, the unit enters **admin mode** for 60 seconds. In admin mode, the device publishes extra telemetry and is ready to accept MQTT `cmd/admin_mode` commands. Auto-exits after 60 s of inactivity.

---

## 4. Running fully offline

If you do not have Ethernet or MQTT at the installation site:

1. In `config.h`, set `MQTT_HOST` to an empty string: `#define MQTT_HOST ""`.
2. The device will still work perfectly — cards are validated against the local `cards.json` file. The only thing you lose is remote telemetry and the web UI.
3. To add cards in offline mode, you can plug in an Ethernet cable temporarily on a laptop, configure the cards via the web UI, then disconnect.

---

## 5. MQTT integration (optional)

### Topics

| Direction | Topic                                    | Payload                                               |
|-----------|------------------------------------------|-------------------------------------------------------|
| Publish   | `sentra/<id>/status`                     | `"online"` (retained LWT → `"offline"` on disconnect) |
| Publish   | `sentra/<id>/event`                      | `{event,uid,name,floors,granted,ts}`                  |
| Subscribe | `sentra/<id>/cmd/open`                   | `{"floor":3,"duration":10}`                           |
| Subscribe | `sentra/<id>/cmd/reboot`                 | `{}`                                                  |
| Subscribe | `sentra/<id>/cmd/admin_mode`             | `{"enable":true}`                                     |

### Example: remotely open floor 5 for 15 seconds

```bash
mosquitto_pub -h mqtt.ratsbd.com -t sentra/lyceum-lift-1/cmd/open \
  -m '{"floor":5,"duration":15}'
```

---

## 6. Troubleshooting

### "Compilation error: Ethernet.h: No such file"
You did not install the Ethernet library. Go to `Tools → Manage Libraries…`, search for **Ethernet** by Arduino, install it.

### Green LED never turns on, buzzer clicking pattern
Boot failure — LittleFS could not mount. Re-flash with `Tools → Erase All Flash Before Sketch Upload: Enabled` for one upload. Then set it back to `Only Sketch`.

### Reader beeps but nothing shows in Serial Monitor
Check the Wiegand wiring: Green wire → D0 (should reach IO34), White wire → D1 (should reach IO35). Verify 12 V is reaching the reader (multimeter at the reader terminal).

### W5500 IP is `0.0.0.0` even after waiting
Likely SPI wiring issue or bad solder on the W5500 header. The firmware expects CS on IO5, SCK on IO18, MISO on IO19, MOSI on IO23. Reseat the module and reflow if necessary.

### Floor relay chatters during boot
You removed R6 (10K pulldown on IO12). **Do not**. Put it back — the ESP32 strapping pin IO12 must be LOW at boot or the chip refuses to start correctly.

### Cards read but access always denied
The card UID is not in the database. Check Serial Monitor for the exact UID and make sure it matches what you entered in the web form (it's a decimal number, not hex).

### Buzzer is backwards (buzzes when it should be silent)
The buzzer is driven through a BC547 NPN transistor, so GPIO HIGH = buzzer ON. If your buzzer is always buzzing and goes silent only on card read, you may have the buzzer wired in reverse. Check the polarity on SG1: the `+` terminal must go to +5V, not to the transistor collector.

---

## 7. File layout on the device (LittleFS)

```
/cards.json     — card database (admin list + card → floors mapping)
/events.log     — append-only event log (max 64 KB, auto-rotates)
```

You can download these via `GET /api/cards` on the web UI.

---

## 8. Upgrading firmware later

Simply reflash via USB. Your card database in LittleFS is preserved across reflashes **unless** you tick `Erase All Flash Before Sketch Upload`. If you change the partition scheme, you lose the data — so always export `GET /api/cards` first and restore it afterwards.

---

## 9. License & Credits

This firmware was developed by CapeC Consulting for RAT'S BD / Shieldit for the Lyceum International School deployment.  
Hardware design: CapeC + RAT'S BD.  
Firmware: released under MIT — use freely, no warranty.

Questions? Check `RFID LEFT CONTROLLER PCB.pdf` for the hardware reference.
