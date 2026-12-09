# Ghayth · غيث

[![Watch the one-minute Ghayth walkthrough](dist/media/demo-poster.jpg)](dist/media/demo.mp4?raw=true)

**[Full farm walkthrough · 1:41](dist/media/walkthrough.mp4?raw=true)** · **[60-second competition cut](dist/media/demo.mp4?raw=true)** · Team Wasl · Tatweer Environment

The full film follows a Liwa farmer from the weather forecast through harvest scheduling, irrigation and the meter ledger. It demonstrates how delivery time changes a tanker deadline, how a full tank changes generator placement, and how overnight cooling losses affect grid demand. [Full English captions](dist/media/walkthrough.vtt) · [Competition captions](dist/media/demo.vtt)

Ghayth helps an Al Dhafra water operator decide which atmospheric water generator to run, when to run it, and how much collected water can go to a palm or Ghaf plot. The prototype compares three illustrative pilot sites using actual hourly Open-Meteo forecasts. The simulated equipment profile is adjustable. Field readings and forecast estimates have separate ledgers.

## Run it

From the extracted repository run:

```sh
python3 -m http.server 4173 --directory dist
```

Open [the local dashboard](http://localhost:4173). For an offline presentation, open `dist/index.html` directly. The map, forecast snapshot and video are included. HTTP mode also requests a fresh forecast. A dated, authentic 8 December 2026 forecast is the fallback when the service is unavailable.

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

## Your plan

We will build Ghayth to help Al Dhafra growers decide when to harvest water from the air, when to irrigate and when to call a backup tanker. Our prototype combines hourly weather at three sites with tank levels, crop demand and electricity use. A farmer can simulate a dry night and see the latest safe ordering time under those assumptions. An operator can place one spare generator on a map, compare the additional litres each site can use and see the recommendation change when a tank fills. A solar cooling experiment shows how overnight heat loss changes the grid electricity the generator could save.

We will first record tank levels, generator output, power use and actual tanker lead times with a Liwa farm. We will use those readings to calibrate the forecast and compare the recommended schedule with the farm’s usual practice. We will then test generator placement at a second site and trial the cooling store with a hardware partner. We will report forecast error, usable litres, grid kWh per litre and tanker water displaced against delivery records.

## Verify

```sh
node --test tests/*.cjs
```

The tests cover physical production limits, storage, Dubai-local scheduling, source data quality, irrigation timing, water balance, and carbon calculations. The hero image is an original generated illustration of the landscape.
