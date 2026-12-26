# TerraScoop
An interactive Three.js study of a tractor-mounted semicircular scraper.

## Run or deploy
Open index.html in a WebGL 2 browser. It includes all assets and the Three.js license. No server or network connection is needed. For GitHub Pages, put index.html at the root of the published branch. The other files are for development.

## Edit
Use Node.js 22 or newer. Run `npm ci` and then `npm run build`. Edit template.html for controls and src/main.js for geometry and motion. The build embeds the bundle in index.html. Do not edit generated HTML if you intend to rebuild.

## Inspect
Select Plan and scrub from 4 to 14 seconds. The arm travels from −90° to +90°. Choose Side and scrub from 14 to 16 seconds to see the blade lift. Blade view follows the wrist. Changing manual height or slew pauses the timeline. Run cycle starts from the centered position after manual adjustments. Reset leaves the chosen geometry intact.

## Model
Meters, Y up, tractor facing +X. The idealized boom pivots 0.98 m above grade and the blade assembly hangs 0.98 m below its wrist. For projected radius R and signed edge elevation H, extension from pivot to wrist is hypot(R,H). The boom rotates around local Z by −atan2(H,R). A compensating wrist keeps the blade upright. Pin spacing is the Euclidean distance between the fixed and rotating lift anchors. Cut distance is R times swept radians. At 2.2 m radius the full pass covers 6.91 m.

The 20 s sequence is illustrative. No valve response, soil resistance, pressure, structural capacity, mechanical stops or collision checks are modeled. The strip and ridge are visual overlays. No terrain mesh is excavated. This prototype covers half-moons only. Before fabrication, determine loads, clearances, hitch stability and hydraulic requirements independently.
