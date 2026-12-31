# Endless Garden

Nine quick logic and word puzzles with no daily limit. Solve one and a freshly generated level starts by itself.
Every solve plants a flower, and Pip the mole pops up to cheer. Animations respect the system's reduced-motion setting.

## Playing it

- **On a computer:** open `dist/endless-garden.html`. The whole game is in that one file and needs no connection.
- **On an iPhone:** iOS only adds web addresses to the home screen, not files. Upload the `dist/site` folder to any static
  host (it needs https), open the address in Safari, then choose Share, Add to Home Screen. It opens full screen and works offline.

Progress is kept per browser and per address, and the home-screen app keeps its own, so add it before starting to play.

After changing the game, run `node tools/build.js` to refresh `dist/` and `sw.js`.

| Game | Puzzle type | If you like |
| --- | --- | --- |
| Scarecrows | One per row, column and field, none touching | Queens |
| Bees & Blooms | Balance two symbols, never three alike in a line | Tango |
| Snail Trail | One path through every square, in number order | Zip |
| Seed Tray | 6x6 number placement | Mini Sudoku |
| Raised Beds | Divide the plot into rectangles | Patches |
| Dewdrops | Join equal neighbours down to one | Sumbreak |
| Wordvine | Trace words until every letter is used | Wend |
| Trellis | Clues plus a one-letter-at-a-time word ladder | Crossclimb |
| Common Root | Name the link between five clues | Pinpoint |

The names, artwork, clues and levels are original. This project is not affiliated with LinkedIn.

## How levels are made

- **Logic games** are generated in the browser and checked by a solver before you see them. All except Dewdrops have
  exactly one solution; Dewdrops is always solvable, usually in several ways.
- **Wordvine** and **Trellis** are generated from a word list and a hand-written clue bank (`js/data-clues.js`).
- **Common Root** cannot invent new themes. It draws from the hand-written bank in `js/data-themes.js`, and repeats a
  theme only after all of them have been played. Add a line to that file to add a theme.

The browser remembers which puzzles it has shown, so they do not come back. Progress is saved in that browser only.

## Tests

    node test/generators.test.js        # generates puzzles at every level and re-solves them
    node test/browser.test.js [folder]  # plays every game in Chromium (needs Playwright)
    PAGE=dist/endless-garden.html node test/browser.test.js   # the same, on the single file
    node test/offline.test.js           # the website build with no connection

Word list: [SCOWL](http://wordlist.aspell.net/), see `js/WORDS-LICENSE.txt`. Rebuild it with `tools/build-words.js`.
Fonts: Caprasimo and Figtree, SIL Open Font License, see `fonts/`.
