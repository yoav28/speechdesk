# SpeechDesk

SpeechDesk is a desktop dictation app for Windows and macOS. It turns speech into text in real time and can type the transcript into the app you are working in.

## Features

- Live transcription with on-device speech recognition or an optional self-hosted cloud provider
- Microphone and language selection
- Write Mode for typing into other desktop apps
- Global shortcuts, app-specific profiles, and silence controls
- Searchable transcript history with tags, pins, and export to TXT, Markdown, SRT, and JSON

## Technology

SpeechDesk uses Tauri, React, TypeScript, and Rust. The optional cloud transcription integration uses Speechmatics and a self-hosted Cloudflare Worker.

## Run locally

Install Node.js 22, pnpm, and Rust. Tauri also requires the platform's native build tools.

```sh
git clone https://github.com/yoav28/speechdesk-desktop.git
cd speechdesk-desktop
pnpm install
pnpm tauri:run
```

Build the desktop app with `pnpm tauri:build`.

## Transcription providers

On-device transcription uses the speech recognition engine available through the system webview. It requires no API key. Cloud transcription is optional and requires a Speechmatics account and a self-hosted broker. Set local development values in `.env` using `.env.example` as a template. Keep real credentials out of Git.

See [`cloudflare/README.md`](cloudflare/README.md) for broker setup. Never place a shared broker secret or provider API key in a distributed desktop client.
