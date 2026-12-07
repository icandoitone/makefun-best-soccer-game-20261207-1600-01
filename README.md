# Harbour Lights Derby — 5-a-side Soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/icandoitone/makefun-best-soccer-game-20261207-1600-01/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/icandoitone/makefun-best-soccer-game-20261207-1600-01/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete, original 2D soccer game that plays offline in a desktop browser
from its own files. Ember Coast Rovers host North Pier Athletic in a
two-minute five-a-side match under the lights, with a crowd that roars when
the ball hits the net.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). Press **Enter** or click to kick off. The match runs for two minutes
on the clock; when it hits zero the full-time whistle blows and the result
screen shows the score, shots and passes. Press **R** or click to play again.

## Controls

| Input | Action |
| --- | --- |
| WASD / Arrow keys | Move your player (the yellow arrow marks who you control) |
| SHIFT (hold) | Sprint — drains stamina; a tired player runs slower (the ring under your player shows stamina) |
| SPACE | Pass to the best-placed runner ahead of you |
| Mouse click on the pitch | Pass toward that spot |
| X | Shoot at the goal — close in it stays low, from distance it chips and dips |
| Q | Switch to another teammate |
| M | Mute / unmute |
| R | Restart after full time |

## What makes a move work

- **Passing:** a pass travels to a teammate and arrives at their feet — the
  receiver is already running into space, so a pass beats a dribble through
  a crowd.
- **Pressing:** the two nearest defenders hunt the ball carrier, and a tackle
  from the front usually wins it. Don't hold the ball under pressure.
- **Shooting:** shots from inside the box stay low and quick; shots from
  distance rise and dip. Aim for the corners — the keeper tracks the ball.
- **Stamina:** sprinting wins a yard, but an empty tank slows you down.
  Jog back into shape and it comes back.
- **The crowd:** the stands bounce when the ball gets near a goal and erupt
  on a goal, with a horn, confetti and a GOAL banner.

## The teams

- **Ember Coast Rovers** (red) — the hosts, attacking right.
- **North Pier Athletic** (teal) — the visitors, attacking left.

Each side has a goalkeeper, two defenders and two forwards. Your four
teammates are driven by the same team AI as the opposition: they make
supporting runs when you have the ball and press when you don't.

## Files

- `game/index.html` — the page; everything else loads from under `game/`.
- `game/src/config.js` — pitch, teams, formations and tuning numbers.
- `game/src/audio.js` — all sound, synthesized live with WebAudio (no audio files).
- `game/src/input.js` — keyboard and mouse.
- `game/src/physics.js` — ball rolling, bouncing, chips, dribbling, tackles.
- `game/src/ai.js` — team brains: carrier decisions, support runs, pressing, goalkeeping.
- `game/src/pitch.js` — stands, crowd, grass, lines, goals and nets.
- `game/src/render.js` — players, ball, scoreboard, banners, result screen, confetti.
- `game/src/match.js` — match phases, clock, goals, kickoffs, full time.
- `game/src/main.js` — the game loop and the wiring between them.

No libraries, no network requests: the game is plain canvas and hand-written
JavaScript, and every sound is synthesized in the browser.

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
