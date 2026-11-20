# River's Edge Daycare: Projections Module

## Development Environment Setup

```sh
npm install
git config core.hooksPath .githooks
```

## Development Tasks

Run the app:

```sh
npm run tauri dev
# ----- ALTERNATIVELY -----
# In one terminal run...
npm run dev
# ...and in another terminal run...
src-tauri/target/debug/rivers-edge-daycare-projections
```

Run the linter and formatter:

```sh
npx eslint src/
npx prettier src/ --check
```
