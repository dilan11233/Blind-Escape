# Blind Escape — Where Am I?

Blind Escape is a browser-based maze game for an Artificial Intelligence course. It demonstrates reasoning under partial observability. The player or an autonomous AI agent, called the Oracle (Kâhin in Turkish), knows the maze and all door locations. The challenge is to infer the current position and find the real exit using a movement budget and intermittent local observations.

A question-by-question guide to the code, in Turkish, is in [docs/SUNUM_REHBERI.md](docs/SUNUM_REHBERI.md).

## Run locally

Use Node.js 20.19+ in the Node 20 line, or Node.js 22.12+.

```sh
npm ci            # install the locked dependencies
npm run dev       # start the development server and open the URL it prints
```

Other commands:

```sh
npm test          # run the Vitest suite once
npm run build     # type-check, then write the production build to dist/
npm run preview   # serve the production build locally
```

Any static web server can serve `dist/`. The game uses React, TypeScript, Vite, Tailwind CSS, Framer Motion, and Lucide React, with no backend. The chosen theme and language are stored in the current browser using LocalStorage. Statistics cover only the current round, meaning the finished runs on the current maze, and are not stored.

## Game rules

- The maze shows all walls, passages, and doors. Door markers look identical and the current position stays hidden during play.
- Submit moves with the direction pad, arrow keys, or WASD. Each command spends a point, including collisions.
- When the sensor is charged, it reports the four adjacent walls and every movement outcome since the last scan. The next command clears the live radar. Prior reports stay in the log.
- In Player Mode, select any cells on the maze that could be your current location. Each cell can be marked as possible, likely, or excluded. You can save the snapshot after a scan or let the next command save the latest selection. The results screen reveals the true final position, door identities, and movement replay. It also compares each scan prediction with the location at that scan.
- In Oracle Mode, start, pause, resume, step through, or restart the Oracle, at 0.5x, 1x, 2x, or 4x speed (one action every 3, 1.5, 0.75, or 0.375 seconds). The screen shows the maze with the agent's belief state drawn on top, sensor reports, and a log with the reason and belief change for every action. The true position and the real exit stay hidden until the results screen, which also draws the actual path.
- The real exit wins immediately, including on the last point. A false exit charges the restart penalty and counts toward the restart limit. Budget exhaustion or exceeding the restart limit ends the run.

| Difficulty | Maze | Commands per scan | Moves | Real / false exits | Restart penalty | Restarts allowed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Easy | 5×5 | 2 | 50 | 1 / 0 | 0 | 0 |
| Medium | 8×8 | 4 | 80 | 1 / 0 | 0 | 0 |
| Hard | 10×10 | 6 | 100 | 1 / 2 | 10 | 3 |
| Nightmare | 15×15 | 10 | 150 | 1 / 4 | 20 | 2 |

A prediction earns `1 / number of selected cells` if it includes the true cell and covers fewer than all cells. Other selections earn zero. Final accuracy is the mean of the saved scan snapshots. A win earns `difficulty multiplier × (500 + 10 × remaining moves)`, using multipliers 1 through 4. A run also earns up to 250 points from prediction accuracy.

## Actual state and observations

`GameEngine` owns the true position, door identities, and movement results. The UI and AI both receive the same public map with passage masks and sorted door cells. A fixed maze and input always produce the same move or collision. Randomness occurs during generation and false-door relocation.

**No observation.** An ordinary command acknowledgement contains the command and its sequence number. The player and planner receive the same acknowledgement for a successful move and a collision. Reaching either kind of door triggers its explicit game event.

**Partial observation.** A sensor report reveals the neighboring walls and the success bit of previous commands. It supplies no absolute coordinates. The player's checkboxes are an independent manual belief state and never change the engine or the AI's hypotheses. The engine exposes the final position, door identities, and true trajectory through its results interface after termination.

**Oracle Mode display.** After each step, the engine compares the agent's belief state before and after the action and publishes added and retained cells. Moves can vacate cells or bring several histories to the same cell. Only scans mark eliminated positions and increase the count of rejected histories. At the start and after each restart, every possible cell counts as added.

## Interface

- **Theme.** `src/state/theme.ts` follows the system theme until the user picks one with the header toggle. The choice is saved under `blind-escape.theme.v1`. Colors are CSS variables at the top of `src/styles.css`.
- **Mascot.** `src/components/Mascot.tsx` shows the Lantern Knight with a line of dialogue from `src/config/mascot.ts`. Its poses are in `src/assets/knight/`, and replacing a file changes that pose.
- **In-game README.** `src/pages/Readme.tsx` explains the game, the Oracle, and the dungeon theme. Its difficulty table reads the live configuration.

## Algorithms

### Randomized DFS with recursive backtracking

`src/algorithms/mazeGenerator.ts` uses a stack to implement recursive DFS backtracking. All cells start walled off. Visiting an unvisited neighbor opens the shared wall in both directions. Choosing randomly among available neighbors produces a spanning tree with corridors and dead ends.

```text
pick a random root; mark it visited and push it
while the stack has a cell:
    if the top has an unvisited neighbor:
        choose one randomly and carve their shared wall
        mark the neighbor and push it
    else:
        pop the top
choose a dead end as the real exit
place false doors, preferring other dead ends and reserving the exit's neighbor
choose a random spawn from the real exit's component with false doors removed
validate reciprocity, connectivity, edge count, doors, and the safe route
```

Generation and validation take **O(N)** time and space for N cells on a four-neighbor grid with the configured door limits.

### Belief state tracking

`src/algorithms/beliefState.ts` groups candidate trajectories by their current cell and keeps distinct movement-outcome traces at each cell. Every trace stores a bit set of door assignments under which it remains possible. Each assignment treats one visible door as the real exit. Its valid starting cells are the non-door cells connected to that exit without crossing another door.

```text
initialize valid spawn cells for each possible real door
on ordinary command:
    advance each candidate by the public passage mask
    append the resulting success or block to its trace
    discard paths that would have produced a door event
    group equal destinations and merge identical traces
on scan:
    match the reported movement outcomes against each trace
    check the four reported walls at each remaining cell
    keep compatible candidates and clear their observed traces
```

With N cells and G public doors, spawn preprocessing takes **O(G × N)** time and **O(N)** space for the configured door limit. Each command visits at most N distinct current trajectories because the transition is deterministic from each possible spawn. Its work is linear in the number of traces, with up to **O(N × K)** worst-case time and space if trace strings of length K are fully copied. A scan compares one outcome trace per episode and the adjacent walls of surviving cells. The tracker never enumerates wall layouts.

### Selectable planners

In Oracle Mode you choose the algorithm that picks each move from the Oracle panel on the game screen. `src/algorithms/registry.ts` creates it. All planners receive the same belief state and scan whenever the sensor is ready, so only the search differs.

The maze is a tree with exactly one route between two cells. A search on the map alone would therefore return the same route whichever algorithm ran it. The classic algorithms search the belief space instead:

- **State:** the set of cells the agent could be in.
- **Action:** a direction, applied to every candidate cell at once.
- **Goal:** the empty set. A candidate leaves the set when it reaches a possible exit.
- **Cost:** 1 per move, plus the share of candidates blocked by a wall, plus 5 times the share that enters a door known to be false. BFS counts moves only.

| Algorithm | File | How it chooses |
| --- | --- | --- |
| Beam Search (default) | `beamSearch.ts` | Best 6 plans, up to 3 moves ahead, scored by information gain and progress |
| AND-OR Search | `andOrSearch.ts` | OR nodes choose a move, AND nodes branch on scan reports, 4 moves deep, lowest expected cost |
| A* | `classicSearch.ts` | `f = g + h`, where `h` is the distance of the farthest candidate from an exit (admissible) |
| BFS | `classicSearch.ts` | Shallowest plan first |
| DFS | `classicSearch.ts` | Deepest plan first, with repeated states skipped |

The classic searches stop after 1,500 expanded nodes. If no goal was found, they follow the partial plan with the lowest total distance, so BFS and A* are optimal only when a search finishes. A plan is kept until a scan eliminates a position or a false exit is entered.

Constraint propagation is not a separate choice. Every planner relies on it, because each scan removes the candidates that conflict with the reported walls and move outcomes.

### Comparing algorithms

Comparison happens through your own runs. After an Oracle run, the results screen lets you try another algorithm on the same maze, with the same starting cell and the same sequence of random relocations. Every run you finish on that maze is added to a side-by-side comparison of routes, moves, collisions, scans, expanded nodes, and peak waiting nodes. While a later run plays, the Runs tab beside the maze shows it next to the earlier ones. Switching the algorithm during a run also restarts the same maze. A new maze clears the comparison.

### Bounded belief state search

`src/algorithms/beamSearch.ts` is the default planner. It simulates the current candidate histories on the public map. It uses a breadth-first traversal from possible real doors to estimate route progress. Door identities used as possible goals come from public belief evidence.

```text
if the sensor is ready, scan
search up to three movement commands, capped by the sensor cooldown
for each retained plan, simulate all four commands:
    advance each candidate using the public map
    group surviving candidates by the wall pattern and outcomes a scan would report
    reward fewer possible locations, informative scans, and exploration
    reward progress toward possible exits and penalize repeats and blocked moves
    retain the best six plans
submit the first action of the best plan
```

The beam evaluates **O(4 × W × D)** action branches for width W and depth D. Each branch advances at most N trajectories and sorts up to N cell IDs to identify repeated location sets. Aside from processing trace strings, a search takes **O(4 × W × D × N log(N + 1))** time. Breadth-first goal distances take **O(N)** time and space when the possible exit set changes.

### Random Restart

`src/algorithms/randomRestart.ts` draws an eligible spawn from the exit's component after excluding false doors and the real exit itself. The same maze stays in memory. The cooldown and manual selections reset. The AI simulates which doors could have been entered by the command. It rules out assignments where that door would have been the real exit, then uses the surviving assignments to choose possible spawn cells. It retains the prior outcome traces and their door assignments so the next scan can constrain both the pre-restart and post-restart portions of the run.

```text
on false door:
    charge penalty, reset cooldown and selections, record the encounter
    if the budget or restart limit ends the run, stop
    relocate randomly among eligible safe cells, avoiding the previous spawn and the cell before the door
    retain the candidate false-door histories for the next scan
    initialize a fresh set of possible spawn locations
```

A restart flood fill takes **O(N)** time and space. It is a game event that relocates the player, with no optimization objective or hill-climbing procedure.

## AI limitations

- The tracker tests door assignments using public spawn and encounter rules. It does not weight them by the maze generator’s door-placement distribution.
- Planning uses a bounded heuristic search. Ambiguous observations or door identities can lead to a long route or a lost run, especially on Nightmare.
- The browser owns the entire game simulation. The separation is an application-level observation boundary for the UI and AI.

## Project structure

| Folder | Contents |
| --- | --- |
| `src/algorithms/` | Maze generation, belief state, the five search algorithms, random restart |
| `src/engine/` | Game rules: movement, sensor, scoring, and the run itself |
| `src/config/` | Difficulty settings, algorithm names, mascot lines |
| `src/state/` | React state for the game, language, and theme |
| `src/pages/` | One file per screen |
| `src/components/` | Maze maps, panels, and animations used by the screens |
| `src/assets/` | Knight, door, and dungeon drawings, and two fonts (Cinzel and Alegreya Sans, both OFL) |
| `src/tests/` | Game rules, search algorithms, and Oracle Mode tests |
