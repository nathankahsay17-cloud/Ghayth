# Ghayth · Can I wait for more water?

A grower wants to give a generator another 30 minutes to collect water. If it produces nothing, can the grower still call a tanker in time?

Open **dist/tank.html** from the project root in desktop Chrome. The language button switches between English and Arabic. The first view is a labelled simulation. USB sensing, manual input, calculations and report export work without an account, API key or internet connection. Keep the browser tab open while using the board.

[Watch the hardware on YouTube · 3:34](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=214s) · [Bench calibration · 3:47](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=227s) · [Tank report · 3:57](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=237s) · [Farm assistant · 4:10](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=250s)

## Try the decision in a minute

1. In **Example**, select **Save reading**. The sample tank contains 3 L. The reserve is 1 L, use is 0.25 L per hour, delivery takes six hours, and the buffer is 30 minutes.
2. **Remove 1 L**. Waiting 30 minutes requires 2.75 L at the start. With only 2 L, the reserve is four hours away. Standard delivery would arrive two hours after the reserve is reached. Check faster options or reduce use.
3. Select **Save reading** again. Choose **Print / Save PDF** or **Download CSV**. Each row records its source. Refreshing or closing this tab clears the session.
4. Try **Close call** in a fresh tab. The simulated estimate is 2.80 L. The example jug contains 2.70 L. Select **Save reading**, then **Use check**. The 0.10 L allowance reduces the remaining call window to 18 minutes. A 30 minute wait no longer fits.

## Parts

| Item | Example in Dubai | Listed price |
| --- | --- | --- |
| Uno R3 compatible board, ATmega328P with 5 V logic and USB data cable | [Besomi DEDB0463](https://besomi.com/ae_en/dedb0463-sparetronic-arduino-uno-r3-microcontroller-development-board-usb-cable-included-dip.html) | AED 31 |
| HC-SR04, four pins and 5 V supply | [Besomi STSx0003](https://besomi.com/ae_en/stsx0003-hc-sr04-ultrasonic-distance-sensor-2cm-to-400cm-range-precise-object-detection.html) | AED 10 |
| Male to female jumpers, four needed | [Besomi CWJW0003](https://besomi.com/ae_en/cwjw0003-male-to-female-jumper-wire-set-20cm-length-40pcs-flexible-durable.html) | AED 7 |

The three listings total AED 48. A USB adapter may be needed on a Mac. Bring a measuring jug, a wide straight sided container, a ruler and a stable support. A rectangular container with vertical walls and a base of about 20 × 20 cm gives a useful depth change of about 10 cm for a 4 L fill.

## Wire the board with USB unplugged

Read the labels printed beside the four sensor pins. Push the female ends onto the sensor, and the male ends into the Uno headers.

| HC-SR04 | Uno R3 |
| --- | --- |
| VCC | 5V |
| GND | GND |
| TRIG | Digital 9 |
| ECHO | Digital 10 |

This direct connection is for a 5 V Uno R3. The sensor's Echo output can damage a 3.3 V board. An ESP32 would require voltage conversion and different firmware configuration. Keep the board, sensor, laptop and connectors dry. Use USB power only. Keep the laptop and board well away from the container and the bare sensor above splash level. No pumps, mains switching or outdoor installation are needed.

## Upload and connect

1. Install the [Arduino IDE](https://www.arduino.cc/en/software/). Open [firmware/GhaythTank/GhaythTank.ino](../firmware/GhaythTank/GhaythTank.ino).
2. Connect USB. Choose **Arduino Uno** under **Arduino AVR Boards** and the port that appears when the board is plugged in. Install the AVR board package in Boards Manager if prompted. Select **Upload**.
3. Close Serial Monitor and Serial Plotter so the browser can use the port. In desktop Chrome open **dist/tank.html**, choose **USB sensor**, then **Connect Uno**. Select the same port. Allow a few seconds for the board to restart.
4. First point the sensor straight at a flat book about 20 cm away. Move the book 5 cm closer. Check that the reported gap decreases accordingly. This is a dry distance check only.
5. For a water test, mount the sensor level, with both round transducers facing straight down over the centre of a flat bottomed container. Secure the support so it cannot move or fall into the water. Keep the sound path clear of the rim and sides.

## Calibrate, then verify

1. With the empty container in place, select **Capture** beside **Empty gap**. Check the distance against a ruler from the face of the sensor.
2. Measure a known volume into the container, for example 4 L. Wait for a still surface. Select **Capture** beside **Fill mark gap** and enter the actual litres at this mark. Keep at least 5 cm between sensor and water, preferably 10 cm or more. The distance must decrease by at least 5 cm between empty and filled.
3. Use a different, independently measured quantity between the two marks. For example, remove 1 L from the 4 L fill. When the water settles, enter **3** under **Reference L** and press **Save reading**. The report compares the estimate with the jug reading. Repeat at 2 L. Only enter reference volumes that were actually measured.
4. Set the reserve, expected use, delivery time, buffer and desired wait for the scenario. These are planning assumptions. The sensor measures only the air gap. Change one input at a time to see what affects the deadline.
5. **Use check** copies the largest observed absolute error for this source and calibration into the allowance, rounded up to 0.01 L. You can also specify it manually. A short check cannot guarantee the future error. Update the allowance after more checks. Recalibrate after moving the container or sensor, and use a fresh tab for a new setup.
6. Save the readings you want to keep, then export. The PDF uses UAE time, and the CSV includes UTC timestamps. Use a fresh tab for a separate test.

### The onboard L light

Watch the small **L** LED beside pin 13. The power light and USB activity lights have other functions.

| L light after startup | What the current reading means |
| --- | --- |
| Steady | The requested wait fits the model. Recheck at the shown time. |
| Blinking | Shorten the wait or request backup now. The dashboard shows the difference. |
| Off | No valid decision is being returned. Check calibration, USB and signal quality. |

The host returns a one byte decision to the board for each sample. The indicator times out after about three seconds without updates. Disconnecting or closing the browser stops decisions. The indicator is intended for supervised use. A simulated reading or manually entered distance cannot drive it.

## What the calculation means

The model assumes a straight sided vessel, constant hourly use, no leaks beyond that use and no incoming water. A forecast of future production does not count as stored water. At each reading, Ghayth calculates the following quantities.

1. Estimated litres equal the litres at the fill mark multiplied by the measured water depth divided by the depth at the mark.
2. Planning volume equals estimated litres minus the chosen allowance, with a minimum of zero.
3. Time to reserve equals the volume above reserve divided by hourly use. The latest call time subtracts the travel time and buffer from the reserve time.
4. The minimum indicated volume for a desired wait equals the reserve plus the allowance plus hourly use multiplied by the combined wait, travel and buffer in hours. A positive surplus is the extra volume the grower could draw immediately under these assumptions.
5. Each saved decision is relative to that observation. Comparing volumes at unchanged settings shows the change in available waiting time. A change in tank level alone cannot identify its cause.

The firmware takes five echoes, requires at least four in the sensor range and uses the median. It rejects batches with more than 10 mm spread. Surface ripples, tilted sensors, temperature and vessel shape can still distort results. Figures are rounded for display. This device cannot assess salinity, water quality, humidity, generator performance or electricity use. Verify any real farm decision independently.

## Send a reading to Farm assistant

1. From the repository root, use Node.js 24 and run `npm start`. Open [local Ghayth](http://127.0.0.1:4173/), create an account and save a profile for the farm.
2. Under **Farm assistant → Devices & alerts**, create a device token for that site. Keep the token private. Choose **Open tank monitor** to open [the monitor](http://127.0.0.1:4173/tank.html) on the same server.
3. In **USB sensor**, connect the board and calibrate the container. Expand **Send one reading to local Ghayth**, enter the token and select **Send current reading**. This button sends one valid USB estimate and its timestamp. It is available on localhost or 127.0.0.1 at port 4173. Sample and manual entries stay local.
4. Return to **Devices & alerts**, select **Refresh** and choose **Copy tank level into planner** within 15 minutes. The tank capacity must cover the reading. The planner rounds the stock to 0.1 L. The monitor’s allowance and reference check stay in the report. Confirm that the farm settings match the tank.
5. For the separate night decision, use **Copy litres** and enter the balance in that scenario. A forecast for the night is a projection. Use the actual tank level at the checkpoint.

[How the server uses fresh data and alert settings](setup.md#field-setup) · [Farm assistant and WhatsApp setup](../README.md#connect-whatsapp-business)

## If the port is unavailable

1. Close other tabs using the board. Close Serial Monitor before connecting through Chrome. Check the USB data cable and adapter.
2. If a local file cannot open a serial port, start the Node server as above and open the local monitor in desktop Chrome.
3. For manual input, disconnect the browser from USB and open Serial Monitor at 115200 baud. In `GHAYTH,150,3`, the first number means a 150 mm gap and the second means a 3 mm spread. In **Manual** enter 15 cm and select **Read gap**. Use the actual calibration values. NO_ECHO and UNSTABLE indicate an unusable measurement.

## Technical references

[HC-SR04 specifications](https://cdn.sparkfun.com/datasheets/Sensors/Proximity/HCSR04.pdf) · [Uno R3](https://docs.arduino.cc/hardware/uno-rev3/) · [Upload in Arduino IDE](https://support.arduino.cc/hc/en-us/articles/4733418441116-Upload-a-sketch-in-Arduino-IDE) · [Web Serial](https://developer.chrome.com/docs/capabilities/serial/) · [Ghayth setup](https://github.com/nathankahsay17-cloud/Ghayth/blob/main/docs/setup.md)
