# Ghayth · غيث

**Team Wasl · Tatweer Environment · Al Dhafra**

Can a farmer in Liwa collect ten litres of water by 8 am for two dirhams? Ghayth compares hourly weather, electricity costs and available tank space. It shows the trade-off between waiting for better conditions and calling a backup tanker.

### [▶ Watch the full walkthrough · 4:04](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/guide.html)

[![Play the Ghayth film with chapter navigation and captions](readme-video.jpg)](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/guide.html)

**[Try the demo in English](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/index.html?lang=en)** · **[جرّب النسخة العربية](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/index.html?lang=ar)** · [شاهد الشرح بالعربية](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/guide.html?lang=ar) · [Download the MP4](dist/media/walkthrough.mp4?raw=true)

[0:33 AI farm assistant](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/guide.html?chapter=4) · [1:01 Tanker deadline](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/guide.html?chapter=5) · [1:15 Sensor alerts](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/guide.html?chapter=6) · [2:28 AI bill review](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/guide.html?chapter=12) · [3:40 Forecast accuracy](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/guide.html?chapter=16)

The film shows the working interface with saved weather, sample meter readings and simulated AI and sensor responses. The WhatsApp conversation is illustrated. The demo links above open a static copy of the `main` branch. For accounts and private integrations, run the server below.

**[Start](#run-locally) · [Farm walkthrough](#try-the-farm-assistant) · [OpenAI](#connect-openai) · [Hosting](#host-the-server) · [WhatsApp](#connect-whatsapp-business) · [Devices](#connect-a-sensor) · [Troubleshooting](#troubleshooting)**

## Run locally

1. Download the repository with **Code → Download ZIP**, then extract it. Install [Node.js 24](https://nodejs.org/en/download) on macOS, Windows or Linux.
2. Open Terminal or PowerShell in the folder containing `package.json` and run the following command. All dependencies and demonstration media are included.

~~~sh
npm start
~~~

3. Open **[http://127.0.0.1:4173/](http://127.0.0.1:4173/)** and keep the terminal open. Select **العربية** or **English** to switch languages. Press **Ctrl+C** in the terminal to stop the server.

You can also use `node server/local.mjs`. For a guest preview, open `dist/index.html` directly. To watch offline, open `dist/guide.html` in your browser. If the online player shows an older copy, use the MP4 link above or download the repository.

| What you want to try | What you need |
| --- | --- |
| Plan a harvest, simulate a dry night and compare sites | Guest preview with the saved forecast |
| Save farm profiles, record readings and calibrate estimates across devices | Node server and an account on that server |
| Update hourly weather | Internet access to Open-Meteo |
| Interpret custom requests, transcribe speech and read a bill | Signed-in account and a configured OpenAI project |
| Receive briefings or sensor alerts on a phone | Public HTTPS server, Meta integration, linked number and consent. Voice needs OpenAI. |

## Create an account

1. On the running server, select **Sign in → Create an account**. Enter your display name, a username of 3–32 letters, numbers, dots, underscores or hyphens, and a password of at least 10 characters.
2. Save the one-time recovery code privately and select **I saved my code**. If needed, use **Forgot your password?** with your username and recovery code.
3. Sign in on another device using the same server to access saved work. Ghayth and Qafilah keep separate accounts. A guest preview keeps local changes in that browser.

### Administrator access

The server owner does this once per installation. Other users can use the configured service without entering any keys.

1. Sign in, select your name and expand **Administrator setup**.
2. For a local installation, copy the private administrator setup code for **Ghayth** from the running terminal. It changes on restart until claimed. On a hosted installation, use your private `WASL_ADMIN_CODE`.
3. Enter it and select **Unlock settings**. Open your name → **Manage integrations**. Only one account can claim this role. If you are using the combined launcher, use the code for the correct project.

## Connect OpenAI

1. Open [OpenAI API keys](https://platform.openai.com/api-keys), choose a project with API access and [billing](https://platform.openai.com/settings/organization/billing/overview), then create a private project key. A ChatGPT subscription and API billing are separate.
2. In **Ghayth → your name → Manage integrations**, paste the key in **OpenAI API key**. Scroll down and select **Save settings**. The application stores the key encrypted on this server.
3. Reopen **Manage integrations → Test AI**. This makes one structured text request. Provider tests and real analyses can incur charges.
4. In **Farm assistant**, ask “Can I collect 10 litres at Liwa by 8 am for AED 2?” and select **Calculate**. Check the extracted site, target, budget and time. Weather and the farm model determine the estimate. Try a voice question to verify transcription.
5. In **Electricity bill**, choose a redacted JPEG, PNG, WebP or PDF up to 6 MB and select **Read bill**. Review consumption, charge and tariff before applying it. For a tiered tariff, select the relevant rate yourself.

### Models and keys

Configure fields under **Model overrides** only if needed. These are the defaults in the code. Check [available models](https://developers.openai.com/api/docs/models) and use compatible models enabled for your project.

| Field | Private environment variable | Default or purpose |
| --- | --- | --- |
| OpenAI API key | `OPENAI_API_KEY` | Project key for server requests |
| Text and vision model | `OPENAI_DRAFT_MODEL` | `gpt-6-luna` for Responses API structured output and vision |
| Transcription model | `OPENAI_TRANSCRIPTION_MODEL` | `gpt-transcribe` for audio input |
| Speech model | `OPENAI_SPEECH_MODEL` | `gpt-4o-mini-tts` for spoken Arabic replies |
| Voice | `OPENAI_SPEECH_VOICE` | `coral` |

The speech integration uses `/v1/audio/speech`. OpenAI lists 6 January 2027 as the shutdown date for the default speech model. Check [deprecations](https://developers.openai.com/api/docs/deprecations) before deployment. A replacement using a different endpoint requires an adapter change. Text replies can still arrive if audio generation fails.

For provider credentials, choose the administrator form or the host’s private environment. In-app settings take priority. Leave a secret field blank to keep it, or enter a new value and save to rotate it. **Disconnect** clears that integration and masks its environment values until you save new settings. Enter credentials separately on each server.

Only submit material you have permission to share. Analysis sends selected text, recordings and files to the configured provider. Keep API keys, access tokens, personal contacts, recovery codes, databases and all private configuration out of GitHub, screenshots and browser scripts.

## Try the farm assistant

- Ask for **10 litres at Liwa by 8 am for AED 2**. Try a longer deadline or higher budget. The plan compares whole operating hours against the earliest productive hours. The separate Harvest planner allows partial hours.
- Open **Electricity bill**. Try the sample or enter a charge and consumption. With an AI key, upload a redacted image or PDF up to 6 MB. Review the tariff before applying it.
- In **Accuracy**, pair baseline estimates and actual meter output for the same run. After three pairs, optionally apply a bounded adjustment to capture efficiency. It uses up to 12 pairs per site.
- In **Devices & alerts**, move the simulated tank slider, or pair an actual gateway. A connected WhatsApp account can request a current briefing.

The saved forecast is dated 8 December 2026. On that snapshot with the default profile, the AED 2 example gives about 8.72 L by 8 am. Waiting until 10 am or increasing the budget to AED 2.37 can meet the target. Live weather produces different results. Water, power and irrigation outputs are model estimates. The application does not control equipment.

## Try the pilot

1. Select **Liwa date farm**, **Madinat Zayed eco-camp**, or **Ghaf reserve pilot**. Inspect the hourly chart, map and date-palm/Ghaf allocation.
2. Open **Harvest planner**, change **Maximum run hours** to 5 and run the plan. Compare litres, grid kWh and AED against the previous plan. Lower tank headroom to see how production is constrained.
3. Open **Water scenarios** and select **Simulate a dry night**. With 27 L at 8 PM, a 15 L reserve and demand of 1 L/h, the reserve is reached at 8 AM UAE. Change the delivery lead from six to four hours to move the ordering deadline from 2 AM to 4 AM.
4. Under **Generator placement**, drag the spare between the three sites. Compare additional usable litres and fill the most humid site’s tank. Under **Solar cooling**, switch storage on and change overnight losses to see the grid electricity difference.
5. In **Impact ledger**, add opening and closing readings, locally used replacement volume, grid consumption and a field reference. Export the CSV. Guest records stay in this browser. Account records sync with this server.

## How the simulator works

The forecast queries temperature, relative humidity, dew point, surface pressure, solar radiation, rainfall and reference evapotranspiration at three coordinates. A psychrometric model limits condensate by airflow, coil temperature, cooling power, capture efficiency and a configurable rated output. The scheduler ranks candidate hours by grid cost per litre, then respects operating time and storage limits. The irrigation calculation holds back a tank reserve and only allocates water available at dispatch.

The impact comparison models equivalent delivery volumes, diesel combustion and grid electricity. The net carbon estimate can be negative. Physical dispatch, manufacturer-specific performance and independently verified environmental credits require field integration. The pilot has no affiliation with a hardware manufacturer. Hardware setpoints and volumes are simulated until an operator enters a real meter reading.

[Model assumptions and sources](docs/model.md) · [Weather request and retrieval metadata](docs/provenance.json) · [Offline map and licences](dist/map/ATTRIBUTION.md)

## Field validation

We will first record tank levels, generator output, power use and actual tanker lead times with a Liwa farm. We will use those readings to calibrate the forecast and compare the recommended schedule with the farm’s usual practice. We will then test generator placement at a second site and trial the cooling store with a hardware partner. We will report forecast error, usable litres, grid kWh per litre and tanker water displaced against delivery records.

## Host the server

For automatic WhatsApp messaging, the server must be reachable over public HTTPS. GitHub stores the project and the static preview runs in the browser. Use a Node web service for the full app.

1. Connect the **Ghayth** repository to a host that supports Node.js 24, a persistent writable disk and an always-on process. Use the repository root, the directory with `package.json`. No build step is required. Set the start command to `npm start`.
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

For a private environment file, run `node --env-file=../private-ghayth.env server/local.mjs` from this repository with that file outside it. The standard start command reads the process environment. The two-app launcher is for local use and uses the administrator forms for integrations.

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

1. In a signed-in account select **your name → Link WhatsApp**. Send the generated `LINK` message, including the code, from your own WhatsApp to the configured business number. During testing, use a verified test recipient.
2. Enter the six-digit reply back in the account within ten minutes. Choose **Allow WhatsApp notifications**. Send `STOP` or turn off notifications in your account to pause alerts.
3. For opted-in alerts outside the 24-hour customer service window, configure an approved template and matching language above. Check the receiving phone. A queue entry marked `accepted` means Meta accepted the request. Delivery still requires a device check.

> **First phone test** — Save a farm profile and send “Can I collect 10 litres at Liwa by 8 am for AED 2?” from the linked phone. Check the reply against the current forecast. Basic text questions support local keywords. OpenAI enables richer interpretation and voice input. Try «متى أطلب صهريجًا في ليوا؟» as a voice note for an Arabic spoken reply when speech is available.

## Weather and data

The browser and server use [Open-Meteo](https://open-meteo.com/en/docs) at `https://api.open-meteo.com/v1/forecast`. The pilot requires no weather key. Allow outbound HTTPS for fresh forecasts. The server exposes `GET /api/forecast`. Check the source and time shown in the dashboard before using any estimate. The bundled fallback uses a dated snapshot, so the current phone briefing can differ from the browser example.

## Connect a sensor

1. Sign in, choose the farm site, save its profile and open **Farm assistant → Devices & alerts**. Register the gateway and copy its write-only device token immediately into private storage.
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

The browser calls the Node server on the same origin. Account and administrator actions require the appropriate signed-in session. Keep provider tokens on the server.

| Routes | Purpose |
| --- | --- |
| `/api/status` | Public health check |
| `/api/account` · `/api/state` | Account sessions and saved work |
| `/api/settings` · `/api/link` | Administrator integrations and personal WhatsApp linking |
| `/api/whatsapp` | Meta verification and signed incoming events |
| `/api/forecast` · `/api/advisor` | Site weather and interpretation of text or recorded questions |
| `/api/bill` · `/api/brief` | Electricity bill extraction and account briefing |
| `/api/devices` · `/api/telemetry` | Device management and token-authorized sensor uploads |

The local map assets are bundled. Daily limits default to 25 web AI requests per user (`USER_AI_LIMIT`), 200 overall (`TOTAL_AI_LIMIT`), 40 WhatsApp turns per number (`WA_DAILY_LIMIT`) and 250 overall (`WA_TOTAL_LIMIT`). Set usage limits and provider budgets before opening registration.

## Verify the installation

In the project root, run both commands.

~~~sh
npm run check:media
npm test
~~~

Media verification checks the shipped files against `server/assets.json`. The automated tests use temporary storage and simulated provider responses. Confirm live OpenAI usage with the in-app tests and WhatsApp delivery on a phone.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Only guest mode appears | Run `npm start`, then open the server address. Opening an HTML file or a static preview provides the demo. |
| No **Manage integrations** | Use the administrator account on this installation. Only the first administrator can claim setup. |
| AI test fails | Check the API project, billing, spending limits and model access. Save any corrected fields and retry. Test speech and images separately. |
| Microphone is blocked | Open localhost or HTTPS, grant microphone permission, then try the recording again. |
| Webhook verification fails | Check the exact public origin, callback path, HTTPS certificate and matching verification token. |
| Number check passes but no reply arrives | Check the test recipient, app secret, token expiry, subscription to `messages` and the selected number’s WhatsApp Business Account. |
| Alerts stay queued | Check consent, approved template and language, the customer service window and the in-app message queue. |
| Settings vanish after redeployment | Reattach the same persistent data directory and restore the matching encryption key. |
| Video appears stale or missing | Use the direct MP4 link, confirm `dist/media/walkthrough.mp4` exists and run `npm run check:media`. |

[More setup and maintenance details](docs/setup.md) · [Back to the film](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/guide.html)
