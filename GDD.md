# RAIL BREAKER: ZONE RUSH — design notes (new game, not a copy of Convoy Breaker)

**One-sentence art style:** chunky cel-shaded 3D with thick navy outlines, checkerboard "zone" ground and saturated arcade colours (speed-platformer homage).

**Premise:** The Critter Express (a train full of rescued critters) never stops. The Scrap Gang barricaded the rails. One blue speedster runs ahead, spin-dashes and hammers every barricade before the train arrives.

| Design-doc term | In this game |
|---|---|
| Convoy | Critter Express (locomotive + 4 cars), fixed rail route, never slows |
| Demolition vehicle | The Runner (blue speedster). Ram boost = Spin Dash |
| Wrecking arm | Mega Hammer (mouse aim, LMB) |
| Light Roadblock | Orange crate barrier — ram at speed >= 6.5 |
| Reinforced Barrier | Steel slab — hammer only (ramming bounces + strain) |
| Stacked Blockade | 3 crate layers — one hit per layer, leaves wide rubble |
| Boost refill | Rings |
| Repair | Wrench |
| Power charge | Power Gem (E): shockwave radius 10 |
| Strain | Overheat meter; full = 2.2s stall |
| Levels | 6 zones: Sunny Meadow, Coral Coast, Neon Speedway, Crystal Caverns, Cloud Citadel, Scrap Foundry |

Values (tuned with a scripted bot, see tests/): runner 13 u/s, boost 24 u/s (38 boost/s), train 2.5 / 3.5 / 4.4 / 5.9 / 6.5 / 6.6 u/s (zones 1-6), grace 9 / 5 / 4 / 3 / 2.5 / 2.5 s, explicit obstacle positions in the LV config table, chain window 4 s, multiplier 1+0.3*(chain-1) capped at x4.6. Medals live in the LV config table: bronze = any win, silver ~65% and gold ~96% of the zone's unbroken-chain score (measured with the test bots in tests/).

## Scoring (turn 3)
- Smash points: base x chain multiplier (1 + 0.3 x (chain-1), capped x4.6), chain window 4 s.
- Rings: +10 each (flat). Boost break (a roadblock or stack destroyed by ramming while boosting): +150 (flat). Both show floating popups and a breakdown on the results screen.
- Power gem on a stacked blockade now pays every remaining layer (before it paid one layer: 90 instead of 351 at chain 0).
- Medals live in the LV config table: bronze = any win; silver = `medals[1]`; gold = `medals[2]` score AND `goldChain` (longest chain) AND `goldBonus` (ring + boost-break points).
- Saves moved to key railbreaker_v2 because scores from the old rules are not comparable.
