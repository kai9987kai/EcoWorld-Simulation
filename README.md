# Virtual Eco-World 3

Plant forests, reconnect habitats and measure how a river valley responds to pollution, climate shocks and restoration. Compare two copies of the same world or rank interventions by a goal such as water quality or resilience.

**[Download the standalone simulation](https://raw.githubusercontent.com/kai9987kai/EcoWorld-Simulation/main/Main.html)** and open it in a modern browser. If the browser displays the source, use **Save as** and keep the HTML extension. The simulation runs offline with no installation, server or API key.

[Main.html](Main.html) and [index.html](index.html) contain the same self-contained app. The default map is a river valley. For the original starting landscape with the new mechanics, choose **Lab → World setup → Classic coastline**. The [original v2 simulation](v2/Main.html) and its [guide](v2/README.md) are preserved for comparison.

## First experiment

1. Pause the valley. Select **Lab** and choose **Energy transition**.
2. Select a five-year horizon and check **Stress both worlds after 6 months**. Run the comparison.
3. Try the air, water, biodiversity and resilience plots. The dashed line is the continuation of your current policies. The solid line adds filters and carbon pricing.
4. Open **Rank options by goal** to compare each eligible intervention and the unchanged control. Choose a row to inspect it.
5. Apply the starting intervention, or resume the simulation unchanged. If you edit or advance the world, run the comparison again to apply it.

For the exact tick-zero example run `node src/example.js` in this directory. It writes [src/comparison.csv](src/comparison.csv) containing 242 rows of model outputs plus the header. This example uses the balanced valley, seed 4281, year 0, both branches receiving the compound shock at tick 12, and a final tick of 120. The simulator runs as soon as the HTML opens, so a manual run may start at a later tick.

| Simulated indicator | Baseline at year 5 | Filters and carbon price | Difference in points |
|---|---:|---:|---:|
| Air quality | 75.335 | 97.762 | +22.427 |
| Water quality | 66.022 | 89.112 | +23.091 |
| Biodiversity | 64.775 | 75.736 | +10.961 |
| Resilience | 67.579 | 78.644 | +11.065 |
| Services | 65.965 | 71.638 | +5.674 |
| Tipping risk | 25.953 | 9.481 | −16.471 |
| Pollution | 30.429 | 4.729 | −25.699 |

Differences use the unrounded samples. This is a deterministic simulation experiment. The parameters are illustrative. The numbers do not estimate effects in a real ecosystem.

## Playing and exploring

- Click or drag a brush over the map. A stroke targets a tile at most once. The shortcuts 1 through 9 match the dock from left to right. Inspect a cell with I and click, or use arrow keys and Enter. Choose an indicator card to open the corresponding Insights section.
- Wheel or pinch to zoom. Use H, right-drag or Shift-drag to move the camera. Use 0 to recenter, F to hide the dock and switch to map focus, or Escape to return. Layers contains the minimap, grid, local indicators, night view and PNG export.
- Space pauses or resumes. The period key advances one tick and pauses. The 1×, 5×, 10× and 25× settings target model ticks per second. A year contains 24 ticks. Closing the tab ends the session, so export or save first.
- Use Ctrl or Cmd with Z for undo. Use Ctrl or Cmd with Y, or Shift with Z, to redo. The last 32 intervention checkpoints include time and budget. Undo rewinds the simulation and pauses at the restored tick.
- The right panel has controls, live measurements and a lab for experiments. Scroll within the current section on desktop. Phone layouts place controls below the map.
- The scenario selector changes development, succession, fish recruitment and weather pressure in the existing run. Choosing the coastal scenario can turn shoreline water into marsh. Lab → World setup starts a new run from a seed and terrain. Reset baseline starts the default balanced valley.
- Nine events can be selected explicitly or drawn at random. The stress test applies heatwave, storm and drought in sequence at the same model tick. During normal simulation, the wildfire threshold, low diversity, algae and weather can trigger additional events.

## Compatibility and behaviour changes

- The original 34 × 22 data grid, six scenarios, six original brushes, twelve resource controls, four policy switches, corridor, rewilding, planner, stress test, missions, services, guilds, risk indicators, event log and snapshot text workflow are available. The exposed control function names remain available to browser scripts.
- The new default is a mixed river valley with three factories and four clean energy sites. **Classic coastline** uses the original wave-shaped shoreline, forest and wetland placement probabilities, and starting air, water, biodiversity, resilience and population values. It uses the updated simulation. The initial tile draw is seeded.
- Counts retain the original 12 equivalent trees per forest tile and 6 per restored tile. Sprites are illustrative and can overhang the tile. The ground contact of a building marks its cell. Paths, houses, bridge, sailboat and clouds are scenery. Toggle the grid or habitats layer to see the exact tile geometry.
- Controls now enforce affordability consistently. The tree stepper uses the same 2-credit price as the brush. The drone cap is 18. Blank removals leave the world intact. The citizen science grant pays once. Direct painting can replace water or a building and erasing returns a tile to grassland. Protected habitat blocks industry on habitat and water.
- A forest tile costs 2 credits, wetland 5, clean energy 6, cleanup 4, restoration 3 and water 3. Building a factory, changing fish stock and clearing land have no upfront price. A corridor costs 18 and rewilding costs 22. Income depends on services, industry and citizen science.
- Load an original unversioned snapshot by opening **Save** and using **Open JSON** or pasting the JSON and choosing **Import**. The importer accepts v2 at its original grid size. It preserves the grid, policies, populations, tick, scenario, tool and speed, rederives scores, caps budget at 999 and starts a new history with seed 4281. The old random generator and omitted history cannot be recovered. V3 snapshots store the state once, including the log and history. New saves are intended for v3.
- The single local checkpoint depends on browser storage access and file origin. Download JSON to move a world or keep more than one checkpoint. View preferences, unsaved comparisons, undo stacks and animation phases are transient. The previous world remains undoable after a successful load or reset within the same session.
- History retains 720 samples, one per tick, and the event log retains 100 entries. CSV history uses raw pollution, so higher indicates more pollution. Comparison CSV includes both branches and their setup, with flags for the initial policies. For exact reproduction from an edited world, also save its starting JSON.

## Model notes

The model separates simulation time from rendering. Random draws depend on the seed, tick and channel. A brush or redraw cannot consume the next weather draw. Two forecasts start from clones of the same live state. They share the random draws, even when a change triggers a different event or changes which tile is eligible. The forecast stage validates every action in a bundle before it can modify the live world. The comparison keeps a single trajectory per branch. Rankings sort by the final selected indicator, minimising pollution and risk, maximising the others, and breaking exact ties by net price. They do not account for unmodelled costs, uncertainty or every possible action sequence.

The grid updates local pollution from the old neighbourhood into a separate buffer. Heat, moisture, runoff and habitat quality feed regional scores. Eight-neighbour connected components determine patch count and the size of the largest patch. The connectivity index combines 70% linked-habitat share and 30% largest-patch share. The corridor algorithm scores potential strips using those components. Regional development slows at scenario-dependent capacity. Manual construction remains available above that capacity.

The five services are equally weighted. Tipping risk combines resilience deficit, pollution, warming, recent decline, variance across up to 18 preceding samples and fire risk. Species guilds use model abundance scores. The apex indicator uses a sevenfold bar scale for readability. The food web is conceptual. The planner uses rules and affordability checks. These mechanisms are designed for exploration and have no empirical calibration or validated predictive accuracy.

## Source and verification

The editable JavaScript, CSS, template, fonts, tests and experiment files are in [src/](src/). Run the commands below from the repository root.

| Files | Role |
|---|---|
| template.html, style.css, fonts/ | Template, responsive layout and embedded DM Sans subsets under the included SIL Open Font License |
| terrain.js, engine.js | Landscapes, model, interventions, topology and snapshot validation |
| forecast.js, charts.js | Paired runs, CSV export and charts |
| flora.js, sprites.js, landscape.js, art.js | Original pixel artwork and animation |
| app.js, lab.js, map.js | Controls, comparisons, persistence, input, rendering and clock |
| build.py | Standard-library single-file assembler |
| engine.test.js, forecast.test.js, browser.test.js | Determinism, state invariants, comparisons and browser interactions |
| example.js, comparison.csv | Reproducible experiment and raw outputs |
| verification.txt, SHA256SUMS | Recorded checks and file hashes |

Rebuild and check the model with Python 3 and a recent Node.js release.

```sh
python3 build.py
node src/engine.test.js
node src/forecast.test.js
node src/forecast.test.js --mock
node src/example.js
```

The optional browser tests require Playwright and Chromium. Installing these test dependencies requires internet access. The built app itself runs offline.

```sh
npm install --no-save playwright
npx playwright install chromium
node src/browser.test.js
```

To test against an existing browser, set the CHROMIUM_PATH environment variable to its executable. Testing here used Node 24.24.0, Playwright 1.62.1 and headless Chromium 141 with offline browser contexts. Mobile tests emulate touch and screen size in Chromium. The suite does not establish compatibility with every browser or physical device. Legacy import was tested against a reconstructed v2 snapshot.

On Linux, run `sha256sum -c SHA256SUMS` before editing or rebuilding. The builder updates both root HTML files. Pass an output path to write one custom file instead.


## Classroom activity

Start a balanced world and record the seed. Switch to industrial pressure, observe the first five years and save a snapshot. Compare wetlands, energy transition and a wildlife sanctuary against that snapshot. Which option improves water quality most? Does the same option work best for resilience after a shared shock? Try a second seed to see how much the answer depends on initial conditions.

## Licence

The project uses the [MIT licence](LICENSE). The bundled DM Sans subsets use the [SIL Open Font License](src/fonts/OFL.txt).
