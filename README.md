# Alpine Sudoku · 山野数独

[Play in your browser](https://sukichen1101-eng.github.io/alpine-sudoku/)

A lakeside Sudoku game with a Chinese interface, designed for touch, mouse and keyboard. No account, build step or runtime dependencies.

![The game in a landscape browser](preview.webp)

## Play

- Pick a square, then enter a digit. The small number on each key counts how many placements remain.
- Use pencil mode to keep candidates. Correct entries can remove matching notes in the same row, column and box.
- Hints look for naked and hidden singles. When neither is available, the game explicitly offers a value from the unique solution.
- Finish a puzzle to earn one star. Earn one more for zero errors and one more for using no hints. Discover nine achievements and save your results as PNG postcards.
- Daily challenges follow the local calendar and have a separate save slot. The clock starts on interaction and pauses when a dialog opens or the tab is hidden.
- Progress, preferences, best times and the latest 50 postcards stay in this browser's local storage. Clearing site data removes them.

| Key | Action |
| --- | --- |
| Arrow keys | Move |
| 1–9 | Enter a digit or toggle a note |
| N | Toggle pencil mode |
| H | Request a hint |
| Backspace / Delete / 0 | Erase |
| Ctrl / Cmd + Z | Undo |
| Space on the board | Pause |
| Escape | Close dialog |

## Run locally

Open `index.html` or serve this directory with `python -m http.server 8000 --bind 127.0.0.1`. Use HTTP for landscape postcard exports. Direct file access uses a vector illustration for the postcard because browsers restrict canvas access to local files.

## Puzzle design and tests

The bank contains 40 originals per difficulty. The generator removes clues while checking uniqueness. The base puzzle grade uses a fixed traversal order and the number of hidden singles needed after exhausting naked singles. Expert puzzles require additional techniques. Row, column, band, stack, transpose and digit permutations produce fresh layouts while preserving uniqueness.

- `node scripts/generate.cjs` regenerates the bank deterministically.
- `node tests/engine.cjs` uses an independent solver to verify all originals and 120 variants.
- With Chrome and Python Playwright installed, run `python tests/play.py http://127.0.0.1:8000/` against a running local server for desktop and touch emulation tests.

## Assets

The lake artwork was generated for this game with OpenAI image generation. The crest and interface symbols use custom SVG paths. Sound effects use the Web Audio API. Outfit is bundled under the [SIL Open Font License](assets/Outfit-LICENSE.txt).
