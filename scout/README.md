# Blast Brigade • Island Tour

[Play in your browser](https://keithalanwitter-design.github.io/relay-arena-island-league/scout/)

## Getting started

Pick three heroes. Tap a + portrait and then a numbered hero to swap. Tap the arena picture to see seven islands. In Solo and Campaign, change AI difficulty before deploying. Choose Squads to start a new game or return to an unfinished one.

New battles use a 23 × 13 island. Previously saved 21 × 13 battles retain their layout with a water border on either side. Blue circles and Coral diamonds mark teams. Yellow marks the selected unit.

Three tickets are shared each turn. A hero can move, attack and use a technique once each. Tap a blue destination to preview it. Teal routes jump via a friendly hero for three extra steps. Use Routes to preview a walk, jump or tunnel when available. Land on either tunnel to travel to the other one if unoccupied. Look for the AI’s route before its jump or tunnel move, or check Log afterward. Moving beside a rival deals dash damage. Confirm or tap again to commit. Use Threats to see rival primary aim from current positions. Red means one, pink means multiple, amber means all are affected by cover. Enemies may move or use splash and secondary attacks outside that area.

- Elimination ends when a team is defeated. Blitz ends after six rounds or a wipeout. Highest percentage of starting squad HP wins, with draws at matching scores to one decimal place.
- Relay scores after Coral plays. A rival on a neighboring cardinal tile contests the point. Lead with 12+ or eliminate all opponents. A tie at 12+ switches to center-only overtime.
- Pass & play on one device supports free or alternating picks, Undo and Auto-pick. There is no remote matchmaking.
- Six campaign missions award stars for winning, preserving the whole squad and meeting the round target. Hot grates cost 25 HP at turn end. Flank the Shieldbearer or lob over his shield. The Forge King calls up to three Sparks and gains damage and range at half health. Defeating him ends the finale.
- AI levels change how the same rivals choose actions. Beginner explores a range of plans. Easy favors nearby targets. Medium checks dangerous landings and mines. Hard adds reaction risk, contests, healing and limited follow-up planning. Expert compares more plans and looks ahead even on the last ticket to evaluate immediate outcomes. No level grants extra health, damage or tickets.

## Controls and saves

Drag to rotate and pinch or scroll to zoom. The default Map view fits the whole island. Full screen is optional in supported browsers. Action camera starts off and remembers your choice. Hero returns to the selected character. Log shows up to 60 events. Select the question mark for more controls. Grid works with arrows and Enter. Use 1–5 for actions, X for threats, E to pass, R for the map and Escape to cancel.

For browsers with standard gamepad support, press a button to activate the controller. D-pad or left stick navigates. A selects and confirms, B goes back. Bumpers cycle heroes, triggers cycle actions. X toggles threats, Y asks to end the turn. Start opens Squads. On menus use the bumpers to step between controls and left/right to change difficulty. Hardware support varies by browser.

Saves stay in this browser on the same origin. The Scout save slot is retained. For the original three missions, the higher star count in Lighthouse Falls or Scout carries forward when available. The offline file uses separate browser storage. For matches begun before the update, MVP credit begins with the first action after upgrading.

## Development

Serve these files together over HTTP. No build step. Run `node checks.cjs 6` for rule checks and 288 seeded match simulations. Run `node balance.cjs 6` for 210 matches against a fixed baseline using identical hero rosters, rotating starters and all seven boards. Those results compare bots and do not measure human difficulty.
