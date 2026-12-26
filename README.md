# TerraScoop
An interactive Three.js study of a tractor-mounted semicircular scraper.

## Run or deploy
Open index.html in a WebGL 2 browser. It includes all assets and the Three.js license. No server or network connection is needed. For GitHub Pages, put index.html at the root of the published branch. The other files are for development.

## Edit
Use Node.js 22 or newer. Run `npm ci` and then `npm run build`. Edit template.html for controls and main.js for geometry and motion. The build embeds the bundle in index.html. Do not edit generated HTML if you intend to rebuild.

## Inspect
Select Plan and scrub from 4 to 14 seconds. The arm travels from −90° to +90°. Choose Side and scrub from 14 to 16 seconds to see the blade lift. Blade view follows the wrist. Changing manual height or slew pauses the timeline. Run cycle starts from the centered position after manual adjustments. Reset leaves the chosen geometry intact.

## Model
Meters, Y up, tractor facing +X. The idealized boom pivots 0.98 m above grade and the blade assembly hangs 0.98 m below its wrist. For projected radius R and signed edge elevation H, extension from pivot to wrist is hypot(R,H). The boom rotates around local Z by −atan2(H,R). A compensating wrist keeps the blade upright. Pin spacing is the Euclidean distance between the fixed and rotating lift anchors. Cut distance is R times swept radians. At 2.2 m radius the full pass covers 6.91 m.

The 20 s sequence is illustrative. No valve response, soil resistance, pressure, structural capacity, mechanical stops or collision checks are modeled. An 8 m square terrain mesh with 4 cm spacing is reshaped from the current sweep. Each interior vertex contributes 0.0016 square meters. A tapered cut transfers its volume to a triangular ridge assuming constant density. This is a geometric model, without soil mechanics or hydrology. This prototype covers half-moons only. Before fabrication, determine loads, clearances, hitch stability and hydraulic requirements independently.

## Earthworks
[Open the demo](https://livonianerd.github.io/terrascoop/). Choose **Finish cut**, then **Hide tractor**. Rotate to a low angle to inspect the berm. Adjust the depth or blade angle and compare the excavated and deposited volumes. The profile samples a 2 m section at the midpoint of the completed arc. The default completed pass should report 0.551 cubic meters on each side of the volume balance. Reset returns both to zero. Slider changes recalculate the entire pass. Replaying does not accumulate soil.

Keep main.js beside build.cjs and template.html. After editing, run `npm run build` and commit the regenerated index.html with the source.

## Phase 4 · Storm comparison

[Run a storm](https://livonianerd.github.io/terrascoop/#storm). Start the storm or skip to the end, then compare the two water balances. Scrub the timeline or change the rain rate, duration, infiltration capacity or slope to recompute both plots at the selected time. Select Excavator to alter the geometry. Storm uses a completed pass even if the machine is paused. It restores your machine pose and pauses the cycle.

Each 8 × 8 m plot receives the same storm followed by 15 minutes of drainage. The soil mesh is resampled at 64 × 64 cell centers. Positive X is uphill. The water solver in hydrology.mjs adds rain and removes up to the specified constant infiltration capacity every two seconds. Each adjacent pair transfers 45% of its surface elevation difference, capped by available water. The sweep order alternates. The low edge drains freely even at zero slope. Other edges are closed. The water balance in liters is rainfall = infiltration + remaining surface water + cumulative runoff. The display doubles vertical dimensions. Visual rain streaks are illustrative.

This is an uncalibrated comparison of surface storage and routing. The time step, grid, outlet and transfer rule affect runoff. There is no upstream catchment, evapotranspiration, saturation feedback or erosion. Water left on the surface may still drain or infiltrate later. Do not use these results as field performance estimates.

Run `node test-water.mjs` to verify conservation and nonnegative water depth across six scenarios. Keep storm.js and hydrology.mjs beside main.js when rebuilding.
