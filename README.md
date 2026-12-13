# Relay Arena — Island League

Open index.html in a modern WebGL browser. No downloads, server, or install needed after extracting the archive. The single-file edition is fully portable.

You start on Cobalt Cay against the computer. New match lets you choose Ember Grove or Frostfall, local two-player pass-and-play, and elimination. There is no online matchmaking. Closing the page saves the last completed human action in this browser when local storage is available. Starting another match replaces that save.

## Win

Relay awards one point for each of the three gold beacons your squad occupies at the end of your turn. Score 12 points or eliminate all four rivals. Elimination has no score limit and ends when one side is wiped out.

## Controls

Pick a portrait. Tap a blue tile to move or a red-ringed enemy to attack. Turquoise marks a route through an ally for a longer vault. Water blocks ordinary movement. Use bridges, ramps, and warp pipes. Cyan crystals give two shield charges each. Each squad shares three tickets. Each hero may move, attack with one weapon, and use one technique once per turn. Hero info shows the selected hero's abilities. The question mark opens the complete field manual.

Drag to rotate, Shift or right drag to pan, and scroll to zoom. Two fingers pan and pinch. The bullseye follows a hero. Home resets the view. Grid opens accessible tiles. Use arrows and Enter. Keys 1 through 5 select actions, E ends a turn and R resets the camera.

## Source

engine.js holds the deterministic rules and pathfinding. scene.js draws the original characters, terrain and effects with native WebGL. ui.js handles user input, local saves, synthesized sound, and turns. All artwork is generated in the game. Run node tests/engine.test.cjs to check the rules and 30 seeded matches. GitHub Pages can serve the extracted files directly from the repository root.
