# Release Notes — Nagar Pulse X Buildathon Upgrade

## Competition-readiness pass

- Preserved the locked Nagar Pulse X title, tagline, Mumbai-first pilot, and core five-engine strategy.
- Added a judge-facing project brief with the innovation narrative, architecture, live-demo sequence, judge Q&A, claim boundaries, and pilot roadmap.
- Added a complete setup/deployment README and documented production secrets.
- Fixed session signing-key resolution so `.env` configuration is read lazily after dotenv initialization.
- Added production startup protection requiring a stable 32+ character `SESSION_SECRET`.
- Disabled first-admin claiming in production unless `ADMIN_PASSCODE` is configured.
- Restricted audit-log access to authenticated analyst/admin roles and updated the frontend API call to send the session token.
- Added SQLite indexes for common city/status/time and audit/intervention lookups.
- Added validation that an intervention references an existing issue and uses finite numeric inputs.
- Replaced the unavailable `gemini-4-hydrogen` model identifier with the documented `gemini-3.8-flash` default; model ID is configurable through `GEMINI_MODEL`.
- Added automated tests for cascade graph integrity, budget constraints, one-strategy-per-issue selection, zero-budget behavior, and simulation bounds.
- Added cross-platform production start and clean scripts.
- Corrected landing-page labels so the interface does not imply that all seeded issue records are live municipal feeds.

## Verification

- TypeScript/TSX syntax transpilation: 33 files checked, zero syntax diagnostics.
- Intelligence engine tests: 5 passed, 0 failed (run with Node 22 native TypeScript stripping).
- Project JSON configuration: parsed successfully.
- Full dependency-backed typecheck and Vite production build: not run in this environment because dependency installation timed out. Run `npm install` followed by `npm run check` on the target machine before public deployment.


## Local image-serving and dependency fix

- Demonstration photos are now served directly from `src/assets/images` by the Express app, so hero and sample-photo URLs do not depend on a manually created `public/demo-assets` directory.
- Updated the direct `esbuild` development dependency to `^0.28.2` to satisfy Vite 8's optional peer dependency range.


## Image delivery follow-up

- Moved runtime demo-image URLs to Vite public assets under `/demo-assets/`.
- Added all four supplied JPEGs to `public/demo-assets/` for dev and production static serving.
- Updated the landing hero, issue-report presets, Evidence Lab presets, and seeded issue photo URLs.
- Included JPEG/WebP assets in the PWA precache glob.

## Hero image reliability patch (v3)
- The Mumbai landing-page hero uses a compact embedded JPEG data URL, eliminating a separate image HTTP request and dependence on `/demo-assets/` routing.
- Development mode now unregisters stale service workers and clears origin caches; production PWA registration remains enabled.
- Original source photographs are preserved. The optimized hero source is also retained under `src/assets/images/hero_mumbai_optimized.jpg`.
