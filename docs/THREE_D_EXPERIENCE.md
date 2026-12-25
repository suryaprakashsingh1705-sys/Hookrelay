# Interactive 3D Experience (`Three.js` + `React Three Fiber`)

The public landing page renders a procedural 3D webhook architecture scene (`client/src/components/three/HeroScene.tsx`) alongside the hero headline.

## Scene Components
- `HookRelayCore.tsx`: Rotating rounded cube with dual animated orbital rings representing PostgreSQL + Transactional Outbox.
- `NetworkNode.tsx`: Interactive rounded nodes for Receiver, BullMQ, Worker, and Destination with hover elevation and clickable selection.
- `ConnectionLines.tsx`: Curved `QuadraticBezierLine` connectors between pipeline stages.
- `EventParticles.tsx`: Animated data packets traveling along the bezier paths.
- `SceneFallback.tsx`: Accessible SVG/CSS interactive pipeline rendered automatically when WebGL is unavailable or `prefers-reduced-motion: reduce` is active.

## Performance Optimizations
- Lazy-loaded via `React.lazy` + `Suspense` (isolated Vite chunk).
- Pauses animation loop (`frameloop="never"`) via `IntersectionObserver` when scrolled off-screen.
- Caps `dpr` (`[1, 1.5]` desktop, `[1, 1.2]` mobile) and reduces particle counts on mobile viewports.
- Adapts lighting and emissive intensities to Light and Dark themes.
