# Ghayth · غيث

**Team Wasl · Tatweer Environment · Al Dhafra**

A Liwa farmer needs 10 litres by 8 am and has AED 2 for electricity. Can the farm wait for humidity to rise, or is it time to call a tanker? Ghayth uses the weather forecast, the electricity tariff and the water already in the tank to compare those options.

### [▶ Watch the full walkthrough · 4:25](https://raw.githack.com/nathankahsay17-cloud/Ghayth/c18393baaf47b8531c8e2da1f571156b30ff1554/dist/guide.html)

[![Play the Ghayth film with chapter navigation and captions](readme-video.jpg)](https://raw.githack.com/nathankahsay17-cloud/Ghayth/c18393baaf47b8531c8e2da1f571156b30ff1554/dist/guide.html)

**[Try the guest demo](https://raw.githack.com/nathankahsay17-cloud/Ghayth/c18393baaf47b8531c8e2da1f571156b30ff1554/dist/index.html)** · [Download the MP4](dist/media/walkthrough.mp4?raw=true) · [See the Liwa results](proof/README.md) · [Run locally](#run-locally)

The player and guest demo open without an account. If the host displays an external content notice, select **Open the page**.

Choose **Water scenarios** and select **Simulate a dry night**. The tank will reach its reserve at 8 am. Change the delivery time from six hours to four. The latest time to call moves from **2 am to 4 am**. This assumes the tanker arrives on time.

**At 2:59**, the grower sets a daily target of 10 L. Over 62 simulated days, the schedule using two forecasts reduced the total water shortfall by **39.9 L** compared with the GFS cost schedule. The extra grid electricity cost **AED 24.66**.

The walkthrough uses saved weather data, sample meter readings and simulated AI and sensor responses. The WhatsApp exchange is an illustration.

## Changes since Milestone 3

1. Growers can ask whether the farm can collect a given volume by a deadline within an electricity budget. The farm assistant compares waiting longer with spending more.
2. A new [Liwa comparison](proof/README.md) lets a grower change the daily target and compare five schedules across 62 days. The comparison shows the water shortfall and grid electricity cost for each schedule.
3. The Arabic interface, captioned walkthrough and saved weather data let a grower try the same decision in either language. An operator with a server account can save meter readings and check forecast accuracy across devices.

## Proposed pilot

A farm manager could start with one generator and log the litres collected, grid electricity used and tanker calls under the usual schedule and the proposed schedule. At a daily target of 10 L, avoiding one litre of shortfall in the simulation cost about **AED 0.62 in extra grid electricity**. A farm would also need to account for equipment, maintenance and delivery before deciding whether to switch.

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

### Models and keys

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

## Farm assistant

Ask **“Can I collect 10 litres at Liwa by 8 am for AED 2?”** With the saved forecast from 8 December 2026, the estimate is **8.72 L**. The model offers two ways to reach the target.

| Choice | Estimated water | Grid cost |
| --- | ---: | ---: |
| Wait until 10 am | 10.12 L | AED 1.95 |
| Keep the 8 am deadline and raise the budget | 10.05 L | AED 2.37 |

Live weather changes the result. The assistant compares whole operating hours with the earliest productive hours. **Harvest planner** also permits partial hours. Ghayth estimates water use and electricity costs. The operator controls the equipment.

1. In **Electricity bill**, try the sample or enter the consumption and charge. A configured AI connection can read a redacted image or PDF up to 6 MB. Check the tariff before applying it.
2. In **Accuracy**, pair each estimate with the meter reading for that run. After three pairs, the operator can adjust capture efficiency. The calculation uses up to 12 pairs per site.
3. In **Devices & alerts**, move the simulated tank slider or pair a gateway. A linked WhatsApp number can request the current briefing.

## Water planning and irrigation

1. Select **Liwa date farm**, **Madinat Zayed eco-camp**, or **Ghaf reserve pilot**. Check the hourly chart and the map, then compare how much water goes to date palms and Ghaf trees.
2. Open **Harvest planner**, change **Maximum run hours** to 5 and run the plan. Compare litres, grid kWh and AED against the previous plan. Lower tank headroom to see how production is constrained.
3. Open **Water scenarios** and select **Simulate a dry night**. With 27 L at 8 PM, a 15 L reserve and demand of 1 L/h, the reserve is reached at 8 AM UAE. Change the delivery lead from six to four hours to move the ordering deadline from 2 AM to 4 AM.
4. Open **Liwa · Compare cost and water supply** under **Water scenarios**. Change the target, weather period or comparison schedule. This historical simulation runs independently of the live plan and does not control a device.
5. Under **Generator placement**, drag the spare between the three sites. Compare additional usable litres and fill the most humid site’s tank. Under **Solar cooling**, switch storage on and change overnight losses to see the grid electricity difference.
6. In **Impact ledger**, add opening and closing readings, locally used replacement volume, grid consumption and a field reference. Export the CSV. Guest records stay in this browser. Account records sync with this server.

## How the simulator works

Ghayth requests temperature, humidity, dew point, pressure, solar radiation, rainfall and reference evapotranspiration for three sites from Open-Meteo. A psychrometric model limits condensate by airflow, coil temperature, cooling power, capture efficiency and a configurable rated output. The scheduler ranks candidate hours by grid cost per litre, then respects operating time and storage limits. The irrigation calculation holds back a tank reserve and only allocates water available at dispatch.

The impact ledger compares grid emissions with estimated diesel use for an equivalent volume of delivered water. Harvesting can produce more emissions than delivery. Only delivery records can establish that a tanker trip was cancelled. The pilot uses a generic generator model and has no manufacturer affiliation.

[Model assumptions and sources](docs/model.md) · [Weather request and retrieval metadata](docs/provenance.json) · [Offline map and licences](dist/map/ATTRIBUTION.md)

## Field measurements

The Liwa comparison is a simulation. A field test would compare the recommended schedule with the farm’s usual practice using meter readings, opening and closing tank levels, and tanker delivery records. The main measures are forecast error, usable litres, grid kWh per litre and the volume of delivered water replaced. Generator placement and cooling storage also need tests with physical equipment.

## Host the server

For automatic WhatsApp messaging, the server must be reachable over public HTTPS. The guest demo works on a static host. Accounts and integrations require the Node server.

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

## Connect a sensor

1. Sign in, choose the farm site, save its profile and open **Farm assistant → Devices & alerts**. Register the gateway and save its token privately. The token can only submit readings.
2. Send a JSON POST to `/api/telemetry` using the token for that site. This example uses a POSIX shell with `DEVICE_TOKEN` already set privately. Replace the hostname with your deployed origin and use a dedicated test site for sample readings.

~~~sh
curl --fail-with-body https://ghayth.example.com/api/telemetry \
  -H "Authorization: Bearer $DEVICE_TOKEN" \
  -H 'Content-Type: application/json' \
  --data '{"tank":32.5,"watts":920,"kwh":146.2,"litres":302.1,"running":true,"humidity":72,"temperature":24.5,"soil":21}'
~~~

3. Select **Refresh** and check the latest sample. Tank and cumulative yield are in litres, energy in kWh, power in watts, temperature in °C, humidity and soil moisture in percent. Use the same ISO timestamp with offset in `at` for retries. If omitted, the server uses receipt time.
4. For alerts, opt in on the linked phone and save the site’s alert rules. A real, fresh tank reading can be applied to the planner within 15 minutes. Low readings are checked when received. Projected deadlines need monitoring and sensor forecasting enabled, a fresh reading and updated weather. Moving the demonstration slider only changes the simulator. Alerts are advisory.

## API reference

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

## Verify the installation

Run both checks from the project folder.

~~~sh
npm run check:media
npm test
~~~

The media check compares the bundled files with `server/assets.json`. The tests use temporary storage and simulated provider responses. To verify live connections, run the provider checks in **Manage integrations** and confirm that a message reaches the linked phone.

## Troubleshooting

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

[More setup and maintenance details](docs/setup.md) · [Back to the film](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/guide.html)
