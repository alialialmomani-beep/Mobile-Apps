# WhereIs Pro

WhereIs Pro is a mobile-first Progressive Web App that combines AI-powered predictions, multimodal sensor fusion, and AR navigation to help you remember exactly where your essentials live. It runs entirely on device using IndexedDB, modern Web APIs (Speech Recognition, Device Motion, WebXR, Notifications), and a modular React + Vite architecture so every layer can be toggled on/off as you grow the system.

## Features

- **Voice logging** with the Web Speech API, natural language parsing, and searchable history
- **Habit tracking** for time, location, and activity routines plus insight timeline
- **AutoSense fusion** that monitors motion, audio fingerprints, and proximity to suggest new logs
- **Indoor mapping** rendered in Three.js with live probability overlays and movement heatmaps
- **AI prediction engine** built on Bayesian scoring, reinforcement feedback, and contextual reasoning
- **AR navigation** (WebXR) with proactive PredictLoss reminders, FinderNet group calls, and premium loss insurance hooks
- **PWA shell** with service worker caching, offline persistence, notifications, and install-ready manifest

## Getting started

```bash
npm install
npm run dev
```

Visit `http://localhost:5173` on mobile or desktop, grant microphone, motion, and notification permissions when prompted, then tap the large mic button or type "Keys in car" to begin logging.

## Testing matrix

- Voice transcription in quiet vs noisy rooms
- Sensor-trigger confirmations (shake devices, jingle keys) to validate AutoSense prompts
- Habit scheduler across multiple time zones
- Heatmap rendering on low-end mobile GPUs
- Offline caching by toggling airplane mode, then reopening the app

## Build & deploy

```bash
npm run build
npm run preview
```

Deploy the `dist/` folder to Netlify, Vercel, or any static host. The PWA manifest + service worker are preconfigured for auto updates and push-ready background sync.
