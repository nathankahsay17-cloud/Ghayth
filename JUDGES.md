# Ghayth · Can a Liwa grower wait for water?

**Team Wasl · Environment · Al Dhafra**

**[▶ Watch Ghayth on YouTube · 6:36](https://www.youtube.com/watch?v=xrVvm5fr-qY)** · [Player with English and Arabic captions](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/guide.html?lang=en&v=26) · [Download MP4](dist/media/walkthrough.mp4?raw=true)

[Try the night decision](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/decision/index.html) · [Download short demo · 0:47](docs/Ghayth_Night_Demo.mp4?raw=true) · [Watch the night decision · 4:26](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=266s) · [Setup](README.md#run-locally)

The cheapest hour to collect water from the air can come too late to arrange a backup delivery. Ghayth plans a generator run that the grower can check while there is still time to call a tanker. The grower makes the call.

**Start with the farm**

[Check the forecast · 0:18](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=18s), [compare the electricity bill · 1:26](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=86s) and [ask the AI assistant · 1:45](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=105s). In the saved example, AED 2 covers an estimated 8.72 L by 08:00. Moving the deadline to 10:00 allows 10.12 L for AED 1.95.

## Try the tank monitor

[Open the monitor](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/tank.html?lang=en) · [Arabic](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/tank.html?lang=ar) · [Watch the hardware · 3:34](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=214s) · [Tank report · 3:57](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=237s) · [Follow the reading · 4:10](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=250s) · [Wiring and setup](docs/tank-monitor.md)

<img src="docs/tank-monitor.webp" alt="Team Wasl’s Uno R3 compatible board wired to the two round transducers of the HC-SR04 module" width="420">

Team Wasl assembled the monitor, programmed the Uno to communicate with Ghayth and calibrated the device. The team reported good readings during the bench check. The photo and footage show the assembly. The example volumes below come from the simulator. Accuracy in farm tanks remains unmeasured.

**One litre changes the decision.** Open `dist/tank.html` in **Example** mode. Save the first reading, select **Remove 1 L** and save again. Download the CSV or print the report. It records the source, time, gap, estimate, assumptions and decision.

| Sample tank | Time until the 1 L reserve | Decision |
| --- | --- | --- |
| 3 L | 8 hours | The grower can wait 30 minutes and recheck. |
| 2 L | 4 hours | Request backup now and seek a faster option. A tanker that takes six hours would arrive two hours late. |

At 0.25 L per hour, 30 minutes of waiting, six hours of delivery and a 30 minute buffer consume 1.75 L. Keeping the reserve requires **2.75 L** at the start. The monitor credits only water already in the tank.

## Try the same night twice

Open the night decision above or open `dist/decision/index.html` in the extracted repository. Keep the saved Liwa forecast. This example runs without an account, hardware or API key.

1. The proposed run costs about AED 0.67 from 22:00 to midnight. Check the tank at **00:30**.
2. Switch between the two outcomes below. **Save decision record** exports the inputs and result as JSON.
3. Leave **No water collected** selected. Follow **Can the tank cover extra irrigation? Check salinity**. Ghayth carries the 21.5 L forward. With 23 L protected for regular use, reserve and buffer, no water is available for the extra batch.

| Simulated outcome | Tank at 00:30 | Advice |
| --- | ---: | --- |
| As forecast | 23.78 L | No call needed through 08:00 |
| No water collected | 21.50 L | Call at 00:30 for arrival at 06:30, thirty minutes before the reserve is reached |

## What Team Wasl built

Ghayth connects the planning process from end to end. Ghayth works backwards from a protected reserve to find the latest time to check the harvest. It can favour an earlier run over a cheaper one if waiting would leave no time for delivery. The grower then replaces an assumption with a tank reading and gets a new decision.

```mermaid
flowchart TD
    A["Ultrasonic echoes"] --> B["Uno filters distances"]
    B --> C["Browser converts gap to litres"]
    C --> D["Local wait check and report"]
    D --> E["Status light on the Uno"]
    C --> F["Grower sends one reading"]
    F --> G["Farm account stores litres and time"]
    H["Spoken or typed request"] --> I["AI extracts the farm and constraints"]
    G --> J["Use a recent reading with permission"]
    I --> K["Water planner"]
    J --> K
    L["Weather, tariff and delivery time"] --> K
    K --> M["Schedule and backup deadline"]
    M --> N["Optional WhatsApp alert"]
    M --> O["Grower decides when to act"]
```

### From the sensor to the assistant

1. The [firmware](firmware/GhaythTank/GhaythTank.ino) samples five echoes. It requires four valid echoes and rejects a spread above 10 mm. A sample USB line such as `GHAYTH,150,2` reports a 150 mm median gap and 2 mm spread. It reports missing or unstable returns separately.
2. The [monitor](dist/tank.html) uses the empty gap, a filled gap and a known volume for a container with straight sides. It returns W, C or X to the Uno. The light stays steady when waiting fits, blinks when action is needed sooner and goes dark when the decision is unavailable.
3. The grower can send one reading to the [local server](server/farm.mjs). `POST /api/telemetry` carries `tank` in litres and `at` as a timestamp. The device token identifies the account and site. The user can copy the value into the [browser planner](dist/farm.js) for up to 15 minutes. The USB link updates the local display continuously. Each server upload requires a click.
4. With AI enabled, the assistant extracts the request, including the site, target, deadline and budget. The [water model](dist/model.js) calculates the estimates. For connected phone briefings, the server can use the latest authorised tank reading under 15 minutes old. Raw echoes stay local. With consent and both monitoring rules enabled, forecast checks can trigger a WhatsApp warning.

### The night calculation

In the separate night scenario, the [night planner](dist/decision/night.js) evaluates up to 4,096 possible schedules across 12 hours, checking which can finish before the tanker deadline. The [checkpoint](dist/decision/app.js) recalculates the decision from the tank level. The [mixing calculation](dist/blend/blend.js) protects normal demand before allocating water.

In the exported record, `weather` identifies the forecast, `opening` holds the farm settings, `selectedPlan` contains the proposed run and `checkpointResult` records the source, litres and advice.

The grower enters the measured balance in this scenario or selects an example. The USB transfer goes to Farm assistant. The morning check uses a separate salinity value because the ultrasonic sensor only measures distance.

## Evidence and limits

| Evidence | What to inspect |
| --- | --- |
| [User feedback and phone screens](usability/README.md) | Professors and students could miss the call time while moving the slider. The deadline now appears next to it. In the separate **Water scenarios** dry night, changing travel from six to four hours moves the call from 02:00 to 04:00. |
| [62 day replay](proof/README.md) | At 10 L per day, combining two forecasts reduced modelled shortfall by 39.9 L for AED 24.66 more electricity than the GFS cost schedule. These are simulation results. |
| [Separate Liwa South trial](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/blend/index.html?case=liwa&lang=en) | This trial starts with 25 L. A [historical well reading](docs/salinity.md) gives a 3.17 L shortfall. Select **Try AED 0.50 mixing** to see which option costs less at the example prices. |

**What runs today.** The browser calculates schedules and can request fresh Open-Meteo forecasts. The saved example works offline. The server [accepts device readings](docs/setup.md#field-setup). Its [automated test](tests/mvp.test.mjs) uses sample readings and test services. AI and WhatsApp require configuration. The demo does not control a generator, dispatch tankers or establish irrigation safety.

**Estimated bench cost.** Four jumper wires connect the board and sensor. The listed parts total AED 48 for a [compatible Uno R3 with cable](https://besomi.com/ae_en/dedb0463-sparetronic-arduino-uno-r3-microcontroller-development-board-usb-cable-included-dip.html) at AED 31, an [HC-SR04](https://besomi.com/ae_en/stsx0003-hc-sr04-ultrasonic-distance-sensor-2cm-to-400cm-range-precise-object-detection.html) at AED 10 and [jumpers](https://besomi.com/ae_en/cwjw0003-male-to-female-jumper-wire-set-20cm-length-40pcs-flexible-durable.html) at AED 7. This estimate excludes the computer, mounting, tank, generator and field installation. No paid API is needed for the local monitor or its reports.

**Software verification.** The Uno sketch compiled for `arduino:avr:uno`. A browser check with simulated serial input sent a 3 L reading through the local server and copied it into the saved Liwa profile. At 2 L the monitor requested backup. Missing or unstable echoes disabled transfer. These software checks used no physical measurements or live messaging service.

## Run the checks

Use Node.js 24 in the repository root. The first two commands replay the tanker and scheduling examples. The next two check the application and bundled media.

```sh
node proof/check.mjs
node proof/priority-check.mjs
npm test
npm run check:media
```

For accounts and device endpoints, run `npm start` and open [local Ghayth](http://127.0.0.1:4173/). [Model assumptions](docs/model.md) · [Server and integrations](docs/setup.md)
