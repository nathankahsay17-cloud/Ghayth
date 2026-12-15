# Ghayth · غيث

**[Open the interactive Ghayth demo](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/index.html)** · [Run it locally](#run-it)

On a phone, tablet or computer, use a current browser. If the preview host shows a notice, choose **Open the page**. This third-party preview runs the public files from GitHub. Use sample data only.

[![Watch the full Ghayth walkthrough](readme-video.jpg)](dist/media/walkthrough.mp4?raw=true)

**[▶ Watch video · Full farm walkthrough](dist/media/walkthrough.mp4?raw=true)** · Team Wasl · Tatweer Environment

The full film follows a Liwa farmer from the weather forecast through harvest scheduling, irrigation and the meter ledger. It demonstrates how delivery time changes a tanker deadline, how a full tank changes generator placement, and how overnight cooling losses affect grid demand. 

Ghayth helps an Al Dhafra water operator decide which atmospheric water generator to run, when to run it, and how much collected water can go to a palm or Ghaf plot. The prototype compares three illustrative pilot sites using actual hourly Open-Meteo forecasts. The simulated equipment profile is adjustable. Field readings and forecast estimates have separate ledgers.

## Run it

**Quick start.** On GitHub choose **Code → Download ZIP**. Extract the entire ZIP, then open `dist/index.html` in a browser. Keep the folders together. The offline map, 8 December 2026 forecast snapshot and walkthrough are included. This mode works without Python, Node.js or an API key.

**Refresh the forecast or jump between video chapters.** Use Python 3.9 or newer. Open a terminal in the extracted folder containing `serve.py` and `dist`. Run the command for your computer.

| Computer | Command |
| --- | --- |
| Windows PowerShell or Command Prompt | `py -3 serve.py` or `python serve.py` |
| macOS or Linux terminal | `python3 serve.py` |

Open [the local dashboard](http://127.0.0.1:4173/). Keep the terminal open and press **Ctrl+C** when finished. This server runs on your computer only and supports video seeking. If your browser cannot play the video, open `dist/media/walkthrough.mp4` in a media player.

The online dashboard requests hourly data from Open-Meteo. Check the forecast label and date before using the figures. **Saved forecast** means the dashboard is using saved data. Equipment output, costs and tanker deadlines are estimates.

## Try the pilot

1. Select **Liwa date farm**, **Madinat Zayed eco-camp**, or **Ghaf reserve pilot**. Inspect the hourly chart, map and date-palm/Ghaf allocation.
2. Open **Harvest planner**, change **Maximum run hours** to 5 and run the plan. Compare liters, grid kWh and AED against the previous plan. Lower tank headroom to see how production is constrained.
3. Open **Water scenarios** and select **Simulate a dry night**. With 27 L at 8 PM, a 15 L reserve and demand of 1 L/h, the reserve is reached at 8 AM UAE. Change the delivery lead from six to four hours to move the ordering deadline from 2 AM to 4 AM.
4. Under **Generator placement**, drag the spare between the three sites. Compare additional usable litres and fill the most humid site’s tank. Under **Solar cooling**, switch storage on and change overnight losses to see the grid electricity difference.
5. In **Impact ledger**, add opening and closing readings, locally used replacement volume, grid consumption and a field reference. Export the CSV. Meter entries and equipment settings are stored in the current browser.

## How the simulator works

The forecast queries temperature, relative humidity, dew point, surface pressure, solar radiation, rainfall and reference evapotranspiration at three coordinates. A psychrometric model limits condensate by airflow, coil temperature, cooling power, capture efficiency and a configurable rated output. The scheduler ranks candidate hours by grid cost per liter, then respects operating time and storage limits. The irrigation calculation holds back a tank reserve and only allocates water available at dispatch.

The impact comparison models equivalent delivery volumes, diesel combustion and grid electricity. The net carbon estimate can be negative. Physical dispatch, manufacturer-specific performance and independently verified environmental credits require field integration. The pilot has no affiliation with a hardware manufacturer. Hardware setpoints and volumes are simulated until an operator enters a real meter reading.

[Model assumptions and sources](docs/model.md) · [Weather request and retrieval metadata](docs/provenance.json) · [Offline map and licences](dist/map/ATTRIBUTION.md)

## Our plan

We will build Ghayth to help Al Dhafra growers decide when to harvest water from the air, when to irrigate and when to call a backup tanker. Our prototype combines hourly weather at three sites with tank levels, crop demand and electricity use. A farmer can simulate a dry night and see the latest safe ordering time under those assumptions. An operator can place one spare generator on a map, compare the additional litres each site can use and see the recommendation change when a tank fills. A solar cooling experiment shows how overnight heat loss changes the grid electricity the generator could save.

We will first record tank levels, generator output, power use and actual tanker lead times with a Liwa farm. We will use those readings to calibrate the forecast and compare the recommended schedule with the farm’s usual practice. We will then test generator placement at a second site and trial the cooling store with a hardware partner. We will report forecast error, usable litres, grid kWh per litre and tanker water displaced against delivery records.

## Verify

For an optional check, run this command from the repository root with Node.js 22.13 or newer.

```sh
node --test "tests/*.cjs"
```

The tests cover physical production limits, storage, Dubai-local scheduling, source data quality, irrigation timing, water balance, and carbon calculations. The hero image is an original generated illustration of the landscape.

**Optional desktop check on GitHub.** A maintainer can choose **Actions → Desktop compatibility → Run workflow** on the default branch. This runs the tests, starts the local server and checks the dashboard and video on Windows, macOS and Ubuntu. It runs only when requested. It does not contact a paid provider, deploy the site or test physical phones.
