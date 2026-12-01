# Kymatic

Kymatic is a real-time audio visualizer for Windows. It turns system audio or a local audio file into live 2D visuals, rendered with the Web Audio API and Canvas.

## What it does

- Capture audio playing on your Windows system.
- Open or drag in local MP3, WAV, and OGG files.
- Choose from three visual modes: oscilloscope waveform, radial spectrum, and frequency bars.
- Customize the display with four color themes, gain, and smoothing controls.

## Install on Windows

Download the latest build from [Kymatic Releases](https://github.com/JenasAldera/Kymatic/releases/latest). Choose one:

- **Installer** — download `Kymatic Setup <version>.exe` and follow the setup steps. It installs for your user and can add Start Menu and desktop shortcuts.
- **Portable app** — download `Kymatic-<version>-portable.exe` and open it directly; no installation is needed.

Kymatic currently ships as a 64-bit Windows app. It is not code-signed, so Windows SmartScreen may display a warning. Only run it if you downloaded it from the official Kymatic Releases page.

## Capture audio

Click **Capture system audio**, then choose a screen or window in Kymatic's source picker. Kymatic analyzes Windows system output; the selected source's video is discarded and is not shown or saved.

To visualize a local track instead, choose **Upload file** or drag an MP3, WAV, or OGG file into the app. Use the playback and seek controls to listen and navigate the track.

## Visualizer controls

- **Waveform**, **Radial**, and **Spectrum** switch between visualization modes.
- Choose **Cyber Cyan**, **Amber Studio**, **Phosphor Green**, or **Synth Violet** for the color theme.
- Adjust **Gain** and **Smooth** to tune the visualization response.
- The floating controls hide after a short period of inactivity; move the mouse to show them again.
