# Ghayth forecast and model reference

## Weather source

The three locations are representative pilot points. Liwa near Mezaira’a is 23.13° N, 53.78° E. Madinat Zayed is a separate location at 23.65° N, 53.71° E. The point at 23.30° N, 53.59° E represents a hypothetical reserve site, with no installed device or protected area identified. UAE FANR's survey independently locates Mezairaa around 23.14°, 53.79° and Madinat Zayed around 23.66°, 53.69°. [FANR report, page 26](https://fanr.gov.ae/en/Lists/Publications/Attachments/12/FANR%20REMP%20English.pdf#page=26)

The app queries the [forecast endpoint](https://api.open-meteo.com/v1/forecast) with lists of latitudes and longitudes separated by commas, `timezone=Asia/Dubai`, `forecast_days=3`, and hourly `temperature_2m,relative_humidity_2m,dew_point_2m,surface_pressure,shortwave_radiation,et0_fao_evapotranspiration,precipitation`. Optional current fields are `temperature_2m,relative_humidity_2m`. The response is an array in input order with parallel hourly arrays. Surface pressure is in hPa. Solar radiation is the average for the preceding hour in W/m². Precipitation and reference ET0 are totals for that hour in mm. Temperature, humidity, dew point and pressure are instantaneous at the labeled time. The comparison covers the next 24 hours in Dubai time. The coordinate fields returned identify model grid cells. [Open-Meteo forecast API](https://open-meteo.com/en/docs)

The [saved forecast](../tests/forecast-extended-2026-12-08.json) covers 8 to 10 December 2026. It was retrieved on 8 December at 06:17:55 UTC (10:17 UAE time). Relative humidity at the Liwa grid cell ranged from 21% to 72% over those 72 hours. The [request record](provenance.json) lists the query and site coordinates. Weather data comes from [Open-Meteo](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The free API is for noncommercial use. [Licence](https://open-meteo.com/en/license) · [Terms](https://open-meteo.com/en/terms)

## Condensation estimate

The model uses coil temperature, electrical demand, airflow, collection efficiency and the ratio of cooling output to electrical input (COP). The defaults describe a generic unit. Predictions for a particular generator need its performance curve or meter readings.

1. **Vapour pressure**

   For air temperature `T` in °C, saturation pressure is `es(T) = 6.112 exp(17.62T / (243.12+T))` hPa. Ambient vapour pressure is `e = RH/100 × es(T)`.

2. **Humidity ratio**

   At pressure `p`, the air carries `w(e) = 0.621945 e / (p−e)` kg of water vapour per kg of dry air. Cooling removes `Δw = max(0,w(e)−w(es(coil)))`. A coil at or above the ambient dew point produces no condensate. The model excludes freezing and defrost cycles.

3. **Airflow and heat**

   The mass of dry air entering the unit each hour is `m = flow × (p−e) × 100 / (287.05 × (T+273.15))` kg. The enthalpy of moist air is `h(T,w) = 1.006 T + w (2501 + 1.86 T)` kJ/kg of dry air.
4. **Collection limit**

   When Δw is positive, cooling power limits airflow to `3600 × electrical_kW × COP / [h(T,wIn)−h(coil,wCoil)]` kg of dry air per hour. The model multiplies the smaller of this limit and the inlet airflow by `Δw × collectionEfficiency`. One kilogram of condensate is approximately one litre. Rated output, operating hours and free tank space limit how much water the farm can collect.

[WMO humidity formulae](https://www.weather.gov/media/epz/mesonet/CWOP-WMO8.pdf#page=119) [ASHRAE Handbook, Psychrometrics](https://handbook.ashrae.org/Handbooks/F25/SI/F25_Ch01/F25_Ch01_si.aspx)

## Power, irrigation and transport

### Electricity

During each operating hour, available solar power covers up to `min(AWG electrical draw, PV peak kW × shortwave W/m² / 1000 × derating)`. The grid supplies the balance. The planner ranks productive hours by grid cost per litre, using the configured solar derating factor and tariff.

### Irrigation

The [FAO crop evapotranspiration method](https://www.fao.org/4/X0490E/x0490e0a.htm) gives `gross irrigation L = max(0,sum(ET0) × Kc − effective rain) × canopy/plot m² / irrigation efficiency`. One millimetre of water over one square metre equals one litre. Crop coefficient and wetted area depend on the site. The planner protects the tank reserve, allocates water available at dispatch and reports any remaining shortfall.

### Tanker comparison

The ledger divides the volume of delivered water replaced on site by the assumed tanker capacity. A fraction of a load represents an equivalent volume. Delivery records are needed to confirm a cancelled trip.

`Transport baseline in kg CO₂ = equivalents × round-trip km × (fuel L/100km)/100 × 2.697 kg CO₂/L diesel`

The diesel factor uses 10.21 kg CO₂ per US gallon from the [US EPA, Table 2](https://www.epa.gov/system/files/documents/2025-01/ghg-emission-factors-hub-2025.pdf). The calculation subtracts `AWG grid kWh × scenario grid factor` from the transport baseline. A negative result means the model estimates higher emissions from harvesting. The comparison covers operations only and does not establish a carbon credit.

## Tanker, generator placement and cooling scenarios

The tanker projection starts at 8 PM UAE on the next available forecast evening. Each hour adds planned production and subtracts the operator’s withdrawal rate. The **Simulate a dry night** option sets production to zero between 8 PM and 8 AM. The first crossing of the protected reserve is interpolated within an hour. Subtract the entered delivery lead time to get the order deadline. A case with no crossing is bounded by the displayed forecast. Delivery lead time, demand and opening volume are operator assumptions. Physical dispatch remains with the operator.

Generator placement simulates each site twice, with one unit and with an identical spare. Both share tank headroom and the existing solar supply. The map ranks the decrease in unmet irrigation demand at the scheduled dispatch. Water that cannot fit in the tank or reach a crop in time earns zero usable litres. Filling a tank is a temporary scenario input.

The cooling experiment diverts surplus daylight solar to an insulated store up to its thermal capacity. Charging uses the equipment COP and a 90% storage charging efficiency. The model applies the selected loss at dusk. Stored cooling can offset at most 85% of scheduled nighttime grid use, leaving a share for other equipment loads. Generation stays fixed to compare electricity use for the same water yield. These fractions, the cost result and hardware compatibility need measurement at a field site. [Thermal storage measurement guidance, US Department of Energy](https://www.energy.gov/sites/default/files/2024-10/mv_guide_5_0.pdf#page=97)
