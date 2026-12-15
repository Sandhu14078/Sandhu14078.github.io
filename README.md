# Muhammad Ahad Ali · Portfolio

[View the portfolio](https://sandhu14078.github.io/) · [Try a project](https://sandhu14078.github.io/#projects)

GitHub Pages serves the main branch. For local development run `python -m http.server 8080` in this folder and open http://localhost:8080.

- Native scroll controls the document. app.js briefly changes the visible characters of each incoming heading while retaining the original accessible label.
- engine.js runs the scene on an OffscreenCanvas worker when available. It falls back to the main thread if needed. Rendering resolution adjusts independently from typography.
- volume.js blends signed distance fields and reconstructs the glass with marching cubes. scene.js handles lighting and particles. fluid.js computes the velocity field from pointer motion.
- The system reduced-motion setting disables continuous motion and the text effect. Static artwork remains available without WebGL.

Three.js 0.187.0, Simple Icons, DM Sans and Instrument Serif are hosted locally. See licenses/ for notices. Brand marks belong to their respective owners.

## Exploring the projects

Choose **Try a project** or **Work**. Select a project name for its story, or **Try** to go straight to the interactive part. Each example runs in the browser. Copy the URL while a demo is open to share it.

I built small JavaScript versions of the parts I wanted people to try. Here are a few places to start.

- [Hollowlight](https://sandhu14078.github.io/#try-maze) runs the [maze searches](https://github.com/Sandhu14078/Hollowlight-AI-Maze) on three maps. Try BFS and A* on the swamp. The route with fewer steps costs more.
- [Grove](https://sandhu14078.github.io/#try-search) indexes all 100 cards from [our study browser](https://github.com/Sandhu14078/Grove-Study-Browser). Accept the spelling suggestion and compare the scores.
- [Dispatch Route](https://sandhu14078.github.io/#try-dispatch) uses the [simulator’s fictional road map](https://github.com/Sandhu14078/dispatch-route). Mark an ambulance busy and see how the two legs of the trip change.
- [Glacial lakes](https://sandhu14078.github.io/#try-glacier) filters regional and yearly totals from the [project dataset](https://github.com/Sandhu14078/GLOF-Disaster-Detection-System). The bands summarize historical scoring rules. A lake can appear in multiple surveys.
- [Ultimate Tic-tac-toe](https://sandhu14078.github.io/#try-board) plays a three-ply minimax opponent. [Lightfall](https://sandhu14078.github.io/#try-blocks) is a separate eight-move browser puzzle inspired by my earlier work with falling blocks.

The listing, ATM, Git and network examples use local practice state. The playlist synthesizes its loops with Web Audio. The contribution replay uses a dated public snapshot. Closing a demo discards its state.

The [DriveLens preview](https://sandhu14078.github.io/#drivelens) uses six precomputed Poisson × Gamma estimates for the [dashboard’s](https://github.com/Sandhu14078/DriveLens) one-year example. In `explore.js`, the only input that changes is the bonus–malus score. The recorded payment is available only at the original score of 62. If the model changes, regenerate these values from the second guided example at scores 50, 62, 70, 90, 100 and 120.

The [glass controls](https://sandhu14078.github.io/#browser) let you blend the browser and snake sculptures. Drag the glass horizontally or focus it and use the arrow keys to rotate. Press 0 to reset. Pausing automatic motion leaves these controls available.

## Checking the demos

Run `node --test tests/demos.mjs` with Node 24 to check the searches, routing, study index, dataset totals, calendar path and board game. The demos load on demand from `demos/` and use local JSON files.

## Project artwork

Each section in index.html has a data-form name. The page sends the ordered list of names to the renderer. The palette in engine.js and shape functions in volume.js use these names, so the sections can be reordered without changing the morph sequence. The worker caches up to five distance fields. Static renders in assets/forms provide an alternative when WebGL is unavailable.

## Loading the scene

The homepage preloads the glass preview and starts assets/renderer.js while the document loads. This worker contains the scene modules and tool outlines so it does not depend on the six external icon requests. The main thread uses the unbundled modules if workers are unavailable.

After changing rendering code or tool outlines, run `node build.cjs` with esbuild available and commit the updated worker. LaunchVoid links directly to its public product site.
