# Blast Brigade • Lighthouse Falls

[Play in your browser](https://keithalanwitter-design.github.io/relay-arena-island-league/brigade/)

Pick three of six heroes. To swap one, tap a + portrait and then the numbered hero to replace. Tap Deploy squad. Use Squads to start another battle. An unfinished game and campaign stars are saved in this browser when storage is available.

- Solo lets you choose an AI opponent, a battlefield and either Elimination or Relay.
- Pass & play lets each player draft a team on the same device. There is no network matchmaking.
- Campaign unlocks three missions in order. Win, keep all three heroes standing, and finish within the target number of rounds to earn all three stars.

## On the battlefield

Spend three shared tickets each turn. Each hero can move once, attack once and use one technique. Primary and secondary share the attack. Tap blue tiles for movement or teal tiles for a team jump. Tap a destination or target to preview the action and confirm to spend the ticket. A second tap on the same target confirms it too. Tap × to cancel. End turn hands control to the other squad.

In Relay both teams score after Coral plays. Hold a beacon without a rival on a neighboring cardinal tile for one point. Lead with at least 12 points at the end of a round or defeat all rivals to win.

Drag to rotate, pinch or scroll to zoom, tap Map to see the island and Hero to follow the selected hero. Rivals lets you inspect enemy stats and threat range. Open ? for the field manual. Grid supports arrow keys and Enter and works without WebGL.

## Development

Serve this directory on an HTTP server. No build step or external runtime dependencies are required. Run `node checks.cjs 12` from this folder to exercise the rules and simulate 228 matches across four maps and three missions. These matches test the game logic and give a rough estimate of balance. Human play can produce different results.
