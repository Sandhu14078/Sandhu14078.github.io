# Muhammad Ahad Ali · Portfolio

[Open the website](https://sandhu14078.github.io/)

The site runs directly from the root of the main branch on GitHub Pages. Start a local server with `python -m http.server 8080` and visit http://localhost:8080.

- app.js connects the sections, motion toggle and toolkit to the scene.
- scene.js builds parametric curves and extruded icons. Particles move between samples on the outgoing and incoming surfaces.
- fluid.js solves a 2D velocity field for pointer interactions. The glass shader uses stylized reflections.
- The static fallback works without WebGL. Reduced motion starts with animation paused.

Three.js 0.187.0, Simple Icons 16.41.0, Space Grotesk and Manrope are served locally. See licenses/ for notices. Brand marks belong to their respective owners.
