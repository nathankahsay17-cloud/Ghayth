# Ghayth · Finding the tanker deadline on a phone

[Open the tanker planner](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/index.html?lang=en#scenarios) · [افتح مخطط الصهريج](https://raw.githack.com/nathankahsay17-cloud/Ghayth/main/dist/index.html?lang=ar#scenarios) · [Tanker deadline · 3:12](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=192s) · [Phone layout · 3:26](https://www.youtube.com/watch?v=xrVvm5fr-qY&t=206s)

## The issues

University professors and students tried the tanker planner. Team Wasl’s Milestone 3 notes describe how easy it was to miss the latest call time while changing the delivery time on a phone.

## What changed

The earlier screen showed the call time above the tank chart. On a narrow screen, scrolling to the delivery slider could hide that answer. Ghayth now repeats the latest call time under the slider. Both times update together.

| Earlier delivery panel | Current panel, six hours | Current panel, four hours |
| :---: | :---: | :---: |
| ![Earlier controls with the delivery slider and no deadline in this panel](earlier.png) | ![Six hours of travel means requesting water by 2 am](six-hours.png) | ![Four hours of travel means requesting water by 4 am](four-hours.png) |

## Try the same decision

1. Open **Water scenarios** and choose **Simulate a dry night**. The example starts with 27 litres, uses one litre each hour and protects a reserve of 15 litres.
2. The tank reaches that reserve at **8 am**. A tanker that takes six hours must be requested by **2 am**.
3. Set delivery to four hours. The deadline moves to **4 am** without changing the reserve time.

## Browser check

These screenshots come from a replay of the two published versions at 390 × 844 pixels. The centres of the slider and the nearest deadline message were **504 pixels apart** in the earlier version and **60 pixels apart** in the current one, measured vertically in CSS pixels.

The current English and Arabic demos returned both expected call times at widths of 320, 390, 430 and 768 pixels in Chromium. The replay used the saved forecast. It checks screen layout and calculations. It does not measure how quickly someone understood the answer or whether a farm saved water.

[Earlier panel · 9966020](https://github.com/nathankahsay17-cloud/Ghayth/blob/9966020a1982e39b12e2640c6649f2996355e4eb/dist/index.html#L12-L19) · [Current panel · 40c54c5](https://github.com/nathankahsay17-cloud/Ghayth/blob/40c54c56e99423ac2dcc26ae55a1f44fb54f8e7a/dist/index.html#L12-L19) · [Deadline calculation and display](https://github.com/nathankahsay17-cloud/Ghayth/blob/40c54c56e99423ac2dcc26ae55a1f44fb54f8e7a/dist/scenarios.js#L17-L30) · [Back to Ghayth](../README.md)
