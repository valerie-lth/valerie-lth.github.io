# valerie-lth.github.io

Personal website. Plain HTML, CSS and JavaScript with no build step. Open `index.html` to preview.

- **Text:** edit `index.html`.
- **Photo:** `assets/img/portrait.webp`, a square image shown as a circle.
- **Music clips:** `python tools/add_demo.py --help`. To replace a clip with one from the full MIDI-LLM pipeline, run this on the GPU server, then import the output folder:

      python scripts/midi_compose.py "A sad cutscene after the hero loses a companion" --out data/outputs/demo_sad --no-bed
      python tools/add_demo.py --id sad --title "Sad cutscene" --run path/to/demo_sad --source "MIDI-LLM pipeline"

- **Theorem demo:** `assets/js/theorem-sim.js`. `node tools/check-theorem.mjs` checks the numbers quoted on the page.

Pushing to `master` deploys through `.github/workflows/pages.yml`. In Settings > Pages, set the source to GitHub Actions.

Fonts: Inter and Source Serif 4 (SIL Open Font License, see `assets/fonts/LICENSE.txt`). Music rendered with GeneralUser GS.
