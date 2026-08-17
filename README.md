# Real-Time Communication App

Video calling (multi-user, WebRTC mesh) + screen sharing + collaborative whiteboard + file sharing + chat — with JWT authentication and an encrypted signaling channel.

Self-hosted. No third-party media servers. Your video never touches the backend.

```
rtc-app/
├── backend/     Node.js + Express + Socket.io + MongoDB
└── frontend/    React + WebRTC + Socket.io-client
```

---

## Table of contents

- [Features](#features)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Setup](#setup)
- [Usage](#usage)
- [Environment variables](#environment-variables)
- [Security](#security)
- [Production checklist](#production-checklist)
- [Contributing](#contributing)
- [License](#license)

---

## Features

| | |
|---|---|
| **Mesh video calling** | Every browser connects directly to every other browser in the room — fine for small rooms (up to ~6 people). |
| **Screen sharing** | Uses `getDisplayMedia()`, then swaps the outgoing track on every peer connection (`replaceTrack`) — no renegotiation flicker. |
| **Collaborative whiteboard** | HTML5 canvas; every stroke is broadcast over Socket.io and replayed live for everyone in the room. |
| **File sharing** | Files upload through a protected REST endpoint (`multer`); the link is broadcast to the room instantly. |
| **In-room chat** | Text messaging over the same authenticated socket connection. |
| **JWT authentication** | Every socket connection is verified against a signed token before it can join a room. |

## How it works

1. **Auth** — An Express REST API (`/api/auth`) issues a JWT on register/login. Passwords are hashed with bcrypt. The JWT is sent with every Socket.io connection and verified server-side before a socket can join a room.
2. **Signaling** — The Node server relays SDP offers/answers and ICE candidates over Socket.io. That's the extent of its involvement — actual audio/video never touches the server.
3. **Media** — Browsers open a direct WebRTC mesh with each other. Audio, video, and screen share flow peer to peer, encrypted end-to-end by DTLS-SRTP (mandatory in WebRTC, not optional).
4. **Whiteboard & files** — Whiteboard strokes and file-share links are broadcast to the room over the same authenticated socket used for chat.

## Tech stack

**Backend:** Node.js · Express · Socket.io · MongoDB · bcrypt · JWT · multer
**Frontend:** React · WebRTC · Socket.io-client

## Prerequisites

Install these once:

1. **Node.js** (v18+) — https://nodejs.org
2. **MongoDB** — pick one:
   - Local install: https://www.mongodb.com/try/download/community, or
   - Free cloud cluster: https://www.mongodb.com/cloud/atlas (copy the connection string)

## Setup

### 1. Clone and open the project

```bash
git clone https://github.com/MohdAdil-02/Real-Time-Communication.git
cd Real-Time-Communication
```

Open two terminals — one for the backend, one for the frontend.

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Fill in `.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/rtc-app     # or your Atlas connection string
JWT_SECRET=some_long_random_string
CLIENT_URL=http://localhost:3000
```

Start it:

```bash
npm run dev
```

You should see:

```
✅ MongoDB connected
🚀 Server running on port 5000
```

### 3. Frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
```

`.env`:

```env
REACT_APP_API_URL=http://localhost:5000
```

Start it:

```bash
npm start
```

This opens `http://localhost:3000` automatically.

## Usage

1. Register a user at `/register` — you'll land on the Lobby.
2. Click **Create New Room** and note the room ID in the URL.
3. Open the same URL in a second browser tab, window, or device on the same network (use your machine's LAN IP instead of `localhost`), register or log in as a second user, then **Join Room** with that ID.
4. Allow camera/mic permissions in both tabs — you should see both video feeds.
5. Try **Share Screen**, the **Whiteboard** tab, and file sharing/chat in the side panel.

## Environment variables

| Variable | Where | Description |
|---|---|---|
| `PORT` | backend | Port the Express/Socket.io server listens on |
| `MONGO_URI` | backend | MongoDB connection string |
| `JWT_SECRET` | backend | Secret used to sign auth tokens — use a long random string |
| `CLIENT_URL` | backend | Frontend origin, used for CORS and Socket.io |
| `REACT_APP_API_URL` | frontend | Backend base URL the React app talks to |

## Security

- **Media** (audio/video/screen) is end-to-end encrypted by the browsers themselves via DTLS-SRTP — this is mandatory in WebRTC, not a setting to toggle.
- **Passwords** are hashed with bcrypt before they're stored; JWTs are signed.
- **Signaling, auth, and file transfer** are encrypted in transit via HTTPS/WSS once deployed behind TLS. Over `http://localhost` there's no TLS — that's expected for local development.
- The JWT is currently kept in `localStorage` to keep setup simple. Swap it for an httpOnly cookie before hardening for production.

## Production checklist

- [ ] Deploy backend and frontend behind HTTPS (e.g. Nginx + Let's Encrypt, or platforms like Render/Railway/Vercel) so Socket.io upgrades to `wss://` automatically — this is required for camera/mic access on non-localhost origins anyway.
- [ ] For rooms larger than ~6 people, replace the WebRTC mesh with an SFU (e.g. mediasoup, LiveKit, or Janus) — mesh bandwidth grows O(n²).
- [ ] Add a TURN server (e.g. coturn) alongside STUN for users behind restrictive NATs/firewalls.
- [ ] Move the JWT from `localStorage` to an httpOnly cookie to reduce XSS risk.

## Contributing

Issues and pull requests are welcome. If you're proposing a larger change, open an issue first to discuss what you'd like to change.

## License

No license specified yet — consider adding one (e.g. MIT) if you want others to reuse this freely.