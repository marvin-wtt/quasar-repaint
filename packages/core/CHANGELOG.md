# @inscriva/q2-fresh-paint-core

## 0.1.0-alpha.0

- Begin independent maintenance of Anoyomoose's Fresh Paint Core, preserving its upstream history and attribution.
- Retain upstream app-root discovery, explicit `appDir` and Windows path fixes.
- Support Quasar's comma-separated Sass injection, inline SCSS prefixes and optimized variable closures; preserve app-variable precedence and module-directive ordering.
- Escape apostrophes in injected paths, avoid unrelated `components/` entry matches, and report missing Quasar entries or utility markers.
- Generate consistent ESM/CJS outputs and conditional declarations; provide standalone package and consumer regression checks.
