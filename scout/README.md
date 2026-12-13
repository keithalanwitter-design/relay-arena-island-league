# Blast Brigade • Scout Edition

[Play in your browser](https://keithalanwitter-design.github.io/relay-arena-island-league/scout/)

Pick three of six heroes. To swap one, tap a + portrait and then the numbered hero to replace. Tap Deploy squad. Use Squads to start another battle. An unfinished game and campaign stars are saved in this browser when storage is available.

- Solo lets you choose an AI opponent, a battlefield and Elimination, Relay or Blitz.
- Pass & play lets each player draft a team on the same device. Choose Alternate picks to take turns choosing from a single roster. Undo reverses one pick. Auto-pick fills the remaining slots. Free pick allows matching heroes on opposite teams. There is no network matchmaking.
- Campaign unlocks three missions in order. Win, keep all three heroes standing, and finish within the target number of rounds to earn all three stars.

## On the battlefield

Spend three shared tickets each turn. Each hero can move once, attack once and use one technique. Primary and secondary share the attack. Tap blue tiles for movement or teal tiles for a team jump. Tap a destination or target to preview the action and confirm to spend the ticket. A second tap on the same target confirms it too. Tap × to cancel. End turn hands control to the other squad.

Turn on Threats (X) to keep rival primary ranges visible as you move. Red marks one rival, pink marks multiple and amber means all incoming primary attacks are affected by half cover. Move previews report the potential attackers at your actual destination, including warp exits. This estimate uses current positions and regular hits. It excludes movement, splash from nearby impacts, secondary attacks, shields and special effects.

In Blitz both teams play up to six rounds. Defeat all rivals or keep the highest percentage of starting squad HP. Scores are rounded to one decimal place and ties are draws.

In Relay both teams score after Coral plays. Hold a beacon without a rival on a neighboring cardinal tile for one point. Lead with at least 12 points at the end of a round or defeat all rivals to win.

Drag to rotate, pinch or scroll to zoom, tap Map to see the island and Hero to follow the selected hero. Rivals lets you inspect enemy stats and threat range. Open ? for the field manual. Grid supports arrow keys and Enter and works without WebGL.

## Development

Serve this directory on an HTTP server. No build step or external runtime dependencies are required. Run `node checks.cjs 12` from this folder to exercise the rules and simulate 324 matches across four maps and three missions. These matches test the game logic and give a rough estimate of balance. Human play can produce different results.
