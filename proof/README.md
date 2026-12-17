# Can the farm wait for better weather?

A grower in Liwa wants to protect a 15 L reserve. Running a generator when solar power is available can cost less, but a late harvest can leave the farm short. Ghayth shows when the grower needs a backup plan.

**Try a dry night.** Open `dist/index.html` from the downloaded repository, choose **Water scenarios → Simulate a dry night** and leave the opening balance at 27 L. At 1 L per hour and zero harvest, the tank reaches 15 L at 08:00. A six-hour delivery needs a request by **02:00**. Move delivery time to four hours and the deadline changes to **04:00**. This is the latest theoretical request time. It assumes on-time delivery and includes no safety margin.

## What does it cost to miss fewer litres?

In **Water scenarios**, select **Liwa · Compare cost and water supply**. You can also open `dist/priority/index.html` from the extracted project. Change the daily target between 5 and 15 L. Switch between December, January or both, then pick a date to compare operating hours.

**Historical simulation · 1 December 2025 to 31 January 2026.** With a daily goal of 10 L, the two-forecast schedule reduced total unmet demand by 39.9 L compared with the GFS grid-cost schedule. It cost an extra AED 24.66 in modelled electricity. That is about AED 0.62 per litre of unmet demand avoided, excluding all other costs. A farm can compare that figure with its own backup option.

| Schedule | Days reaching 10 L | Total shortfall, L | Grid cost, AED |
| --- | ---: | ---: | ---: |
| Grid cost per litre, GFS | 18 / 62 | 148.99 | 86.25 |
| Grid cost per litre, IFS | 19 / 62 | 141.21 | 82.27 |
| Fixed 06:00–14:00 | 21 / 62 | 172.78 | 82.75 |
| Target using GFS alone | 26 / 62 | 133.18 | 114.69 |
| Target using both forecasts | 24 / 62 | 109.11 | 110.91 |

The single-forecast target reached 10 L on two more days. The combined plan left fewer litres uncovered overall. Neither met the target every day, so the backup decision still matters.

![Liwa's cost and water comparison for a 10 L target](priorities.png)

**Calculation.** The [new rule](../dist/priority/plan.js) averages the two hourly yield forecasts and applies the solar power cap to their mean irradiance. It chooses up to eight whole hours with the lowest predicted electricity cost that reach the daily goal. If that goal is infeasible, it chooses the greatest predicted yield. Its single-forecast comparison applies the same objective using GFS alone. Both are compared with the original cost-per-litre schedules and a fixed timer. These are separate historical experiments. Neither the current farm profile nor the live planner is changed.

For each day the simulation sums the positive difference between the target and that day’s modelled output. It does not credit surpluses across days. Weather and cost assumptions follow the monthly test below. The simulation prompted exploration of several scheduling rules. This is an exploratory comparison across two adjacent months, not an independent field trial.

Run `node proof/priority-check.mjs` with Node.js 24 from the repository root to rebuild the inputs in memory and verify the displayed data. The saved December inputs are listed below. The extra January files contain [GFS](january/gfs.json), [IFS](january/ifs.json) and the [historical reference](january/reference.json). The corresponding [GFS query](https://previous-runs-api.open-meteo.com/v1/forecast?latitude=23.13&longitude=53.78&hourly=temperature_2m_previous_day1%2Crelative_humidity_2m_previous_day1%2Cdew_point_2m_previous_day1%2Csurface_pressure_previous_day1%2Cshortwave_radiation_previous_day1%2Cet0_fao_evapotranspiration_previous_day1%2Cprecipitation_previous_day1&timezone=Asia%2FDubai&start_date=2026-01-01&end_date=2026-02-01&models=gfs_global), [IFS query](https://previous-runs-api.open-meteo.com/v1/forecast?latitude=23.13&longitude=53.78&hourly=temperature_2m_previous_day1%2Crelative_humidity_2m_previous_day1%2Cdew_point_2m_previous_day1%2Csurface_pressure_previous_day1%2Cshortwave_radiation_previous_day1%2Cet0_fao_evapotranspiration_previous_day1%2Cprecipitation_previous_day1&timezone=Asia%2FDubai&start_date=2026-01-01&end_date=2026-02-01&models=ecmwf_ifs025) and [historical query](https://archive-api.open-meteo.com/v1/archive?latitude=23.13&longitude=53.78&hourly=temperature_2m%2Crelative_humidity_2m%2Cdew_point_2m%2Csurface_pressure%2Cshortwave_radiation%2Cet0_fao_evapotranspiration%2Cprecipitation&timezone=Asia%2FDubai&start_date=2026-01-01&end_date=2026-02-01) extend to 1 February for the last solar reading. The same attribution and data licence apply.

## How much difference does scheduling make?

[Download the interactive comparison](compare.html?raw=true) and open it in a browser, or double-click `proof/compare.html` after extracting the repository. Change the forecast, the start hour or the day. No account or API key is needed.

**31-day simulation near Liwa, 1–31 December 2025.** Ghayth with GFS needed 5.6% less grid electricity than a 06:00 timer while producing 0.4% less water. That timer reached 10 L on three more days. If daily supply matters most, this difference matters more than the AED 2.38 reduction in grid cost.

| Schedule | Run hours | Water, L | Grid, kWh | Grid cost, AED | Days reaching 10 L |
| --- | ---: | ---: | ---: | ---: | ---: |
| Fixed 00:00–08:00 | 248 | 296.2 | 295.0 | 82.61 | 13 |
| Fixed 06:00–14:00 | 248 | 278.1 | 151.0 | 42.29 | 14 |
| Fixed 08:00–16:00 | 248 | 237.8 | 113.5 | 31.79 | 6 |
| Ghayth with GFS | 240 | 277.1 | 142.5 | 39.91 | 11 |
| Ghayth with ECMWF IFS | 248 | 274.1 | 135.6 | 37.96 | 13 |

[Inspect every day and all 24 timer starts](daily.csv) · [Read the calculation](check.mjs)

![The Liwa comparison shows monthly totals, daily water and operating hours for the 06:00 timer and Ghayth with GFS.](preview.png)

## What this measures

- Each UAE calendar day starts with the same tank state and an eight-hour operating limit. The [farm model](../dist/model.js) selects hours using the forecast only. A fixed timer repeats at the same local time daily. Hours crossing midnight count toward their actual calendar day.
- Each selected hour is then scored against the same historical weather series. Every scheduled hour draws 1.2 kWh, even when condensation fails. A 1.8 kW solar array offsets some electricity at the time of operation. Grid electricity costs AED 0.28/kWh. See the [equipment assumptions](../docs/model.md).
- The 10 L threshold is evaluated at day-end. The scheduler optimises grid cost per litre and can miss a daily target. Startup losses, equipment cost, maintenance, storage across days and tanker fees are excluded. This is one simulated month with no field measurements.
- The historical reference and the forecasts can share weather-model inputs. The comparison tests scheduling behaviour rather than sensor accuracy. The next field check would compare predicted litres, kWh and time to reserve with metered readings from a real unit.

## A separate decision with a deadline

On the [8 December 2026 example](../docs/provenance.json), the Farm assistant estimates **8.72 L** by 08:00 with AED 2. Waiting until 10:00 yields **10.12 L** for AED 1.95. Raising the budget to AED 2.37 yields **10.05 L** by 08:00. The example uses a different time window from the monthly comparison.

The default full-day plan on that snapshot assigns 2.637 kg CO₂ to grid electricity and 0.074 kg to a proportional delivery volume. The model estimates **2.56 kg more CO₂** with grid-powered harvesting in that case. This comparison does not establish a cancelled tanker trip or emissions credit.

## Reproduce the results

From the Ghayth repository root with Node.js 24, run the following command. The script reads the saved inputs, checks the figures in the interactive comparison and runs both deadline examples offline.

```sh
node proof/check.mjs
```

Use `node proof/check.mjs --csv` to print the daily rows. Totals use unrounded values. The model is from [Ghayth 8334d40](https://github.com/nathankahsay17-cloud/Ghayth/tree/8334d406cc578017e04b969bc228d4878551da5a).

### Weather inputs

Data from [Open-Meteo](https://open-meteo.com/), NOAA GFS and ECMWF IFS, retrieved 17 December 2026 and used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The saved API responses are unchanged. The script normalises forecast field names, calculates operating schedules and aggregates the model outputs.

All requests use 23.13° N, 53.78° E and Asia/Dubai. Each source resolves to its own grid cell. The final hour needs the next midnight for its solar reading, so the input files include 1 January 2026. Only December is scored.

| Input | Saved file | Source query |
| --- | --- | --- |
| NOAA GFS Global | [gfs.json](gfs.json) | [Forecast archive](https://previous-runs-api.open-meteo.com/v1/forecast?latitude=23.13&longitude=53.78&hourly=temperature_2m_previous_day1%2Crelative_humidity_2m_previous_day1%2Cdew_point_2m_previous_day1%2Csurface_pressure_previous_day1%2Cshortwave_radiation_previous_day1%2Cet0_fao_evapotranspiration_previous_day1%2Cprecipitation_previous_day1&timezone=Asia%2FDubai&start_date=2025-12-01&end_date=2026-01-01&models=gfs_global) |
| ECMWF IFS 0.25° | [ifs.json](ifs.json) | [Forecast archive](https://previous-runs-api.open-meteo.com/v1/forecast?latitude=23.13&longitude=53.78&hourly=temperature_2m_previous_day1%2Crelative_humidity_2m_previous_day1%2Cdew_point_2m_previous_day1%2Csurface_pressure_previous_day1%2Cshortwave_radiation_previous_day1%2Cet0_fao_evapotranspiration_previous_day1%2Cprecipitation_previous_day1&timezone=Asia%2FDubai&start_date=2025-12-01&end_date=2026-01-01&models=ecmwf_ifs025) |
| Historical reference | [liwa2025.json](liwa2025.json) | [Historical archive](https://archive-api.open-meteo.com/v1/archive?latitude=23.13&longitude=53.78&hourly=temperature_2m%2Crelative_humidity_2m%2Cdew_point_2m%2Csurface_pressure%2Cshortwave_radiation%2Cet0_fao_evapotranspiration%2Cprecipitation&timezone=Asia%2FDubai&start_date=2025-12-01&end_date=2026-01-01) |

The [previous runs API](https://open-meteo.com/en/docs/previous-runs-api) supplies a forecast made approximately 24 hours before each individual valid hour. This combines several forecast runs. The [historical archive](https://open-meteo.com/en/docs/historical-weather-api) provides modelled weather for evaluation.
