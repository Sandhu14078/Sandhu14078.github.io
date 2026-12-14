# Muhammad Ahad Ali · Portfolio

[View the portfolio](https://sandhu14078.github.io/)

GitHub Pages serves the main branch. For local development run `python -m http.server 8080` in this folder and open http://localhost:8080.

- Native scroll controls the document. app.js briefly changes the visible characters of each incoming heading while retaining the original accessible label.
- engine.js runs the scene on an OffscreenCanvas worker when available. It falls back to the main thread if needed. Rendering resolution adjusts independently from typography.
- volume.js blends signed distance fields and reconstructs the glass with marching cubes. scene.js handles lighting and particles. fluid.js computes the velocity field from pointer motion.
- The system reduced-motion setting disables continuous motion and the text effect. Static artwork remains available without WebGL.

Three.js 0.187.0, Simple Icons, DM Sans and Instrument Serif are hosted locally. See licenses/ for notices. Brand marks belong to their respective owners.

## Exploring the projects

Open **Work** to jump to a project. Drag the glass horizontally or focus the sculpture and use the arrow keys to rotate it. Press 0 to reset. The pause control stops automatic motion and keeps manual rotation available.

The [DriveLens preview](https://sandhu14078.github.io/#drivelens) uses six precomputed Poisson × Gamma estimates for the [dashboard’s](https://github.com/Sandhu14078/DriveLens) one-year example. In `explore.js`, the only input that changes is the bonus–malus score. The recorded payment is available only at the original score of 62. If the model changes, regenerate these values from the second guided example at scores 50, 62, 70, 90, 100 and 120.

## Project artwork

Each section in index.html has a data-form name. The page sends the ordered list of names to the renderer. The palette in engine.js and shape functions in volume.js use these names, so the sections can be reordered without changing the morph sequence. The worker caches up to five distance fields. Static renders in assets/forms provide an alternative when WebGL is unavailable.

## Loading the scene

The homepage preloads the glass preview and starts assets/renderer.js while the document loads. This worker contains the scene modules and tool outlines so it does not depend on the six external icon requests. The main thread uses the unbundled modules if workers are unavailable.

After changing rendering code or tool outlines, run `node build.cjs` with esbuild available and commit the updated worker. LaunchVoid links directly to its public product site.
