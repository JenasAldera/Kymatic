# Kymatic

Kymatic is a React/Vite audio visualizer with a browser version and a Windows desktop build.

## Run in a browser

```sh
npm install
npm run dev
```

## Run the desktop app during development

```sh
npm run desktop:dev
```

Choose **Capture system audio**, then select a screen or window. Kymatic uses the selected source to request Windows system-audio loopback and immediately discards the video track. Local audio files can also be opened or dragged into the app.

## Build Windows executables

On Windows, run:

```sh
npm run desktop:dist
```

The installer and portable `.exe` are written to `release/`. The installer can be installed per user; the portable build runs without an installer. Unsigned Windows builds can show a SmartScreen warning.

## Publish a GitHub Release

The `Publish Windows release` GitHub Actions workflow builds and attaches both `.exe` files whenever a version tag is pushed. Set the `version` in `package.json` to the release version, commit that change, then push a matching tag:

```sh
git tag v1.0.0
git push origin v1.0.0
```

The tag must match the package version (for example, tag `v1.0.0` requires package version `1.0.0`). The workflow creates the GitHub Release and generates its release notes. The `release/` folder remains ignored by Git because the executables are published as release assets rather than committed to the repository.
