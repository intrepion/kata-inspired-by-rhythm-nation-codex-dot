# Authored Lumen Relay coverage

With Node 24:

```sh
npm ci --prefix tools/coverage --ignore-scripts --no-audit --no-fund
npm run coverage
```

The report measures the four authored game modules, instrumented before
TypeScript emission. It runs the original suites plus scheduling and a
game-entry scenario exercising real controls with DOM, Canvas, storage
and Web Audio doubles. It does not verify browser pixels or physical sound.
The report has no percentage gate and does not replace existing build checks.
The static Pages build does not run the local preview server.
