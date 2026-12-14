# Relay Arena — Island League

Squad tactics on floating islands. Open `index.html` in a modern WebGL browser. No install, server or downloads; GitHub Pages can serve the repository root directly.

## Modes

- **Campaign.** 8 levels across Cobalt Cay, Ember Grove and Frostfall. Each level is led by a computer commander with its own personality and squad: Rookie Rex (reckless), Captain Clank (brawler), Sharpshooter Sable (patient sniper), Hop-Scotch (flanker), Warden Wilma (turtle), Swarm Queen (endless reinforcements), General Frost (tactician) and King Grumble (boss). Objectives include Defeat all, Reach the zone, Hold the beacons, Survive and Defeat the boss. King Grumble enrages at half health and calls a Royal Guard every other round. Choose Story, Standard or Veteran difficulty. Your first battle includes short coach tips, and every match ends with an MVP and per-hero damage and knockouts. Finishing under par earns up to three stars, and clearing a level unlocks the next. Progress is saved in the browser.
- **Versus · 2 players.** Each player drafts 4 heroes on a Team 1 / Team 2 screen, with up to 2 copies of each hero. Then they pick the island, the rule (Relay or Elimination), a round limit (none, 7 or 10), ?-blocks on or off, and a turn timer (off, 45, 75 or 120 seconds). Pass and play on one screen.
- **Versus · CPU.** The same draft against Easy, Normal or Hard commanders. The CPU auto-drafts if you leave its squad empty.
- **Quick match.** The classic 4 v 4 relay or elimination setup.

## Rules

- Each squad shares **3 tickets** per turn. A move, an attack (primary or secondary) or a technique costs 1. Each hero may move, attack and use a technique once per turn.
- **Relay:** each gold beacon held at the end of your turn scores 1 point. First to 12 wins (campaign levels can set their own target).
- **?-blocks** spawn in mirrored pairs every other round. Walk over one for +1 ticket, a ×1.5 next attack, +60 HP or 2 Aegis charges.
- **Showtime** covers the last 2 rounds of a limited match. Blocks become super: +2 tickets, ×2 damage, a squad heal or squad Aegis.
- **Hot vents** (versus option, and some campaign levels) burn whoever ends their own turn on them for 20.
- **Round limit:** when time runs out, Relay is decided by score, then knockouts, then remaining health. Elimination is decided by knockouts, then remaining health.

## Reading the board

- **Hover or tap a tile** to preview the move before you commit:
  - The route is numbered step by step, with a chip at the end showing the cost against your allowance, for example "6 / 9 tiles · JUMP · DASH".
  - The ally you will bounce off shows **TEAM JUMP +3**, and the rival you will slam shows **⚡ DASH −30**.
  - A pipe draws a line to the exit it will warp you to.
- **Unreachable tiles say why:** occupied, full cover, crate, water, high ground without a ramp, or "Too far: 8 tiles away, Atlas moves 6".
- **Undo move** (button, U, or B on a controller) puts your hero back and refunds the ticket. It isn't offered after a move that dashed, opened a ?-block or triggered a trap.
- **Weapons explain themselves** on their buttons, in Hero info and while aiming. The line of fire turns green for a clear 100% shot, yellow for half cover, and red to the exact tile that blocks it. Out-of-range shots say how far away the target is.

## Controls

- **Mouse / touch:** pick a portrait. Tap a blue tile to move, or a red-ringed enemy to attack. Turquoise routes go through an ally for a longer vault. Drag to orbit, Shift or right-drag to pan, scroll or pinch to zoom.
- **Keyboard:** arrows move the cursor, Enter acts, `[` and `]` switch heroes, 1–5 choose actions, E ends the turn, U undoes a move, P pauses and R resets the camera. Grid opens the accessible tile grid.
- **Controller** (Xbox, PlayStation, Switch Pro, Steam Deck):

| Button | Action |
|---|---|
| D-pad / left stick | Move the cursor or navigate menus |
| A | Select / confirm |
| B | Back / cancel / undo move |
| X | Map view |
| Y | End turn |
| LB / RB | Switch hero |
| LT / RT | Cycle actions |
| Start | Pause |
| View | Hero info |
| Right stick | Orbit and zoom the camera |
| L3 / R3 | Follow the selected hero |

## Source

- `engine.js` holds the deterministic rules, pathfinding and AI: squads, unit modifiers, objectives, ?-blocks, round limits and commander personalities.
- `league.js` holds the campaign data: commanders, levels and star ratings.
- `scene.js` draws the original characters, terrain and effects with native WebGL. All artwork is generated in code.
- `ui.js` handles menus, the draft, the campaign map, input (including gamepad), local saves, synthesized sound and turn flow.

Run `node tests/engine.test.cjs` to check the rules. It covers 46 mechanic groups, 30 seeded classic matches, every campaign level played computer vs computer, and versus matches with ?-blocks and round limits.
