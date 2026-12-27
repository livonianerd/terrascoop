# TerraScoop
An interactive Three.js study of a tractor-mounted half-moon and contour swale excavation.

## Run or deploy
Open index.html in a WebGL 2 browser. It includes all assets and the Three.js license. No server or network connection is needed. For GitHub Pages, put index.html at the root of the published branch. The other files are for development.

## Edit
Use Node.js 22 or newer. Run `npm ci` and then `npm run build`. Edit template.html for controls and main.js for geometry and motion. The build embeds the bundle in index.html. Do not edit generated HTML if you intend to rebuild.

## Inspect
In Half-moon mode, select Plan and scrub from 4 to 14 seconds. The arm travels from −90° to +90°. Choose Side and scrub from 14 to 16 seconds to see the blade lift. Blade view follows the wrist. Changing manual height or slew pauses the timeline. Run cycle starts from the centered position after manual adjustments. Reset leaves the chosen geometry intact.

## Model
Meters, Y up, tractor facing +X. The idealized boom pivots 0.98 m above grade and the blade assembly hangs 0.98 m below its wrist. For projected radius R and signed edge elevation H, extension from pivot to wrist is hypot(R,H). The boom rotates around local Z by −atan2(H,R). A compensating wrist keeps the blade upright. Pin spacing is the Euclidean distance between the fixed and rotating lift anchors. Cut distance is R times swept radians. At 2.2 m radius the full pass covers 6.91 m.

The 20 s sequence is illustrative. No valve response, soil resistance, pressure, structural capacity, mechanical stops or collision checks are modeled. An 8 m square terrain mesh with 4 cm spacing is reshaped from the current sweep. Each interior vertex contributes 0.0016 square meters. A tapered cut transfers its volume to a triangular ridge assuming constant density. The earthwork geometry is prescribed. The Storm tab adds a separate routing model. Before fabrication, determine loads, clearances, hitch stability and hydraulic requirements independently.

## Earthworks
[Open the demo](https://livonianerd.github.io/terrascoop/). Choose **Finish cut**, then **Hide tractor**. Rotate to a low angle to inspect the berm. Adjust the depth or blade angle and compare the excavated and deposited volumes. The profile samples a 2 m section at the midpoint of the completed pass. The default completed pass should report 0.551 cubic meters on each side of the volume balance. Reset returns both to zero. Slider changes recalculate the entire pass. Replaying does not accumulate soil.

Keep main.js beside build.cjs and template.html. After editing, run `npm run build` and commit the regenerated index.html with the source.

## Phase 4 · Storm comparison

[Run a storm](https://livonianerd.github.io/terrascoop/#storm). Start the storm or skip to the end, then compare the three water balances. Scrub the timeline or change the rain rate, duration, infiltration capacity or slope to recompute all three plots at the selected time. Select Excavator to alter the geometry. Storm uses a completed pass even if the machine is paused. It restores your machine pose and pauses the cycle.

Each 8 × 8 m plot receives the same storm followed by 15 minutes of drainage. The soil mesh is resampled at 64 × 64 cell centers. Positive X is uphill. The water solver in hydrology.mjs adds rain and removes up to the specified constant infiltration capacity every two seconds. Each adjacent pair transfers 45% of its surface elevation difference, capped by available water. The sweep order alternates. The low edge drains freely even at zero slope. Other edges are closed. The water balance in liters is rainfall = infiltration + remaining surface water + cumulative runoff. The display doubles vertical dimensions. Visual rain streaks are illustrative.

This is an uncalibrated comparison of surface storage and routing. The time step, grid, outlet and transfer rule affect runoff. There is no upstream catchment, evapotranspiration, saturation feedback or erosion. Water left on the surface may still drain or infiltrate later. Do not use these results as field performance estimates.

Run `node test-water.mjs` to verify conservation and nonnegative water depth across six scenarios. Keep storm.js and hydrology.mjs beside main.js when rebuilding.

## Phase 5 · Contour swale

[Run a continuous pass](https://livonianerd.github.io/terrascoop/#swale). The tractor faces +Z, lowers a blade 1.7 m behind the hitch, drives along a contour from seconds 2 to 18 with stabilizers retracted, and lifts. The excavation view uses flat reference ground. In Storm, the grade runs along X, so the swale stays level. The swale centerline and half-moon apex are both at X = −R. R is labeled downhill offset in Swale mode.

The swale ranges from 4 to 7.8 m across an 8 m plot. Runoff can travel around either tapered end. The default 7 m swale and 2.2 m radius half-moon move about 0.558 and 0.551 m³ respectively. Length, footprint and berm height differ even with equal depth and blade angle. The three plots are independent and receive identical rainfall. Change swale length and rerun to see how lateral bypass changes runoff. Compare stored and infiltrated water separately. This model does not predict a universally better treatment.

## Phase 6 · Engineering comparison

[Compare attachment loads and costs](https://livonianerd.github.io/terrascoop/#engineering). Set geometry on Excavator. Engineering reads that geometry for both passes. Change specific draft to test harder soil, or compare the default 60 L/min pump with 110 L/min. The maximum flow often comes from positioning, not cutting. Changing the assumptions updates the estimate, not the animation. Reset inputs leaves the chosen geometry intact.

Run `node test-engineering.mjs` for the independent load, geometry, power limit and cost checks. The solver is in engineering.mjs and the panel is in mechanical.js. The defaults are hypothetical. The 72% cross-section factor integrates the flat bottom plus two smooth shoulders used by the terrain model. The tare load is represented by an equivalent mass at the tip. The lift cylinder acts on its rod side. The calculation checks the moment arm at cutting depth, not the entire motion envelope. Loads are reported at the pivot, not as material stresses. Flow is phase-average. A reduced flow rate extends the assumed pass time. The estimated power is for the modeled tasks only.

The illustrative budget uses a common 8 × 8 m grid per pass, 12 seconds of repositioning, 75% additional field efficiency, 7 L/h measured-equivalent consumption, USD 1.15/L and USD 40/h excluding fuel. Replace these assumptions with local measurements. No break-even, acquisition cost, lifetime or field performance claim is implied. Validate soil loads, simultaneous pressure and flow at the operating speed, hydraulic losses, traction, implement stability and component strength independently before selecting equipment.

## Phase 7 · Autonomous field simulation

[Open the field planner](https://livonianerd.github.io/terrascoop/#field). Run the route, scrub the timeline or choose Finish. Run field storm advances to the finished layout and calculates two complete field water balances. The blue overlay is remaining surface water. The CSV lists pivot positions in meters east and south of the top-left corner. It has no georeference and is for simulation only.

The generated height in meters is grade × (100 − south + lateral offset). The seed shifts two sinusoidal components. Solving for constant height yields exact contours. Sites alternate by half a horizontal pitch and the route reverses on successive rows. The planner excludes sites within 10 m of a boundary or where bounding disks of the earthworks overlap. It uses geometric placement rather than runoff optimization. Phase 8 adds curvature and obstacle checks to each connection.

The half-moon geometry comes from Excavator. Spacing and operating inputs come from Engineering. Field treats reposition time as setup at each site, adding explicit travel distance divided by speed. No depot travel is included. The Storm tab supplies rain, duration, infiltration and slope. Each 40 cm cell is sampled at nine points to estimate the excavation. The berm volume is normalized per cut. The flow solver uses the same illustrative two-second rule as the small plots at a different spatial resolution. These results are grid dependent and cannot be extrapolated to real farm performance.

Run `node test-mission.mjs` to check site clearance, equal elevation, traversal order, timing and soil and water conservation. Source files field.js and mission.mjs are required for rebuilding.

## Phase 8 · 3D field operations

[Open Field](https://livonianerd.github.io/terrascoop/#field). Use Chase at 1× or 5× to inspect the moving lift, sweep and steering. Switch to Drone for an orbitable field overview, or Map for obstacle buffers. The white line follows the rear axle. Run field storm finishes the layout, animates rain and routes water across the hectare. Blue shading indicates surface water, and short streaks illustrate the local direction of sampled cell transfers. Streak length does not represent velocity.

The planner uses the tractor's 2.32 m wheelbase, a rear axle 1.46 m ahead of the attachment and a configurable minimum rear-axle turn radius. Each connection tests four circular arc–tangent–arc combinations in forward and reverse, selecting the shortest clear candidate. Sites without a candidate are skipped. The turn radius is enforced in plan view. Gear changes are allowed at stops only. The time and cost estimate uses rear-axle arc lengths, plus site setup and excavation time.

The planner reserves a 10 m site margin and samples clearance at intervals of at most 24 cm against a 4.7 m disk around the axle. Tree and rock positions are fixed for each seed. They do not affect hydrology. This is a simulation with no dynamic obstacles, steering-rate control, grade stability calculation, collision checks against earlier berms or full vehicle dynamics. The planner does not guarantee maximum coverage or a globally shortest path. CSV exports describe excavation centers only.

Run node test-mission.mjs for routing, clearance, timing and conservation checks, plus node test-water.mjs and node test-engineering.mjs for the other tabs.

## Phase 9 · Agriculture

[Compare one-hectare harvests](https://livonianerd.github.io/terrascoop/#agriculture). Select sorghum or maize. Run season starts with sowing from the opening preview. Plant and Harvest jump to those operations. Scrub the timeline to inspect blue rainfall bars, the green available-water line and the seasonal crop display. Select a comparison row to inspect its planting pattern. The CSV includes all five completed budgets. Seasonal estimates are scenario outputs, not measured field yields or current market prices.

### Model boundaries

Field supplies the terrain, obstacles and reachable half-moon centers. Excavator supplies half-moon radius and blade width. Engineering supplies the half-moon earthworks cost. The seasonal bucket is independent of the event-scale Storm tab. The examples use synthetic daily rain normalized to the requested total. A single representative root zone per treatment receives direct rain less runoff plus a fraction of runoff from an adjacent donor area. Drainage removes water above capacity. Evaporation varies by growth stage. Transpiration falls with soil water below 45% of capacity. No roots are modeled outside the planted footprint.

Potential yield is multiplied by nutrient sufficiency and the seasonal response 1 − Ky × (1 − actual ET / demand), clamped to [0,1]. The FAO [seasonal response factors](https://www.fao.org/4/X0490E/x0490e0e.htm) are 0.90 for sorghum and 1.25 for maize. Illustrative planting density, potential yields, season lengths, water demand, prices, nutrient assumptions, timing and hardware costs require local calibration. Severe drought, flood damage and real soil chemistry are not represented adequately for farm decisions.

The basic contour option uses paired rows in a one-meter strip, inspired by [South African mechanized rainwater harvesting](https://scholar.ufs.ac.za/server/api/core/bitstreams/67138a42-28da-4bc6-84d6-b2caa8373c0c/content). Machine icons are schematic. Each placement represents 0.125 square meters. Interior-only half-moon planting is a conservative design choice for testing, not a rule. Precision contour uses identical agronomy to tractor contour, with independent collection loss and operating cost. Earthworks are divided over the selected number of seasons. Margin excludes costs not entered.

Run node test-agriculture.mjs to check daily water balance, the five plans, budgets, harvest losses, rain sequences and zero-resource cases. Keep agriculture.mjs and harvest.js in the build directory.

## Phase 10 · Fifteen-year restoration budgets

[Compare 15 seasons](https://livonianerd.github.io/terrascoop/#outlook). The selected crop and field geometry carry over from Agriculture. Its earthwork lifetime initializes two separate service-life inputs. A selected sequence shows annual cash flows and a comparison against dryland rows. The sensitivity table changes only the selected earthwork life. The Monte Carlo table summarizes 100 identical-across-method synthetic weather paths. No external price or weather feeds are used.

The model runs one planting per year. Construction occurs at the start of year 1 and then every L years. Repairs occur between builds when degradation is present and repair effectiveness is positive. Each repair costs the chosen fraction of construction cost. Silt and damage indices accumulate separately with rainfall exposure and reduce effective capture. They are normalized indices, not measured sediment volumes. Repair reduces both indices. Scheduled rebuilding resets them but leaves soil history intact. A service interval is an assumed policy rather than a predicted failure date.

Soil water, nutrient sufficiency and available water capacity persist. Storage gain is zero unless selected. Fertility changes by a net loss per tonne grown per planted hectare, plus a residual benefit for annual compost. The immediate compost effect is accounted for independently. The separate seasonal allocation in Agriculture is excluded from the cash ledger to avoid double counting. Construction and maintenance are discounted at the start of each year and harvest cash flows at the end. ROI is total undiscounted margin divided by total modeled spending. No terminal resale value, land appreciation, change of crop, inflation or price risk is included.

Annual rain is lognormal with a selectable coefficient of variation and a fixed rain-day count. The selected Agriculture weather seed controls reproducibility. Results are hypothetical and depend on soil, pricing, staffing, equipment, planting footprint and the simplified yield model. P10 and P90 are empirical percentiles of synthetic outcomes, not confidence bounds. The two exports contain the selected annual ledger and the trial totals. Water depths are mm, money is USD, nutrients are percentages, grain is kg, tonnes is cumulative t, and damage and condition are fractions.

Run node test-lifetime.mjs to check the rainfall generator, soil water continuity, rebuild schedules, maintenance, return metrics and percentile ordering. Keep lifetime.mjs and outlook.js in the source directory.

## Phase 11 · Mechanized hybrid farming

[Open Hybrid](https://livonianerd.github.io/terrascoop/#hybrid) to compare straight 6, 12, 18 and 24 m bands and a matched rows-only field over 15 seasons. Select a row to inspect the layout. Run season animates the planter and combine. Adjust the two minimums to maximize hybrid margin subject to planted area and average delivered runoff.

The one-hectare screen reserves end headlands and a 2 m margin at the top and bottom. Full-width header modules intersecting buffered obstacles are skipped. Fixed wheel strips are deducted once using the union of planter and combine tracks. The rotated outer half disk must fit inside its water strip with clearance. Candidate centers follow the field pitch, staggered on alternating bands. Direction follows the local contour tangent. Obstacles and neighboring sites use conservative circular exclusions. Animation omits transfers between passes. Validate field grades, runoff paths, headland turns, construction logistics and overflow separately.

Both crop zones share weather and the 15-year budget model. Only runoff removed from connected planted rows above each opening can contribute to basin run-on. Projected opening widths are disjoint within a band. Basin crop area uses the inner semicircle. The two root zones evolve independently and delivered water can drain. Straight passes are charged by distance, basin planting and harvesting by site. The build estimate uses Field cost per completed site. Prices and costs are examples. Run node test-hybrid.mjs for geometry, accounting and rainfall checks.

## Phases 12–16 · From ridges to food supply

[Open Impact](https://livonianerd.github.io/terrascoop/#impact). A separate sorghum scenario compares dryland with mechanized ridges for 15 years. It shares the Agriculture season solver and the 15-year weather generator. The original tabs retain their own settings and layouts. The default farm is 100 ha and the default ridge spacing is 12 m. Costs are illustrative real USD, not regional quotes.

- **12 · Ridges** compares compatible spacings of 6, 12, 18 and 24 m by NPV. Select a width for the remaining views. Runoff recovery at 12 m is multiplied by 12 / spacing, capped at 100%, then adjusted for silt and wear. The same planted area sheds and receives water, so no external water is credited. The tool sketch illustrates the path only.
- **13 · Soil** tracks seasonal carbon stock, soil loss, water capacity and nutrient sufficiency. Residue return is net soil C added per tonne grown. Erosion in t/ha equals the base rate times seasonal rain / 350 times (1 + slope percent / 4) times the uncaptured fraction. Carbon effects on available water and avoided depletion default to zero. Enter the associated care costs explicitly. This simplified balance requires local calibration.
- **14 · Scale** fits whole bands on square fields from 10 to 1,000 hectares. The ridge footprint reduces planted area. Total pass distance and end turns drive operating costs. The budget assumes nominal coverage and excludes repositioning, slope effects on machine performance, and transport. Verify implement clearance and actual paths separately.
- **15 · Food supply** applies the paired change in tonnes per gross hectare to selected shares of Mali’s sorghum area. National grain is compared with domestic use, including feed, before trade and stock changes. A delivery fraction discounts both gains and losses. The supply gap is a scenario metric, never a famine classification. Simulated sequences use the gap of the mean, not a probability of famine.
- **16 · Mali data** displays local elevation, ERA5 daily rainfall summed over 120 days and national FAO and USDA series for 2009–2023. Map selections affect the erosion slope term. Rainfall is a fixed grid-cell reanalysis, not a field measurement. The drought setting reduces daily amounts on every Nth season. A separate 100-sequence synthetic setting uses the adjustable seasonal mean and is independent of ERA5.

Export CSV includes settings, annual results and benchmarks. Farm grain is t per gross ha, money USD per gross ha, carbon t C per planted ha, soil loss t per planted ha, water mm, nutrient sufficiency percent, national quantities tonnes, area ha and investment USD. A synthetic export gives mean annual values. NPV discounts works at season start and operations and sales at harvest. The first year is slot 1.

### Data and reproducibility

The build uses a bundled snapshot and makes no data requests. Run `python data16.py` with NumPy installed to refresh mali.mjs from upstream data. Sources may revise history. Review changes before publishing. Run `node test-impact.mjs` and `npm run build` from the repository root.

- [Open-Meteo ERA5](https://open-meteo.com/en/docs/historical-weather-api), daily June 1 through September 28 UTC, grid center 12.5 N 5.5 W. Contains modified Copernicus Climate Change Service information. Neither the European Commission nor ECMWF is responsible for this use.
- [Mapzen Skadi terrain via AWS](https://github.com/tilezen/joerd/blob/master/docs/attribution.md), NASA SRTM, N12W006, cropped around 12.38 N 5.47 W, averaged to 2 arc seconds. Slope averages a 5 by 5 neighborhood of centered gradients over approximately 245 m. Unsuitable for staking earthworks.
- [FAO via Our World in Data](https://ourworldindata.org/grapher/sorghum-yield), converted from t/ha to kg/ha. Yield and rainfall are adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [USDA FAS PSD grains](https://apps.fas.usda.gov/psdonline/downloads/psd_grains_pulses_csv.zip), Mali sorghum by market year. Reported thousands converted to hectares and metric tonnes. Market years are aligned to weather by year label. National FAO yield is an independent reference, not a fitted response.
