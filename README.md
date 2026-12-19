# Ghayth · غيث

**[Judges’ guide · Try the MVP, inspect the data flow and run the checks](JUDGES.md)**

**Team Wasl · Tatweer Environment · Al Dhafra**

A grower in Liwa has AED 2 for electricity and needs 10 litres by 8 am. Can the farm wait for a more humid hour, or does a tanker need to leave now?

We built Ghayth to help growers in Al Dhafra decide when to run a water generator and when to call a tanker. Growers can plan the night in Arabic or English, check how much water reached the tank and use that reading to plan morning irrigation.

<a href="https://www.youtube.com/watch?v=xrVvm5fr-qY"><img src="readme-video.jpg" width="100%" alt="Watch the Ghayth walkthrough on YouTube"></a>

**[▶ Watch on YouTube · 6:36](https://www.youtube.com/watch?v=xrVvm5fr-qY)** · [Chapter player](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/guide.html?lang=en&v=27) · [Arabic captions](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/guide.html?lang=ar&v=27) · [Download the MP4](dist/media/walkthrough.mp4?raw=true)

**[Try Ghayth](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/index.html?lang=en)** · [جرّب غيث بالعربية](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/index.html?lang=ar) · [User testing and screenshots](usability/README.md) · [Run locally](#run-locally) · [Changes since Milestone 3](#changes-since-milestone-3)

The guest demo uses a saved forecast and needs no account or API key. If the preview host shows a notice, select **Open the page**. The walkthrough shows our tank monitor. We used simulated readings, sample AI results and an illustrated WhatsApp exchange for the examples.

[Liwa forecast · 0:18](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=18s) · [Bill review · 0:58](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=58s) · [AI assistant · 1:45](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=105s) · [Tank monitor · 3:34](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=214s) · [Using a reading · 4:10](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=250s) · [Night decision · 4:26](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=266s)

## How long can the grower wait?

**[Try the tank monitor](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/tank.html?lang=en)** · [جرّب مراقب الخزان](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/tank.html?lang=ar) · [Wiring and calibration](docs/tank-monitor.md) · [Uno firmware](firmware/GhaythTank/GhaythTank.ino)

<img src="docs/tank-monitor.webp" alt="Our tank monitor with an HC-SR04 ultrasonic sensor connected to an Uno R3 compatible board by four wires" width="420">

**Our team assembled, programmed and calibrated this monitor for Ghayth.** The monitor gave good readings in our bench check. The parts cost an estimated **AED 48** for a board compatible with the Uno R3, an ultrasonic sensor and a set of jumper wires. Only four wires are needed. The sensor sits above the water. The grower can try the monitor with a USB cable and a computer, without replacing the tank or buying a subscription.

Our firmware checks five echoes and sends a stable distance to the browser. The grower records the empty gap and the gap at a known fill volume. Ghayth converts the next reading to litres and calculates how long the farm can wait while protecting its reserve. The grower can save each decision as a PDF or CSV report.

**Try one change.** In **Example**, save the 3 L reading and select **Remove 1 L**. Waiting 30 minutes requires 2.75 L under these settings. At 2 L, a normal delivery would arrive too late. Save the new reading to compare both decisions. These litres are simulated.

### How the monitor helps the AI assistant

The grower can send a fresh USB reading to the farm account and copy it into the planner. With AI enabled, the assistant interprets a question such as “When should I call a tanker for Liwa if delivery takes six hours?” The planner uses the tank balance, hourly forecast, farm settings and delivery time to calculate the answer. With WhatsApp configured and alerts enabled, the server can also warn the grower automatically when the reserve is at risk. The grower decides whether to call.

## When should the grower call?

Open **Water scenarios** and select **Simulate a dry night**. The tank reaches its reserve at 8 am. Change delivery time from six hours to four. The latest call moves from **2 am to 4 am**.

University professors and students who tried the planner found it easy to miss the call deadline on a phone. We put the deadline beside the delivery slider so growers can see it change as they adjust the delivery time.

## Is it worth mixing in well water?

**[Try the Liwa South example](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/blend/index.html?case=liwa&lang=en)** · [جرّب مثال جنوب ليوا](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/blend/index.html?case=liwa&lang=ar) · [▶ Watch the 44 second clip](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/media/liwa-south.mp4) · [Download clip](dist/media/liwa-south.mp4?raw=true)

1. Choose **Well at 5.0**. After normal use, the reserve and a small buffer, the tank has 2 L to spare. Adding 4 L from the well meets the trial salinity target.
2. Select **Liwa South · 22**. For the same 6 L batch, the farm now needs another **3.17 L** of lower salinity water. With six hours for delivery and a 30 minute buffer, the supply check falls at **00:30** for irrigation at 07:00.
3. Select **Try AED 0.50 mixing**. Then open **Edit example prices** and try a fee of AED 0.83. Both options now cost the same.

| Mixing fee | With well water | Without well water | Result |
| --- | ---: | ---: | --- |
| AED 1.00 | AED 4.17 | AED 4.00 | Skipping the well costs 17 fils less |
| AED 0.83 | AED 4.00 | AED 4.00 | Equal cost |
| AED 0.50 | AED 3.67 | AED 4.00 | Mixing costs 33 fils less |

[Environment Agency Abu Dhabi, Table 16](https://ead.gov.ae/-/media/Project/EAD/EAD/Documents/Resources/Soil-Salinity-Management-Plan.pdf#page=52) reports well water conductivity of **22 dS/m** at one study site in Liwa South. This is a historical reading. The trial uses an illustrative limit, AED 1 per extra litre and no delivery fee. Conductivity alone cannot establish crop suitability. [See the calculation and sample check](docs/salinity.md).

## Changes since Milestone 3

| Feature | What the grower can do |
| --- | --- |
| [Tank monitor · 3:34](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=214s) | Measure the gap over USB, convert it to litres and compare two decisions in a report. |
| [Connected planning · 4:10](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=250s) | Send a reading to the farm account and use the latest balance when asking about backup. |
| [Farm assistant · 1:45](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=105s) | Ask for a volume, budget and deadline. Compare waiting with spending more. |
| [Tanker timing · 3:12](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=192s) | Adjust delivery time and see the deadline beside the control on a phone. |
| [Night decision](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/decision/index.html) | Try a dry night or enter a tank level and electricity reading. Carry the tank balance into the morning salinity check. |
| [Liwa South · 2:28](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=148s) | Compare mixing and replacement costs, check a small sample and save a trial record. |
| [Daily water target · 5:10](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=310s) | Compare five schedules over 62 days. |

[Watch the night decision](docs/Ghayth_Night_Demo.mp4?raw=true). In this separate example, the cheapest hour starts too late to check the harvest before the tanker deadline. Running earlier costs about AED 0.67. Select **No water collected** to see the backup decision at 00:30.

## What the simulation shows

At a target of 10 L a day, using GFS and IFS forecasts reduced the total shortfall by **39.9 L** over 62 simulated days compared with the GFS schedule focused on cost per litre. The extra grid electricity cost **AED 24.66**, about AED 0.62 for each litre of shortfall avoided. [Inspect the data and calculations](proof/README.md).

A farm manager could compare the proposed schedule with the usual one using litres collected, electricity bills and tanker orders. Before any irrigation trial, a specialist would check water chemistry, soil and crop requirements.

## Run locally

**Guest demo**

Download the ZIP from GitHub and extract it. Open `dist/index.html` in a browser. No account or API key is required. The video, chapter menu and English and Arabic captions are in `dist/guide.html`.

**Accounts and integrations**

Install [Node.js 24](https://nodejs.org/en/download) on macOS, Windows or Linux. In the folder containing `package.json`, start the app from Terminal or PowerShell.

~~~sh
npm start
~~~

Open [http://127.0.0.1:4173/](http://127.0.0.1:4173/) and keep the terminal open. Select **العربية** or **English** to change language. Press **Ctrl+C** in the terminal to stop the server.

The server also starts with `node server/local.mjs`. All dependencies are included.

[Create an account](#create-an-account) · [Connect OpenAI](#connect-openai) · [Connect WhatsApp Business](#connect-whatsapp-business)

| Feature | Requirements |
| --- | --- |
| Try the tank report | Open `dist/tank.html` in a browser. Example mode needs no equipment. |
| Measure a tank | Uno R3 with the included firmware, HC-SR04, a USB data cable and desktop Chrome |
| Plan a harvest, simulate a dry night and compare sites | Guest preview with the saved forecast |
| Save farm profiles, record readings and calibrate estimates across devices | Node server and an account on that server |
| Update hourly weather | Internet access to Open-Meteo |
| Interpret custom requests, transcribe speech and read a bill | An account on the server and a configured OpenAI project |
| Receive briefings or sensor alerts on a phone | Public HTTPS server, Meta integration, linked number and consent. Voice needs OpenAI. |

## Create an account

1. Select **Sign in → Create an account**. Enter a display name, a username and a password. Usernames allow 3 to 32 letters, numbers, dots, underscores or hyphens. Passwords must contain 10 to 128 characters.
2. Store the recovery code privately and select **I saved my code**. To reset a password, choose **Forgot your password?** and enter the username and recovery code.
3. Sign in to the same server on another device to access saved work. Guest data stays in the original browser.

### Administrator access

One administrator manages the connections for everyone on the server. Other users can use the configured services without seeing the keys.

1. Sign in, select your name and expand **Administrator setup**.
2. For a local installation, copy the private administrator setup code for **Ghayth** from the running terminal. It changes on restart until claimed. On a hosted installation, use your private `WASL_ADMIN_CODE`.
3. Enter the code and select **Unlock settings**. Select your name again and open **Manage integrations**.

## Connect OpenAI

1. Open [OpenAI API keys](https://platform.openai.com/api-keys), choose a project with API access and [billing](https://platform.openai.com/settings/organization/billing/overview), then create a private project key. API usage is billed separately.
2. In **Ghayth → your name → Manage integrations**, paste the key in **OpenAI API key**. Scroll down and select **Save settings**. The server encrypts the stored key.
3. Reopen **Manage integrations → Test AI**. This makes one structured text request. The provider may charge for tests and analysis.
4. In **Farm assistant**, ask “Can I collect 10 litres at Liwa by 8 am for AED 2?” and select **Calculate**. Check the extracted site, target, budget and time. Weather and the farm model determine the estimate. Try a voice question to verify transcription.
5. In **Electricity bill**, choose a redacted JPEG, PNG, WebP or PDF up to 6 MB and select **Read bill**. Review consumption, charge and tariff before applying it. For a tiered tariff, select the relevant rate yourself.

<details>
<summary><strong>Model settings, privacy and API keys</strong></summary>

The server uses the defaults below. To change a model, select a compatible option from the [models available to your project](https://developers.openai.com/api/docs/models) and enter its ID under **Model overrides**.

| Field | Private environment variable | Default or purpose |
| --- | --- | --- |
| OpenAI API key | `OPENAI_API_KEY` | Project key for server requests |
| Text and vision model | `OPENAI_DRAFT_MODEL` | `gpt-6-luna` for Responses API structured output and vision |
| Transcription model | `OPENAI_TRANSCRIPTION_MODEL` | `gpt-transcribe` for audio input |
| Speech model | `OPENAI_SPEECH_MODEL` | `gpt-4o-mini-tts` for spoken Arabic replies |
| Voice | `OPENAI_SPEECH_VOICE` | `coral` |

Spoken replies use `/v1/audio/speech`. OpenAI [lists 6 January 2027](https://developers.openai.com/api/docs/deprecations) as the retirement date for `gpt-4o-mini-tts`. If its replacement needs a different endpoint, update the speech adapter. Text replies remain available if speech generation fails.

Enter credentials in **Manage integrations** or in the host’s private environment. Saved settings take priority. A blank secret field keeps the current value. To replace it, enter a new value and save. **Disconnect** clears saved settings and prevents the server from using the corresponding environment values until the connection is configured again.

Text, recordings and files selected for analysis go to the configured provider. Get permission before sharing them. Keep keys, tokens, contact details, recovery codes and databases out of GitHub, screenshots and browser scripts.

</details>

## Explore the app

<details>
<summary><strong>Planning examples and model assumptions</strong></summary>

### Farm assistant

Ask **“Can I collect 10 litres at Liwa by 8 am for AED 2?”** With the saved forecast from 8 December 2026, the estimate is **8.72 L**. The model offers two ways to reach the target.

| Choice | Estimated water | Grid cost |
| --- | ---: | ---: |
| Wait until 10 am | 10.12 L | AED 1.95 |
| Keep the 8 am deadline and raise the budget | 10.05 L | AED 2.37 |

Live weather changes the result. The assistant compares whole operating hours with the earliest productive hours. **Harvest planner** also permits partial hours. Ghayth estimates water use and electricity costs. The operator controls the equipment.

1. In **Electricity bill**, try the sample or enter the consumption and charge. A configured AI connection can read a redacted image or PDF up to 6 MB. Check the tariff before applying it.
2. In **Accuracy**, pair each estimate with the meter reading for that run. After three pairs, the operator can adjust capture efficiency. The calculation uses up to 12 pairs per site.
3. In **Devices & alerts**, move the simulated tank slider or pair a gateway. A linked WhatsApp number can request the current briefing.

### Water planning and irrigation

1. Select **Liwa date farm**, **Madinat Zayed desert camp**, or **Ghaf reserve pilot**. Check the hourly chart and the map, then compare how much water goes to date palms and Ghaf trees.
2. Open **Harvest planner**, change **Maximum run hours** to 5 and run the plan. Compare litres, grid kWh and AED against the previous plan. Lower tank headroom to see how production is constrained.
3. Open **Water scenarios** and select **Simulate a dry night**. With 27 L at 8 PM, a 15 L reserve and demand of 1 L/h, the reserve is reached at 8 AM UAE. Change the delivery lead from six to four hours to move the ordering deadline from 2 AM to 4 AM.
4. Open **Liwa · Compare cost and water supply** under **Water scenarios**. Change the target, weather period or comparison schedule. This historical simulation runs independently of the live plan and does not control a device.
5. Under **Generator placement**, drag the spare between the three sites. Compare additional usable litres and fill the most humid site’s tank. Under **Solar cooling**, switch storage on and change overnight losses to see the grid electricity difference.
6. Open **Irrigation salinity** under **Water scenarios** to compare the well readings, change the prices or check a sample. The **Night decision** screen also has a **Check salinity** link that carries over the current tank reading.
7. In **Impact ledger**, add opening and closing readings, locally used replacement volume, grid consumption and a field reference. Export the CSV. Guest records stay in this browser. Account records sync with this server.

### How the simulator works

Ghayth requests temperature, humidity, dew point, pressure, solar radiation, rainfall and reference evapotranspiration for three sites from Open-Meteo. A psychrometric model limits condensate by airflow, coil temperature, cooling power, capture efficiency and a configurable rated output. The scheduler ranks candidate hours by grid cost per litre, then respects operating time and storage limits. The irrigation calculation holds back a tank reserve and only allocates water available at dispatch.

The impact ledger compares grid emissions with estimated diesel use for an equivalent volume of delivered water. Harvesting can produce more emissions than delivery. Only delivery records can establish that a tanker trip was cancelled. The pilot uses a generic generator model and has no manufacturer affiliation.

[Model assumptions and sources](docs/model.md) · [Weather request and retrieval metadata](docs/provenance.json) · [Offline map and licences](dist/map/ATTRIBUTION.md)

</details>

## Host the server

Use a public HTTPS address for WhatsApp and persistent storage for shared accounts.

<details>
<summary><strong>Server hosting and environment variables</strong></summary>

1. Connect the **Ghayth** repository to a host that supports Node.js 24, a persistent writable disk and a process that runs continuously. Use the repository root, the directory with `package.json`. No build step is required. Set the start command to `npm start`.
2. Attach the disk, for example at `/var/data`. Run one service instance for this SQLite database. If running both projects, give each its own domain, credentials and storage directory.
3. In the host’s environment settings, configure the following values. Replace the sample domain with your actual domain. Forward the whole origin, including `/api/*`, to this same service.

| Variable | Value |
| --- | --- |
| `HOST` | `0.0.0.0` behind the host’s HTTPS proxy |
| `PORT` | Keep the port assigned by the host |
| `PUBLIC_ORIGIN` | `https://ghayth.example.com` with no path, query or trailing slash |
| `WASL_DATA` | `/var/data/ghayth` on the private mounted disk, outside the repository |
| `WASL_ADMIN_CODE` | A long, random setup secret of at least 12 characters. Remove it after claiming the administrator account. |
| `WASL_MASTER_KEY` | Optional stable encryption key of 64 random hexadecimal characters. Otherwise the server creates `integration.key` inside its data directory. |
| `TRUST_PROXY` | Leave unset unless the trusted proxy replaces `X-Real-IP` and blocks direct access. Only then use `1`. |

4. Deploy and open `https://ghayth.example.com/api/status` on your own domain. Look for `"app":"ghayth"` and `"ok":true`. Open the site, claim [administrator access](#administrator-access) and configure the providers on that deployment.
5. Keep the data directory private. Local data defaults to `~/.team-wasl/ghayth`. Back up the stopped database and protect the corresponding encryption key separately. Reuse the same key on restart and restore.

For a private environment file, run `node --env-file=../private-ghayth.env server/local.mjs` from this repository with that file outside it. The standard start command reads the process environment.

</details>

## Connect WhatsApp Business

### 1. Set up Meta

1. Open the [Meta App Dashboard](https://developers.facebook.com/apps/). Create or select a business app, add the **WhatsApp** use case and associate your business portfolio. See the [Cloud API quickstart](https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started).
2. Open **WhatsApp → API Setup**, or **Use cases → WhatsApp → Customize → API Setup**. Choose the test number and add a test recipient you control. Complete Meta’s verification on that phone. Send the sample message from Meta to verify the test recipient.
3. Use a separate Meta app and number for each project for the simplest routing. Each service expects its own webhook. For production, register your sending number, complete Meta’s required business setup and assign the app and WhatsApp Business Account to an authorized system user. Grant `whatsapp_business_messaging` for sending and `whatsapp_business_management` for account management as needed. Replace the temporary token before it expires.

### 2. Enter the connection details

In the **hosted** Ghayth app, select **your name → Manage integrations → WhatsApp Business**. These fields also have private server environment equivalents.

| Field in Ghayth | Where to get it | Environment name |
| --- | --- | --- |
| Phone number ID | Copy the numeric **Phone number ID** from API Setup. The WhatsApp Business Account ID is a different value. | `WA_PHONE_NUMBER_ID` |
| Business number with country code | The actual sending phone number, digits only, including country code. This enables the direct chat link. | `WA_BUSINESS_NUMBER` |
| Graph API version (vXX.0) | Use the supported version in the Meta API Setup sample URL, including the leading `v`. | `META_GRAPH_VERSION` |
| Access token | Temporary API Setup token for testing or the authorized system user’s token for the deployed number | `WA_ACCESS_TOKEN` |
| Meta app secret | **App settings → Basic → App secret → Show** for this Meta app | `WA_APP_SECRET` |
| Webhook verification token | Create a random private string yourself. Paste the exact same value in Meta during verification. | `WA_VERIFY_TOKEN` |
| Approved alert template · optional | Approved template name with one positional text variable `{{1}}` in the body | `WA_TEMPLATE` |
| Template language code | The exact approved translation code. The default is `en_US`. | `WA_TEMPLATE_LANG` |

Select **Save settings**. Reopen **WhatsApp Business → Check number**. This tests the number ID and access token. Verify incoming and outgoing messages separately below.

### 3. Connect the webhook

1. Copy the callback displayed in the app. It should have this form with your real domain.

~~~text
https://ghayth.example.com/api/whatsapp
~~~

2. In Meta, open the WhatsApp use case’s **Configuration → Webhooks**. Enter that callback and the matching **Webhook verification token**. Choose **Verify and save**.
3. Select the **WhatsApp Business Account** object, subscribe to the **messages** field and confirm the app is [subscribed to the correct account](https://www.postman.com/meta/whatsapp-business-platform/request/c1ai24q/subscribe-to-your-waba). See [Meta’s webhook guide](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/overview).
4. The same route receives the verification GET and signed message POST. Allow both methods through the HTTPS proxy. Preserve the original request body and `X-Hub-Signature-256` header. The app secret verifies incoming signatures.

### 4. Link a phone and test

1. Sign in, select your name and choose **Link WhatsApp**. Send the generated `LINK` message, including the code, from your own WhatsApp to the configured business number. During testing, use a verified test recipient.
2. Enter the six digits from the reply in the app within ten minutes. Choose **Allow WhatsApp notifications**. Send `STOP` or turn off notifications in your account to pause alerts.
3. For users who have opted in to alerts, configure an approved template and language for messages outside the 24 hours after their last message. A queue entry marked `accepted` means Meta received the request. Check the phone to confirm delivery.

Save a farm profile, then send “Can I collect 10 litres at Liwa by 8 am for AED 2?” from the linked phone. Compare the reply with the current forecast. Basic text questions use local keywords. With OpenAI configured, send «متى أطلب صهريجًا في ليوا؟» as a voice note to check the spoken Arabic reply.

## Weather and data

The browser and server use [Open-Meteo](https://open-meteo.com/en/docs) at `https://api.open-meteo.com/v1/forecast`. The pilot requires no weather key. Allow outbound HTTPS for fresh forecasts. The server exposes `GET /api/forecast`. Check the source and time shown in the dashboard before using any estimate. The bundled fallback uses a dated snapshot, so the current phone briefing can differ from the browser example.

## Tank readings

Open **Farm assistant → Devices & alerts → Open tank monitor**. The monitor runs in a separate tab. **Example** and **Manual** keep readings in the browser. USB mode works with the [Uno sketch and setup instructions](docs/tank-monitor.md). The monitor can run offline.

For a connected test, run `npm start`, sign in on [local Ghayth](http://127.0.0.1:4173/) and create a device token for the farm. In the [local monitor](http://127.0.0.1:4173/tank.html), connect and calibrate the USB device. Under **Send one reading to local Ghayth**, enter the token and press **Send current reading**. Only the litres and timestamp go to the [telemetry API](docs/setup.md#field-setup). Each upload requires a click.

In **Devices & alerts**, select **Refresh** and **Copy tank level into planner** within 15 minutes. For connected WhatsApp briefings, choose **Use fresh tank readings in WhatsApp forecasts**. Enable **Alert on low readings** and save the rules for automatic alerts. A hosted server needs a gateway sending readings to that same account. The separate night planner accepts an entered tank balance or a simulation.

<details>
<summary><strong>API reference and request limits</strong></summary>

The browser calls the Node server on the same origin. Sign in to use account features. Only the administrator can manage integrations. Provider tokens stay on the server.

| Routes | Purpose |
| --- | --- |
| `/api/status` | Public health check |
| `/api/account` · `/api/state` | Account sessions and saved work |
| `/api/settings` · `/api/link` | Administrator integrations and personal WhatsApp linking |
| `/api/whatsapp` | Meta verification and signed incoming events |
| `/api/forecast` · `/api/advisor` | Site weather and interpretation of text or recorded questions |
| `/api/bill` · `/api/brief` | Electricity bill extraction and account briefing |
| `/api/devices` · `/api/telemetry` | Device management and sensor uploads using a device token |

The local map assets are bundled. Daily limits default to 25 web AI requests per user (`USER_AI_LIMIT`), 200 overall (`TOTAL_AI_LIMIT`), 40 WhatsApp turns per number (`WA_DAILY_LIMIT`) and 250 overall (`WA_TOTAL_LIMIT`). Set usage limits and provider budgets before opening registration.

</details>

## Verify the installation

Run these checks from the project folder with Node.js 24.

~~~sh
npm run check:media
npm test
node proof/check.mjs
node proof/priority-check.mjs
~~~

The media check compares the bundled files with `server/assets.json`. The tests use temporary storage and simulated provider responses. To verify live connections, run the provider checks in **Manage integrations** and confirm that a message reaches the linked phone.

## Troubleshooting

<details>
<summary><strong>Common issues and solutions</strong></summary>

| Symptom | Check |
| --- | --- |
| Only guest mode appears | Run `npm start`, then open the server address. Opening an HTML file or a static preview provides the demo. |
| No **Manage integrations** | Use the administrator account on this installation. Only the first administrator can claim setup. |
| AI test fails | Check the API project, billing, spending limits and model access. Save any corrected fields and retry. Test speech and images separately. |
| Microphone is blocked | Open localhost or HTTPS, grant microphone permission, then try the recording again. |
| Webhook verification fails | Check the exact public origin, callback path, HTTPS certificate and matching verification token. |
| Number check passes but no reply arrives | Check the test recipient, app secret, token expiry, subscription to `messages` and the selected number’s WhatsApp Business Account. |
| Alerts stay queued | Check consent, approved template and language, the customer service window and the message queue in the app. |
| Settings vanish after redeployment | Reattach the same persistent data directory and restore the matching encryption key. |
| Video appears stale or missing | Use the direct MP4 link, confirm `dist/media/walkthrough.mp4` exists and run `npm run check:media`. |

</details>

[More setup and maintenance details](docs/setup.md) · [Watch on YouTube](https://www.youtube.com/watch?v=xrVvm5fr-qY)
