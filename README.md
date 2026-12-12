# Island Command — RTS Project

A browser-based real-time strategy prototype built with Three.js.

## Run locally

Because the project uses JavaScript modules, serve the folder through a local HTTP server instead of opening `index.html` directly.

With Python installed:

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

No build step or package installation is required. Three.js and OrbitControls are loaded from jsDelivr.

## Current prototype

- 3D ocean scene with five separated islands arranged around a central sea.
- RTS-style perspective camera with orbit, pan, and zoom controls.
- Selectable islands and a territorial overview.
- Starting player island with a command center.
- Construction and economy prototype:
  - Mining complex
  - Power plant
  - Coastal radar
  - Missile launcher
  - Anti-air battery
  - Military factory
- Credits, passive income, energy, building list, and basic synthesized interface sounds.
- Responsive command interface.

## Current limitations

This is an early single-player visual/gameplay prototype. Other islands are neutral placeholders. Online multiplayer, persistent accounts, real missile combat, AI opponents, unit production, pathfinding, and server-authoritative economy are not implemented yet.

## Planned development

1. Improve island terrain, coastlines, vegetation, ports, and military structures.
2. Add resource production, energy consumption, and balanced construction rules.
3. Add radar detection, missile trajectories, interception, damage, and repair.
4. Add naval and air units with RTS selection and command controls.
5. Add AI opponents and match rules for up to five players.
6. Add multiplayer server authority, persistence, and anti-cheat protections.
7. Expand spatial audio, weapon sound design, environmental ambience, and battle mix.

## Stack

- Three.js / WebGL
- JavaScript ES modules
- HTML and CSS
- Web Audio API for prototype interface tones
