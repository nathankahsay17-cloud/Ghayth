# Can the farm wait for better weather?

A grower in Liwa wants to protect a 15 L reserve. Running a generator when solar power is available can cost less, but a late harvest can leave the farm short. Ghayth shows when the grower needs a backup plan.

[Tanker decision on YouTube · 3:12](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=192s) · [Daily water target · 5:10](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=310s)

Open `dist/index.html` and select **Water scenarios → Simulate a dry night**. A tank starting at 27 L at 8 pm loses 1 L every hour. With no collection overnight, it reaches the 15 L reserve at 8 am. For a tanker that takes six hours, the latest request time is **2 am**. Change the journey to four hours and the deadline moves to **4 am**. Both times assume a punctual delivery with no safety margin.

## How much does it cost to reduce the water shortfall?

In **Water scenarios**, select **Liwa · Compare cost and water supply**. You can also open `dist/priority/index.html` from the extracted project. Change the daily target between 5 and 15 L. Switch between December, January or both, then pick a date to compare operating hours.

From **1 December 2025 to 31 January 2026**, the model aimed to collect 10 L each day. Using two forecasts reduced the shortfall by **39.9 L** compared with the GFS grid cost schedule. The extra electricity cost **AED 24.66**, or about AED 0.62 for each litre of shortfall avoided. This estimate excludes equipment, maintenance and delivery costs.

| Schedule | Days reaching 10 L | Total shortfall, L | Grid cost, AED |
| --- | ---: | ---: | ---: |
| Grid cost per litre, GFS | 18 / 62 | 148.99 | 86.25 |
| Grid cost per litre, IFS | 19 / 62 | 141.21 | 82.27 |
| Fixed 06:00 to 14:00 | 21 / 62 | 172.78 | 82.75 |
| Target using GFS alone | 26 / 62 | 133.18 | 114.69 |
| Target using both forecasts | 24 / 62 | 109.11 | 110.91 |

GFS alone reached the 10 L target on 26 days. Using both forecasts reached it on 24 days but left the farm short by fewer litres in total. Both schedules still need a backup supply.

![Liwa's cost and water comparison for a 10 L target](priorities.png)

The [scheduling algorithm](../dist/priority/plan.js) averages the hourly yield estimates from GFS and IFS and caps solar output using their mean irradiance. It selects the least expensive combination of up to eight whole hours that meets the target. If no combination works, it selects the highest predicted yield. The GFS target schedule uses the same rule with one forecast.

Each simulated day starts with the same tank level. A surplus on one day cannot erase a shortfall on another. Both months use the equipment and tariff assumptions below. The comparison runs separately from the live planner and uses modelled weather. No field measurements enter the calculation.

Run `node proof/priority-check.mjs` with Node.js 24 from the repository root to rebuild the inputs in memory and verify the displayed data. The saved December inputs are listed below. The extra January files contain [GFS](january/gfs.json), [IFS](january/ifs.json) and the [historical reference](january/reference.json). The corresponding [GFS query](https://previous-runs-api.open-meteo.com/v1/forecast?latitude=23.13&longitude=53.78&hourly=temperature_2m_previous_day1%2Crelative_humidity_2m_previous_day1%2Cdew_point_2m_previous_day1%2Csurface_pressure_previous_day1%2Cshortwave_radiation_previous_day1%2Cet0_fao_evapotranspiration_previous_day1%2Cprecipitation_previous_day1&timezone=Asia%2FDubai&start_date=2026-01-01&end_date=2026-02-01&models=gfs_global), [IFS query](https://previous-runs-api.open-meteo.com/v1/forecast?latitude=23.13&longitude=53.78&hourly=temperature_2m_previous_day1%2Crelative_humidity_2m_previous_day1%2Cdew_point_2m_previous_day1%2Csurface_pressure_previous_day1%2Cshortwave_radiation_previous_day1%2Cet0_fao_evapotranspiration_previous_day1%2Cprecipitation_previous_day1&timezone=Asia%2FDubai&start_date=2026-01-01&end_date=2026-02-01&models=ecmwf_ifs025) and [historical query](https://archive-api.open-meteo.com/v1/archive?latitude=23.13&longitude=53.78&hourly=temperature_2m%2Crelative_humidity_2m%2Cdew_point_2m%2Csurface_pressure%2Cshortwave_radiation%2Cet0_fao_evapotranspiration%2Cprecipitation&timezone=Asia%2FDubai&start_date=2026-01-01&end_date=2026-02-01) extend to 1 February for the last solar reading. The same attribution and data licence apply.

## How much difference does scheduling make?

[Download the interactive comparison](compare.html?raw=true) and open it in a browser, or open `proof/compare.html` after extracting the repository. Change the forecast, the start hour or the day. No account or API key is needed.

In **December 2025**, scheduling with GFS used 5.6% less grid electricity and collected 0.4% less water than starting at 06:00 every day. The fixed timer reached 10 L on three additional days. The GFS schedule saved AED 2.38 in electricity for the month.

| Schedule | Run hours | Water, L | Grid, kWh | Grid cost, AED | Days reaching 10 L |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fixed 00:00 to 08:00 | 248 | 296.2 | 295.0 | 82.61 | 13 |
| Fixed 06:00 to 14:00 | 248 | 278.1 | 151.0 | 42.29 | 14 |
| Fixed 08:00 to 16:00 | 248 | 237.8 | 113.5 | 31.79 | 6 |
| Ghayth with GFS | 240 | 277.1 | 142.5 | 39.91 | 11 |
| Ghayth with ECMWF IFS | 248 | 274.1 | 135.6 | 37.96 | 13 |

[Inspect every day and all 24 timer starts](daily.csv) · [Read the calculation](check.mjs)

![The Liwa comparison shows monthly totals, daily water and operating hours for the 06:00 timer and Ghayth with GFS.](preview.png)

## What this measures

1. Each day starts with the same tank level and an operating limit of eight hours. The [farm model](../dist/model.js) uses only the forecast when assigning hours. Fixed timers repeat at the same local time. Hours that cross midnight count on the day they occur.
2. The same historical weather series is used to score each schedule. Every scheduled hour draws 1.2 kWh, including hours that produce no water. A 1.8 kW solar array supplies part of that energy. The [model](../docs/model.md) prices grid power at AED 0.28 per kWh.
3. The daily target is 10 L by midnight. This comparison minimises grid cost per litre. It excludes startup losses, equipment and maintenance costs, carryover storage and tanker fees.
4. The reference weather and the forecasts can share inputs. A field comparison would need metered water and energy readings and the time the tank actually reached its reserve.

## Can the farm collect 10 L by 8 am?

On the [8 December 2026 example](../docs/provenance.json), the Farm assistant estimates **8.72 L** by 08:00 with AED 2. Waiting until 10:00 yields **10.12 L** for AED 1.95. Raising the budget to AED 2.37 yields **10.05 L** by 08:00. The example uses a different time window from the monthly comparison.

The default schedule for that day assigns 2.637 kg CO₂ to grid electricity and 0.074 kg to a proportional delivery volume. The model estimates **2.56 kg more CO₂** when the generator draws power from the grid in that case. This comparison does not establish a cancelled tanker trip or emissions credit.

## Reproduce the results

From the Ghayth repository root with Node.js 24, run the following command. The script reads the saved inputs, checks the figures in the interactive comparison and runs both deadline examples offline.

```sh
node proof/check.mjs
```

Use `node proof/check.mjs --csv` to print the daily rows. Totals use unrounded values. [Model revision 8334d40](https://github.com/nathankahsay17-cloud/Ghayth/tree/8334d406cc578017e04b969bc228d4878551da5a).

### Weather inputs

Data from [Open-Meteo](https://open-meteo.com/), NOAA GFS and ECMWF IFS, retrieved 17 December 2026 and used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The saved API responses are unchanged. The script normalises forecast field names, calculates operating schedules and aggregates the model outputs.

All requests use 23.13° N, 53.78° E and Asia/Dubai. Each source resolves to its own grid cell. The final hour needs the next midnight for its solar reading, so the input files include 1 January 2026. Only December is scored.

| Input | Saved file | Source query |
| --- | --- | --- |
| NOAA GFS Global | [gfs.json](gfs.json) | [Forecast archive](https://previous-runs-api.open-meteo.com/v1/forecast?latitude=23.13&longitude=53.78&hourly=temperature_2m_previous_day1%2Crelative_humidity_2m_previous_day1%2Cdew_point_2m_previous_day1%2Csurface_pressure_previous_day1%2Cshortwave_radiation_previous_day1%2Cet0_fao_evapotranspiration_previous_day1%2Cprecipitation_previous_day1&timezone=Asia%2FDubai&start_date=2025-12-01&end_date=2026-01-01&models=gfs_global) |
| ECMWF IFS 0.25° | [ifs.json](ifs.json) | [Forecast archive](https://previous-runs-api.open-meteo.com/v1/forecast?latitude=23.13&longitude=53.78&hourly=temperature_2m_previous_day1%2Crelative_humidity_2m_previous_day1%2Cdew_point_2m_previous_day1%2Csurface_pressure_previous_day1%2Cshortwave_radiation_previous_day1%2Cet0_fao_evapotranspiration_previous_day1%2Cprecipitation_previous_day1&timezone=Asia%2FDubai&start_date=2025-12-01&end_date=2026-01-01&models=ecmwf_ifs025) |
| Historical reference | [liwa2025.json](liwa2025.json) | [Historical archive](https://archive-api.open-meteo.com/v1/archive?latitude=23.13&longitude=53.78&hourly=temperature_2m%2Crelative_humidity_2m%2Cdew_point_2m%2Csurface_pressure%2Cshortwave_radiation%2Cet0_fao_evapotranspiration%2Cprecipitation&timezone=Asia%2FDubai&start_date=2025-12-01&end_date=2026-01-01) |

The [previous runs API](https://open-meteo.com/en/docs/previous-runs-api) supplies a forecast made approximately 24 hours before each individual valid hour. This combines several forecast runs. The [historical archive](https://open-meteo.com/en/docs/historical-weather-api) provides modelled weather for evaluation.
