# Bit-Perfect — High-Resolution Audiophile Music Player

A responsive React + TypeScript audiophile music player engineered for mobile/Android and desktop viewports. Features a real-time Web Audio API DSP chain, 5-stage Sound Path telemetry with live system DAC detection, recursive folder & file ingestion, album song-folder browsing, an interactive Playing Master queue, and 12 customizable themes.

---

## Features

### Audio Engine & DSP
- **Web Audio API Signal Chain** — Built-in 10-band `BiquadFilterNode` parametric equalizer (`31 Hz` to `16 kHz`), Pre-Amp gain (`±12 dB`), stereo balance (`L/R`), ReplayGain loudness normalization, and AutoEQ headphone profiles (`Harman`, `Sennheiser HD 650`, `HiFiMAN Sundara`, `Sony WH-1000XM5`, `Analog Vinyl Warmth`, `Sub-Bass Boost`).
- **5-Stage Sound Path Telemetry** — Live signal audit across `1. File → 2. Decode → 3. DSP → 4. Output → 5. Device`, indicating `Bit-Perfect Direct Path`, `High-Res / Lossless`, or `Converted / Resampled`.
- **Live System DAC Detection** — Enumerates active system audio output endpoints (`navigator.mediaDevices.enumerateDevices()` and `setSinkId()`), detects external USB DAC hardware labels, and supports reference DAC/headphone profiles (`FiiO KA17`, `Chord Mojo 2`, `Sony LDAC`, etc.).
- **60fps Visualizers & Waveform Scrubbing** — DPR-aware HTML5 Canvas logarithmic FFT Spectrum Analyzer, real-time Oscilloscope, and interactive drag-to-seek waveform scrubber.

### Library, Albums & Playback Queue
- **Recursive All-Folder & File Import** — Import entire music directories and nested subfolders via File System Access (`showDirectoryPicker`), `<input webkitdirectory>`, or recursive drag-and-drop (`FLAC`, `WAV`, `AIFF`, `DSF`/`DFF`, `ALAC`, `MP3`, `M4A`, `AAC`, `OGG`, `OPUS`).
- **Album Song Folders** — Opening an album in **Library → Albums** enters its album folder view, listing every track with cover thumbnails, track numbering, codec/sample-rate badges, duration, and a **Play Album** action.
- **Playing Master Queue** — Toggleable playback queue directly inside the Playing Master view (both mobile sheet and desktop right-side dock) with song thumbnails, tap-to-jump, up/down track reordering, and track removal.
- **Playlists & `.M3U` / `.M3U8` Support** — Create, rename, reorder, import, and export `.m3u8` playlists, plus smart filters (`All-time Favorites`, `Playing Lately`, `To Rediscover`, Era, Mood, and Folders).

### Responsive Design & Custom Themes
- **Adaptive Mobile / Android & Desktop Layout** — Edge-to-edge mobile layout with safe-area padding, haptic vibration feedback, Android `MediaSession` lockscreen controls, floating mini-player with circular progress ring, and a persistent multi-column rail + right-hand Now Playing dock on `md`/`lg+` screens.
- **12 Calibrated Custom Themes + Accent Picker** — Includes `Amber Tube`, `Midnight OLED`, `McIntosh Glass`, `Walkman Copper`, `Studio Slate`, `British Green`, `Burgundy Vinyl`, `Tokyo Night`, `Nordic Moss`, `Monochrome Ref`, `Warm Paper` (light), and `Silver Studio` (light), plus a custom accent color override persisted in `localStorage`.

---

## Tech Stack

- **Framework:** React 19, TypeScript, Vite 8
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Audio & Graphics:** Web Audio API, HTML5 Canvas, MediaDevices / Audio Output Devices API, MediaSession API
- **Icons:** `lucide-react`

---

## Getting Started

### Prerequisites
- Node.js 18+ (or Bun)

### Installation

```bash
npm install
```

### Development

Starts the Vite development server on port `3000`:

```bash
npm run dev
```

### Production Build & Type Check

```bash
npm run lint     # Run TypeScript check (tsc --noEmit)
npm run build    # Build production bundle into dist/
npm run preview  # Preview the production build locally
```

---

## Project Structure

```text
├── index.html                   # App entry HTML, fonts, and mobile/PWA viewport meta
├── vite.config.ts               # Vite + Tailwind v4 configuration
├── package.json                 # Dependencies and npm scripts
└── src/
    ├── App.tsx                  # Root application component
    ├── main.tsx                 # React DOM mount
    ├── index.css                # Tailwind v4 @theme tokens, safe-area & slider styles
    ├── types/
    │   └── audio.ts             # TypeScript interfaces for tracks, DSP, themes & telemetry
    ├── audio/
    │   ├── audioEngine.ts       # Web Audio API playback, EQ, synth & DAC sink management
    │   └── telemetry.ts         # 5-stage Sound Path status & hardware clock computation
    ├── data/
    │   ├── catalog.ts           # Built-in reference tracks, EQ presets & procedural cover art
    │   └── themes.ts            # 12 custom theme definitions & dynamic CSS variable applier
    └── components/
        ├── NotoraPlayer.tsx     # Main player shell, routing, queue & import orchestration
        ├── HomeView.tsx         # Listening Room dashboard & smart filters
        ├── LibraryView.tsx      # Songs, Album song folders, Artists & Folder browser
        ├── PlaylistsView.tsx    # Playlist management & .m3u8 export
        ├── SettingsView.tsx     # Theme picker, DAC/hardware output & 10-band EQ controls
        ├── NowPlayingPanel.tsx  # Playing Master view (Vinyl/FFT + Queue drawer)
        ├── SoundPathModal.tsx   # 5-stage Signal Telemetry Audit modal
        ├── PlaylistModal.tsx    # Create, rename & add-to-playlist modal
        ├── VisualizerCanvas.tsx # 60fps Canvas FFT Spectrum & Oscilloscope
        └── WaveformScrubber.tsx # Interactive Canvas waveform progress scrubber
```

---

## Browser Notes

- **System DAC Names:** Browsers redact external audio device names until audio/microphone permission is granted once via **Inspect Path → Detect DAC Name** or **Audio → Rescan System DACs**.
- **Folder Import:** Uses the File System Access API (`showDirectoryPicker`) when permitted and automatically falls back to `<input webkitdirectory>` or drag-and-drop directory traversal inside sandboxed iframes or mobile browsers.
