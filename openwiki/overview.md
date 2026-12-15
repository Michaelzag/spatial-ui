# spatial-ui (`@michaelzag/spatial-ui`)

`@michaelzag/spatial-ui` (`Michaelzag/spatial-ui`) is FFC's public MIT-licensed, domain-agnostic React 19 + Three.js (`@react-three/fiber`) spatial UX kit defined by **ADR-0069**. It standardizes 3D camera controls, hover state isolation, WebGL resilience guards, screen-space label collision culling, HUD controls, theme tokens, and Playwright E2E helpers across FFC's 3D ERP applications.

## Role in the ERP

- **Library, not a service:** `spatial-ui` has no HTTP server, no backend API (`openapi.yaml` has `paths: {}`), no database or Neo4j access, and no Kubernetes deployment.
- **Current ERP consumers:** `nebula` (`nebula.internal.ffcem.com`) and `universe` (`universe.internal.ffcem.com`), both consuming the pinned GitHub Release tarball (`v0.1.0`) with zero npm auth required in local dev, CI, or Dockerfiles.
- **Domain boundary:** `spatial-ui` owns reusable 3D camera physics, WebGL safety boundaries, HUD input controls, and E2E test helpers. Consuming apps own their domain data, 3D meshes/shaders, layouts, auth, and ERP API calls.

## Package Entrypoints

| Import Path | Source Entrypoint | Purpose |
|---|---|---|
| `@michaelzag/spatial-ui` | `src/index.ts` | React components (`CameraRig`, `NavPadPopover`, `CameraSettingsSection`, `SliderRow`, `ToggleRow`, `WebGLErrorBoundary`, `PostProcessBoundary`, `DrawingBufferSync`, `FrameCaptureBridge`), hooks/stores (`createHoverStore`), math/collision/settings/screenshot utilities, and theme presets (`COSMIC_THEME`, `STUDIO_THEME`, `applySpatialThemeVars`) |
| `@michaelzag/spatial-ui/testing` | `src/testing/e2eHelpers.ts` | Zero-React, zero-Three Playwright helpers (`findOverlappingRects`, `waitAnimationFrames`) |
| `@michaelzag/spatial-ui/styles.css` | `src/theme/spatial.css` | `.spatial-glass` and `.spatial-glass-strong` utilities driven by `--spatial-*` CSS variables |

## Distribution & Peer Dependencies

- **Peer dependencies:** `react >= 19.0.0`, `react-dom >= 19.0.0`, `@react-three/fiber >= 9.0.0`, `three >= 0.170.0`, `lucide-react >= 0.400.0`.
- **Release channels:** Versioned GitHub Release tarballs (`v*` tag triggers `.github/workflows/ci.yml` `release` job) and public GitHub Packages (`https://npm.pkg.github.com`).
