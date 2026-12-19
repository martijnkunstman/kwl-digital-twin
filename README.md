# Koningin Wilhelminalaan walkthrough

[Play the live walkthrough](https://isabelleikn.github.io/kwl-digital-twin/)

Run `npm ci` and `npm start` with Node.js and Python 3 installed. Open [the walkthrough](http://127.0.0.1:8080/) in a WebGL 2 browser. Click to look around. WASD moves, Shift speeds up, arrow keys move or turn, M toggles the live floor plan and Escape releases the mouse.

## Repository structure

- `src/` — Application source organized by subsystem (`app/`, `building/`, `core/`, `fittings/`, `people/`, `props/`, `rooms/`, `ui/`), with entry point `src/main.js`.
- `assets/` — Static runtime assets (`images/`, `models/`, `styles/`).
- `tests/` — Playwright verification and screenshot scripts.
- `scripts/` — Deployment helpers (`publish.sh`).

## Layout

The floor plan and runtime textures are included under `assets/`. Original reference photos and local comparisons are excluded.

The start is on floor 2 looking toward the fire escape. Turn around for the main stair at the east end of the long hall. The exterior spiral is accessible through the vestibule beside 01. On floor 2, the lift lobby ends at a solid wall. Walk past the toilets and the GROW sign for 04, 05 and 06. Rooms 05 and 06 connect through the folding partition.

- [Main stairs](http://127.0.0.1:8080/?floor=2&x=24.67&z=-.2&a=3.36&p=-.67)
- [West exit](http://127.0.0.1:8080/?floor=1&x=-10.55&z=-6.8&a=.18)
- [Lift lobby](http://127.0.0.1:8080/?floor=1&x=9.46&z=.01&a=3.14)

Room boundaries and door centres are registered to the drawing in `src/building/FloorPlan.js`. Dimensions are inferred from the stair footprint. Furniture, the west lounge and bridge, and the opening widths are approximate. The upper floors have different room uses and doorway positions. The lift and toilet interiors and the ground floor are not modeled.

## Verification

With Chrome installed and the local server running, run `node tests/check.mjs` to check boundaries, room access, and round trips on both stairs with the walkthrough movement functions. Run `node tests/shots.mjs 0 1 2 3 4 5` for fresh browser captures at the six reference views in /tmp/v0.jpg through /tmp/v5.jpg.

Run `node tests/people.mjs` to simulate 150 seconds of second-floor pedestrian traffic and check wall clearance, separation and route progress. The three walkers share an animated model documented in [assets/models/README.md](assets/models/README.md).

## Interactive partitions

Use E at a doorway or click the door prompt with the mouse released. Pedestrians open doors on their planned paths and close them after passing. Inside [W2.05 / W2.06](http://127.0.0.1:8080/?floor=2&x=18.41&z=9.56&a=3.78&p=-.125), use F or the folding wall button. Press again to reverse the motor. Keep clear of the track. Occupants pause the mechanism until the path clears. Reloading resets the doors and wall to open.

Run `node tests/motion.mjs` to test the controls, folding wall, obstruction handling and pedestrian navigation with the rooms separated.

## GitHub Pages

After pushing changes to main, run `bash scripts/publish.sh` from a clean checkout of that commit. This reinstalls dependencies and publishes the runtime to the gh-pages branch.

## Touch controls

Drag the lower-left joystick to walk. Swipe on the scene with your other thumb to look around. Tap the map icon to toggle the plan, or use the on-screen buttons by doors and inside the double classroom. Run `node tests/touch.mjs` with the local server running for the Chrome touch test.
