# Irrigation salinity experiment

**Can the same tank be enough on one morning and fall short the next?**

Salinity varies across the Liwa aquifer. Electrical conductivity (EC) provides one indication of dissolved salts. The experiment checks the amount of lower salinity water needed to reach a chosen EC for a small additional irrigation batch.

## Reproduce the demonstration

Open `dist/blend/index.html` in a browser. Select **Reset example**. The example uses an illustrative tank level of 25 L at 00:30 UAE time. It reserves 15 L, allows 7.5 L for regular use through 08:00 and keeps a further 0.5 L in the tank. That leaves 2 L for a separate 6 L batch at 07:00. The farm has 4 L of well water already stored. No further groundwater extraction is assumed.

| Input or output | Initial example | Salt spike | Liwa South |
| --- | ---: | ---: | ---: |
| Tank EC at 25°C | 0.5 dS/m | 0.5 dS/m | 0.5 dS/m |
| Well EC | 5 dS/m | 8 dS/m | 22 dS/m |
| EC for the original 2 L and 4 L mix | 3.5 dS/m | 5.5 dS/m | 14.83 dS/m |
| Trial EC limit | 3.5 dS/m | 3.5 dS/m | 3.5 dS/m |
| Lower salinity water needed | 2 L | 3.6 L | 5.17 L |
| Well water in the proposed batch | 4 L | 2.4 L | 0.83 L |
| Extra lower salinity water needed | 0 L | 1.6 L | 3.17 L |
| Possible batch from current sources | 6 L | 3.33 L | 2.32 L |

Select **Salt spike to 8.0**. The new proposed batch needs 1.6 L of additional water at the same EC as the tank. The current sources can make a smaller batch of up to 3.33 L under the model. These are two distinct choices. To keep the full batch with a six hour delivery and a 30 minute buffer, check the backup supply by 00:30. The example is a bench scale illustration. It does not suggest dispatching a commercial tanker for a few litres.

Select **Add 0.2 margin** to lower the planning target from 3.5 to 3.3 dS/m. The margin is a sensitivity test. It is independent of meter accuracy.

## The Liwa South reading

[Environment Agency Abu Dhabi, Soil Salinity Management Plan, Table 16](https://ead.gov.ae/-/media/Project/EAD/EAD/Documents/Resources/Soil-Salinity-Management-Plan.pdf#page=52) lists an irrigation water conductivity (ECw) of **22,000 µS/cm** at a study site in Liwa South. Dividing by 1,000 gives **22 dS/m**. This is a historical water reading for one site. The study supplies neither the tank level nor the prices, and other wells may differ.

Select **Liwa South · 22**. The fraction of lower salinity water needed is (22 − 3.5) ÷ (22 − 0.5). For 6 L that is approximately 5.163 L, rounded up to **5.17 L**. The tank contributes 2 L after protecting normal use. The remaining **3.17 L** would have to come from a source with the same assumed conductivity as the tank. The estimated blend EC is 3.47 dS/m.

## When is it worth blending?

Compare the cost of preparing the same batch with and without well water. Both options draw on the same tank after protecting the reserve. Both include any shortfall for essential use. Stored water and the earlier generator run are already paid for. The trial assumes equal delivery times and no further harvest.

| Source | With well water | Without well water |
| --- | ---: | ---: |
| Available tank water | 2 L | 2 L |
| Well water | 0.83 L | 0 L |
| Purchased water | 3.17 L | 4 L |
| Total for irrigation | 6 L | 6 L |

At AED 1 per additional litre and no delivery fee, the most the grower could pay for mixing before the two options cost the same is **AED 0.83**. At AED 1 per batch, mixing costs AED 4.17, compared with AED 4.00 without well water. Select **Try AED 0.50 mixing** to bring the cost down to AED 3.67. Under **Edit example prices**, set the mixing fee to AED 0.83 to test the point where the options tie.

The model rounds the purchased volume charge to the nearest fils, adds a single delivery fee for any purchase and then adds the mixing fee only when well water is used. Enter prices that match the scale of the trial. The comparison excludes capital, maintenance, minimum orders and other costs unless reflected in those inputs. A lower cost does not guarantee delivery. If time is short, the screen distinguishes losing part of the buffer from missing the deadline.

[Open the trial](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/blend/index.html?case=liwa) · [Watch the mixing trial on YouTube · 2:28](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=148s) · [Download the short clip](../dist/media/liwa-south.mp4?raw=true) · [View calculation tests](../tests/blend.test.cjs)

## Carry over a night decision

In **Night decision**, use a checkpoint before 07:00 and select **Check salinity** beneath the tank result. The link carries the checkpoint time, tank volume, ongoing use, reserve, delivery time and buffer in a URL fragment. The fragment stays in the browser and can be seen by anyone with the link. It contains no account credentials. The new batch is additional water demand. Exclude any water already counted in the hourly draw.

The saved Liwa comparison uses the existing model and the forecast for 8 December 2026. **Use forecast tank level** replaces the 25 L example with the projected 23.78 L at 00:30, leaving 0.78 L for mixing. This is an estimate. Enter water conductivity separately. The tank level alone cannot tell the grower how salty the water is.

## Calculation

The [FAO blending method, equation 13](https://www.fao.org/4/T0234E/T0234E03.htm) estimates blended EC using the source volume fractions. If the tank EC is lower than the target and the well EC exceeds it, the minimum tank fraction is

```
(well EC − target EC) / (well EC − tank EC)
```

The calculation also enforces the well stock limit. It rounds the required lower salinity water up to the next 0.01 L, and the available quantity down to 0.01 L. If essential demand and reserve are already short, that deficit is displayed separately and added to the total backup requirement. The plan uses the earlier deadline for ordinary demand and the extra batch. No supplier is contacted.

## Check a sample

1. Use separate samples of the two sources, a calibrated EC meter and a measuring jug. Read both sources at a common temperature reference of 25°C. Check the meter units. One dS/m equals one mS/cm or 1,000 µS/cm.
2. Set the source values under **Water sources** and **Blending assumptions**. A tap on the preset buttons restores example well EC values. The trial limit is illustrative, with no crop recommendation implied.
3. Follow the displayed 600 mL ratio. At the initial settings the sample uses 200 mL of lower salinity water and 400 mL of well water. The salt spike calls for 360 mL and 240 mL, assuming replacement water has the same EC as the tank.
   For the Liwa South example, the proposed 600 mL test uses 517 mL of lower salinity water and 83 mL of well water. The walkthrough enters a **simulated** 3.60 dS/m reading so the result exceeds the 3.50 dS/m limit. It illustrates how the warning works.
4. Measure the separate sample and enter the reading. Record the difference from the prediction. **Save trial record** downloads the inputs, estimate and optional manual result. Repeat with fresh samples and retain disagreements. Changing a water input clears the sample. Changing prices retains it. Trial records identify the selected source, assumed fees, price comparison and any manual sample entry.
5. If the reading is above the planning target, hold the batch and review the inputs. A result below the limit checks only one property. Keep testing separate from actual irrigation.

The example does not measure harvested water, establish crop suitability or verify savings. EC mixing is approximate. Actual source composition, sodicity, toxic ions, drainage, leaching, soil, crop needs, water quality and costs require separate evaluation. Do not use this tool to determine drinking water safety.

[IWMI report on Liwa groundwater](https://gw-mena.iwmi.org/wp-content/uploads/sites/3/2017/04/Rep.15-Groundwater-governance-in-Liwa-oasis-report_final_cover.pdf) · [FAO water quality guidance](https://www.fao.org/4/T0234E/T0234E03.htm) · [Saved forecast and attribution](provenance.json) · [Calculation tests](../tests/blend.test.cjs)
