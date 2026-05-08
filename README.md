# Virtual Eco-World — Regenerative Systems Lab

An advanced single-file browser simulation for exploring ecosystem resilience, biodiversity, climate stress, pollution, habitat restoration, and nature-based solutions.

Virtual Eco-World began as a simple canvas project with trees, factories, fish, air quality, and speed controls. It has now been expanded into a richer interactive systems lab with spatial habitats, live ecosystem telemetry, policy levers, AI-style intervention planning, food-web visualisation, early-warning signals, and restoration missions.

---

## Overview

**Virtual Eco-World** is an educational environmental simulation built with plain **HTML, CSS, and JavaScript**. It runs entirely in the browser with no build step and no external dependencies.

The simulation lets users experiment with how different environmental pressures and restoration strategies affect a virtual ecosystem. Users can add factories, plant trees, restore wetlands, deploy cleanup drones, transition to renewable energy, protect habitat, trigger climate events, and watch the system respond over time.

The project is designed for:

* environmental education
* interactive science demos
* classroom activities
* climate and biodiversity awareness
* creative coding experiments
* systems-thinking prototypes

---

## Features

### Original Core Features

The original project features are preserved and expanded:

* Add or remove **trees**
* Add or remove **factories**
* Add or remove **fish**
* Track **air quality**
* Switch simulation speed between multiple levels
* Watch the world update live on a canvas

---

## New Advanced Features

### Spatial Ecosystem Grid

The world is now represented as a living grid of habitat cells. Each cell can represent:

* land
* forest
* water
* wetland
* industry
* renewable energy
* restored native habitat

Each cell has its own local values for:

* health
* heat
* pollution
* moisture
* age

This makes the simulation feel more like an ecosystem rather than a static counter display.

---

### Canvas Paint Tools

Users can directly interact with the world by clicking on the canvas.

Available tools:

* **Trees** — plant forest cells
* **Wetland** — add water-filtering wetland cells
* **Factory** — add industrial pressure
* **Solar/Wind** — add renewable energy
* **Cleanup** — reduce pollution and deploy cleanup drones
* **Restore** — add native restored habitat

This turns the simulation into a hands-on restoration sandbox.

---

### AI Eco-Planner

The **AI Eco-Planner** analyses the current ecosystem state and automatically chooses a high-impact intervention.

It considers factors such as:

* air quality
* water quality
* pollution load
* biodiversity
* invasive species pressure
* temperature anomaly
* drought pressure
* ecosystem resilience

Depending on the system state, it may recommend or perform actions such as:

* adding wetlands
* deploying cleanup drones
* adding renewables
* rewilding
* creating green corridors

---

### Species Guilds and Food Web

The simulation now tracks multiple species groups:

* fish
* birds
* pollinators
* amphibians
* apex fauna

These groups respond to environmental conditions. For example:

* fish decline when water quality falls or algae blooms rise
* pollinators benefit from restored native habitats
* amphibians depend heavily on clean water and wetlands
* birds respond to forest cover and biodiversity
* apex fauna improve when the broader food web is healthier

A live food-web chart visualises the relationships between plants, pollinators, fish, birds, and apex fauna.

---

### Ecosystem Services Dashboard

The project includes a live ecosystem-services dashboard that tracks:

* **carbon storage**
* **flood protection**
* **food support**
* **cooling effect**
* **pollination support**

These combine into an overall **services index**, helping users understand how ecosystem health translates into practical benefits.

---

### Planetary-Boundary Style Pressure Meters

The simulator includes pressure meters inspired by planetary-boundary thinking.

Tracked pressures include:

* climate pressure
* biosphere pressure
* freshwater pressure
* novel entities / pollution pressure
* land-system pressure

These are not scientific measurements. They are simplified educational indicators designed to help users think about linked ecological risks.

---

### Tipping-Risk Early Warning

The simulation includes an early-warning system that estimates ecosystem tipping risk from:

* falling resilience
* pollution load
* climate stress
* recovery lag
* instability in recent trends

When risk becomes high, the world displays warning states and the adaptive advisor recommends urgent interventions.

---

### Policy Levers

Users can enable or disable policy-style interventions:

* **Factory filters** — reduces pollution from factories
* **Carbon price** — slows factory expansion and reduces emissions pressure
* **Protected habitat** — improves biodiversity recovery
* **Citizen science mode** — increases restoration budget and improves long-term monitoring support

---

### Climate and Ecological Events

The simulation can trigger random or manual events, including:

* drought
* heavy rain
* storm surge
* heatwave
* algae bloom
* invasive species pressure
* wildlife disease
* community restoration day
* restoration funding grant

A compound **Stress Test** can trigger multiple shocks in sequence.

---

### Missions System

The project includes restoration missions to give users goals:

* keep air quality above 70%
* restore water quality above 75%
* reach biodiversity of 80%
* build 5 wetlands
* reduce pollution below 25%
* raise resilience above 80%

Mission progress updates live as the simulation runs.

---

### Export and Import Snapshots

Users can export the current simulation state as JSON and import it later.

This makes it possible to:

* save experiments
* compare scenarios
* share ecosystem states
* restart from custom worlds

---

## How to Run

No installation is required.

1. Download or copy the HTML file.
2. Save it as `index.html`.
3. Open it in any modern web browser.

That is it.

```bash
open index.html
```

Or just double-click the file.

---

## Recommended File Structure

For a simple GitHub project:

```text
Virtual-Eco-World/
├── index.html
├── README.md
└── LICENSE
```

Because the project is currently a self-contained single-file app, no package manager or bundler is needed.

---

## Controls

### Basic Controls

| Control         | Effect                                |
| --------------- | ------------------------------------- |
| Trees + / −     | Increase or reduce forest cover       |
| Factories + / − | Add or remove industrial pressure     |
| Fish + / −      | Increase or reduce fish population    |
| Speed           | Cycle simulation speed                |
| Pause           | Pause or resume the simulation        |
| Event           | Trigger a random event                |
| Reset           | Reset the world to its starting state |

### Canvas Tools

| Tool       | Effect                                                 |
| ---------- | ------------------------------------------------------ |
| Trees      | Paint forest cells                                     |
| Wetland    | Paint wetlands that improve water and flood resilience |
| Factory    | Paint industrial cells that increase pollution         |
| Solar/Wind | Paint renewable-energy cells                           |
| Cleanup    | Reduce local pollution and add cleanup capacity        |
| Restore    | Add native restored habitat                            |

### Strategy Buttons

| Button         | Effect                                                         |
| -------------- | -------------------------------------------------------------- |
| Green Corridor | Connects habitats and improves biodiversity movement           |
| Rewild         | Boosts biodiversity, native richness, and ecosystem resilience |
| AI Eco-Planner | Automatically chooses a useful intervention                    |
| Stress Test    | Runs a compound climate/ecological stress sequence             |
| Export         | Saves the current world state as JSON                          |
| Import         | Restores a world state from JSON                               |

---

## Simulation Concepts

This project uses simplified, research-inspired environmental ideas. It is not a scientifically calibrated model, but it demonstrates important ecological relationships such as:

* factories increase pollution and emissions pressure
* trees improve carbon storage, air quality, cooling, and habitat
* wetlands improve water quality, soil moisture, and flood buffering
* biodiversity improves resilience
* habitat connectivity supports species recovery
* pollution and heat can reduce water quality and species abundance
* climate shocks can push ecosystems toward fragile or crisis states
* restoration is more effective when multiple interventions are combined

---

## Educational Use

Teachers, students, and hobbyists can use this project to explore questions such as:

* What happens when industry grows faster than restoration?
* Do wetlands help ecosystems recover from storms?
* How does biodiversity affect resilience?
* What happens when climate stress and pollution happen together?
* Are renewables enough without habitat restoration?
* How do connected habitats change species recovery?

Suggested classroom activity:

1. Start with the balanced scenario.
2. Run the simulation for several years.
3. Switch to industrial pressure.
4. Record how air, water, biodiversity, and resilience change.
5. Use restoration tools to recover the ecosystem.
6. Compare which interventions worked fastest.

---

## Customisation Ideas

You can extend the project by adding:

* new species
* weather seasons
* map generation presets
* custom difficulty levels
* real chart libraries
* save files using localStorage
* sound effects
* accessibility settings
* mobile-first UI mode
* educational popups
* real-world datasets
* multiplayer classroom challenges

---

## Possible Future Roadmap

* [ ] Add seasonal cycles
* [ ] Add localStorage save slots
* [ ] Add tutorial mode
* [ ] Add more detailed food-web interactions
* [ ] Add map seed generation
* [ ] Add disaster timeline replay
* [ ] Add accessibility settings
* [ ] Add downloadable reports
* [ ] Add CSV export for classroom experiments
* [ ] Add real-world scenario presets
* [ ] Add optional WebGL rendering mode

---

## Technical Notes

The project is built with:

* HTML5
* CSS3
* JavaScript
* Canvas 2D API

It does not require:

* npm
* React
* Vue
* build tools
* external libraries
* server setup

Everything runs locally in the browser.

---

## Browser Support

Recommended browsers:

* Chrome
* Edge
* Firefox
* Safari

A modern browser with Canvas 2D support is required.

---

## Disclaimer

Virtual Eco-World is an educational and creative simulation. The values shown in the dashboard are simplified indicators, not real scientific measurements or environmental predictions.

The goal is to help users understand relationships between pollution, restoration, biodiversity, resilience, and climate stress in an interactive way.

---

## License

This project can be released under the MIT License.

```text
MIT License

Copyright (c) 2026

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files, to deal in the Software
without restriction, including without limitation the rights to use, copy,
modify, merge, publish, distribute, sublicense, and/or sell copies of the
Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## Short Description

**Virtual Eco-World** is a single-file browser-based ecological resilience simulator where users can add trees, factories, fish, wetlands, renewables, cleanup drones, and restoration zones to explore how ecosystems respond to pollution, climate stress, biodiversity loss, and nature-based solutions.

---

## Suggested GitHub Topics

```text
ecosystem-simulation
climate-simulation
biodiversity
canvas-game
environmental-education
nature-based-solutions
javascript
html5-canvas
systems-thinking
interactive-simulation
```
