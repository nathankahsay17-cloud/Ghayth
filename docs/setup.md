# Setup and operation

## First run

Use Node.js 24, or Node.js 22.13 or later with built-in SQLite. Extract the project first. From the directory containing this project's package.json, run the following command on macOS, Windows or Linux.

~~~sh
node server/local.mjs
~~~

The full folder includes the film, both subtitle tracks, map backgrounds and sample media. No download or package installation is required. Run `npm run check:media` to compare the files with the release manifest.

Open **http://127.0.0.1:4173/**. Leave the terminal running. A file preview and static hosting support the guest demonstration. Accounts and the APIs run on the Node server. A site served by a separate static host has its own origin and cannot automatically use this server.

## Accounts and administrator access

1. Choose **Sign in → Create an account**. Enter your display name, username and password. Use at least 10 password characters. Usernames take 3 to 32 letters, numbers, periods, underscores or hyphens.
2. Store the recovery code in a password manager. **Forgot your password?** accepts the username, recovery code and a new password. Resetting revokes existing sessions and issues another recovery code.
3. The server owner signs in and opens their name → **Administrator setup**. Copy the private setup code for this app from the local terminal. A locally generated code changes on restart until an administrator has claimed the installation. Only one account can claim the role.
4. Open **Manage integrations**, paste your **OpenAI API key** in the password field, save and select **Test AI**. A new value replaces the existing secret. An empty entry leaves a saved value unchanged. **Disconnect** clears the selected settings and masks any values supplied through environment variables. To reconnect, save new values in the app. The tests contact providers and can incur fees. A successful AI check exercises one structured text request. Verify voice and image features separately.
5. Users can stay in guest mode. Keep shared accounts individual. End the session with **Sign out** on a shared device.

## Hosting

Use a separate origin and a single persistent Node process per app. Set the following values in the host's private environment and use the same start command. The combined desktop launcher is for local use.

| Setting | Purpose |
| --- | --- |
| HOST | Set to 0.0.0.0 behind a trusted HTTPS reverse proxy. Keep the internal port private. |
| PORT | Use the port assigned by the host. |
| PUBLIC_ORIGIN | The exact public HTTPS origin, without a path or trailing slash. Forward requests for the whole website, including /api. |
| WASL_DATA | A private writable directory on a persistent disk. Keep it outside the repository and web root. |
| WASL_ADMIN_CODE | Use a long, random setup code of at least 12 characters. Remove it after claiming administrator access. |
| WASL_MASTER_KEY | Optional separate encryption key of 64 random hexadecimal characters. Keep it stable and back it up securely. Without it the server creates a private integration.key beside the database. |
| TRUST_PROXY | Leave off unless a trusted proxy always replaces X-Real-IP and direct access is blocked. Set to 1 only in that deployment. |

Verify **/api/status** on your public origin. It must return the project name and an OK flag. Keep the same origin in the browser. A public origin enables secure cookies. Use a separate installation for local work. A tunnel address must remain stable for callbacks and QR labels.

By default local account and project databases live under **~/.team-wasl/ghayth**. Passwords are hashed with scrypt. Sessions expire after 14 days. Integration secrets and pending webhook payloads are encrypted. Account records, contacts, listing data and device readings are stored in SQLite. Restrict filesystem access, encrypt the disk and keep secrets separate from backups. Stop the service before copying the complete data folder. Restore with the same encryption key.

The default registered-user limit is 25 AI requests per day, with 200 across the service. WhatsApp allows 40 inbound turns per phone and 250 across the service per day by default. Configure USER_AI_LIMIT, TOTAL_AI_LIMIT, WA_DAILY_LIMIT and WA_TOTAL_LIMIT as needed. Confirm provider budgets before opening public registration. Add abuse monitoring and a moderation process before a broad rollout.

## Connect WhatsApp Business

1. Set up a separate Meta business test number for this app. Use a persistent public HTTPS deployment. Configure your test recipient in Meta during development.
2. Under **Manage integrations → WhatsApp Business**, enter your phone number ID, the business phone number in digits with country code, active Graph API version, access token, app secret and a private verification token of your choosing. Save. The phone number ID differs from the phone number.
3. In Meta, subscribe to the **messages** field using the displayed callback ending in **/api/whatsapp** and the matching verification token. Ensure the app is subscribed to the WhatsApp Business account. Check the number in the app and send an actual test message. A successful number check verifies the ID and token only.
4. To link a personal phone, open your account → **Link WhatsApp**. Send the generated LINK message to the business from that phone. Enter the six-digit reply in the account within ten minutes. Choose **Allow WhatsApp notifications**. Reply STOP or use the account settings to pause notifications.
5. For notifications outside the customer service window, configure an approved template name with one body text variable and the matching language code. The queue records template-required events if no template is configured. Accepted means Meta acknowledged the request. Confirm delivery on the receiving phone.
6. Use a real device to check the complete flow before a public demo. A successful simulated test does not establish deliverability or dialect accuracy.

Defaults are gpt-6-luna for structured extraction, gpt-transcribe for speech input and gpt-4o-mini-tts with coral for spoken replies. Select models supported by your OpenAI project in **Model overrides**. You may also set OPENAI_API_KEY, OPENAI_DRAFT_MODEL, OPENAI_TRANSCRIPTION_MODEL, OPENAI_SPEECH_MODEL and OPENAI_SPEECH_VOICE privately on the server. In-app values have priority. Audio, text and images sent for analysis leave the device. Use consented examples and redact personal information. Never paste provider secrets into a public repository or browser source.

## Verification

Run the following command from the repository root.

~~~sh
npm test
~~~

The test suite uses temporary databases and simulated provider responses. No live keys are needed. Check recent versions of both mobile languages on actual target devices before taking the pilot into the field.

## Field setup

Create a farm account and save a profile for the selected site. **Farm assistant → Devices & alerts** creates a unique, write-only credential for one gateway and site. Copy it immediately to the gateway's secret store. Send a JSON HTTPS POST to **/api/telemetry** with the Authorization header set to Bearer followed by a space and your device token. Use **Content-Type** set to **application/json**.

~~~json
{"tank":32.5,"watts":920,"kwh":146.2,"litres":302.1,"running":true,"humidity":72,"temperature":24.5,"soil":21}
~~~

Tank and cumulative yield use litres. Power uses watts. Energy uses kWh. Humidity and soil moisture use percentages. Temperature uses Celsius. The optional **at** field accepts an ISO timestamp with a UTC offset. Omitting it uses server receipt time. Use the same timestamp for retries. The server rejects old or invalid readings, keeps 720 samples per device and exposes the most recent 24 to the account. Select **Refresh** in the device panel after a reading. Revoking a device deletes its readings.

The simulator stays on the page. A genuine reading can be copied into the planner within 15 minutes of receipt. For alerts, link your phone, opt in and save the site's alert rules. Low readings are checked on arrival. When both monitoring and fresh sensor forecasts are enabled, the server checks projected reserve deadlines against the full-day forecast. It requires a recent tank reading and a fresh forecast. Alerts may be delayed, unavailable or suppressed. This pilot cannot start equipment or guarantee water availability.

Try a WhatsApp question such as “Can I collect 10 litres at Liwa by 8 am for AED 2?” or «متى أطلب صهريجًا في ليوا؟». Text supports local keywords. Speech requires OpenAI. The briefing uses current server weather and may differ from a saved browser forecast.
