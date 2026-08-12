# 🎥 Real-Time Communication App

A full-stack video conferencing platform with multi-user video calling, screen sharing, a collaborative whiteboard, file sharing, and live chat — built on WebRTC and Socket.io, secured with JWT authentication.

![Node.js](https://img.shields.io/badge/Node.js-v18%2B-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react&logoColor=black)
![Socket.io](https://img.shields.io/badge/Socket.io-Realtime-010101?logo=socket.io&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb&logoColor=white)
![WebRTC](https://img.shields.io/badge/WebRTC-Media-333333?logo=webrtc&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue)

---

## Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Usage](#usage)
- [Security](#security)
- [Roadmap / Production Notes](#roadmap--production-notes)
- [Contributing](#contributing)
- [License](#license)

---

## Features

- 🔐 **JWT Authentication** — register/login with bcrypt-hashed passwords
- 📹 **Multi-user video calling** — peer-to-peer WebRTC mesh (great for small rooms, up to ~6 people)
- 🖥️ **Screen sharing** — swap your camera feed for your screen mid-call with no renegotiation flicker
- 🎨 **Collaborative whiteboard** — draw together in real time on an HTML5 canvas
- 📁 **File sharing** — upload and share files with everyone in the room
- 💬 **Live chat** — text chat alongside your call
- 🏠 **Rooms** — create a room and invite others via room ID/link

---

## Architecture

```
Browser A  ───┐                              ┌───  Browser B
               │      WebRTC (DTLS-SRTP)      │
               └───────── media (P2P) ────────┘
               │                              │
               │        Socket.io (signaling) │
               └──────────────┐  ┌────────────┘
                               ▼  ▼
                        Node.js / Express
                          Socket.io server
                               │
                          MongoDB (users)
```

- **Auth** — An Express REST API (`/api/auth`) issues a JWT on register/login. Passwords are hashed with bcrypt. The JWT is sent with every Socket.io connection and verified server-side before a socket can join a room.
- **Video calling** — Each browser connects directly to every other browser in the room over WebRTC (mesh topology). The Node server only relays signaling messages (SDP offers/answers and ICE candidates) over Socket.io — actual audio/video never touches the server.
- **Screen sharing** — Uses `getDisplayMedia()`, then swaps the outgoing video track on every existing peer connection via `replaceTrack`, avoiding renegotiation flicker.
- **Whiteboard** — An HTML5 canvas broadcasts each stroke segment to the room via Socket.io, replaying it on every other participant's canvas.
- **File sharing** — Files are uploaded through a protected REST endpoint (`multer`), stored on the server, and a link is broadcast to the room over Socket.io.
- **Encryption**
  - WebRTC media (audio/video/screen) is end-to-end encrypted by the browsers themselves (DTLS-SRTP) — mandatory in WebRTC, not optional.
  - Signaling, auth, and file transfer are encrypted in transit via HTTPS/WSS once deployed behind TLS. Locally over `http://localhost` there's no TLS, which is normal for development.
  - Passwords are hashed with bcrypt before storage; JWTs are signed (stored client-side, not in cookies, to keep the demo simple — swap for httpOnly cookies when hardening for production).

---

## Tech Stack

| Layer      | Technology |
|------------|------------|
| Frontend   | React, WebRTC, Socket.io-client |
| Backend    | Node.js, Express, Socket.io |
| Database   | MongoDB |
| Auth       | JWT, bcrypt |
| File uploads | Multer |

---

## Project Structure

```
rtc-app/
├── backend/     Node.js + Express + Socket.io + MongoDB
│   ├── routes/       REST endpoints (e.g. /api/auth)
│   ├── models/       Mongoose schemas
│   ├── sockets/       Socket.io event handlers (signaling, chat, whiteboard)
│   └── uploads/       Uploaded files (via multer)
└── frontend/    React + WebRTC + Socket.io-client
    ├── src/components/  Video grid, whiteboard, chat, file panel
    └── src/pages/       Lobby, Room, Register/Login
```

> Folder layout above reflects the app's described architecture — check each directory for exact file names, as this may evolve over time.

---

## Prerequisites

Install these once:

1. **Node.js** (v18+) — [nodejs.org](https://nodejs.org)
2. **MongoDB** — pick one:
   - Local install: [MongoDB Community](https://www.mongodb.com/try/download/community)
   - Free cloud cluster (easier): [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) — copy the connection string
3. **VS Code** (recommended) — [code.visualstudio.com](https://code.visualstudio.com)

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/MohdAdil-02/Real-Time-Communication.git
cd Real-Time-Communication
```

### 2. Set up the backend

```bash
cd backend
npm install
cp .env.example .env
```

Fill in `backend/.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/rtc-app     # or your Atlas connection string
JWT_SECRET=some_long_random_string
CLIENT_URL=http://localhost:3000
```

Start the backend:

```bash
npm run dev
```

You should see `✅ MongoDB connected` and `🚀 Server running on port 5000`.

### 3. Set up the frontend

Open a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
```

Fill in `frontend/.env`:

```env
REACT_APP_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm start
```

This opens `http://localhost:3000` automatically.

---

## Environment Variables

| Variable | Location | Description |
|----------|----------|-------------|
| `PORT` | backend | Port the Express/Socket.io server listens on |
| `MONGO_URI` | backend | MongoDB connection string |
| `JWT_SECRET` | backend | Secret used to sign JWTs |
| `CLIENT_URL` | backend | Frontend origin, used for CORS |
| `REACT_APP_API_URL` | frontend | Backend base URL the frontend talks to |

---

## Usage

1. Register a user at `/register` — you'll land on the Lobby.
2. Click **Create New Room** and note the room ID in the URL.
3. Open the same URL in a second browser tab/window (or another device on the same network, using your machine's LAN IP instead of `localhost`), register/login as a second user, then **Join Room** with that ID.
4. Allow camera/mic permissions in both tabs — you should see both video feeds.
5. Try **Share Screen**, the **Whiteboard** tab, and file sharing/chat in the side panel.

---

## Security

- Passwords hashed with **bcrypt** before storage.
- **JWT**-based auth required to establish a Socket.io connection and join a room.
- Media streams encrypted end-to-end via **DTLS-SRTP** (built into WebRTC).
- Deploy behind **HTTPS/WSS** in production — most browsers require a secure origin for camera/mic access outside of `localhost`.

---

## Roadmap / Production Notes

- [ ] Deploy backend + frontend behind HTTPS (Nginx + Let's Encrypt, or Render/Railway/Vercel) so Socket.io upgrades to `wss://` automatically.
- [ ] Replace the WebRTC mesh with an SFU (e.g. mediasoup, LiveKit, or Janus) for rooms larger than ~6 people, since mesh bandwidth grows O(n²).
- [ ] Add a TURN server (e.g. coturn) alongside STUN for users behind restrictive NATs/firewalls.
- [ ] Move the JWT from `localStorage` to an httpOnly cookie to reduce XSS risk.

---

## Contributing

Contributions are welcome!

1. Fork the repo
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Commit your changes (`git commit -m 'Add my feature'`)
4. Push to the branch (`git push origin feature/my-feature`)
5. Open a Pull Request

---

## License

This project is licensed under the [MIT License](LICENSE).

---

## Author

**Mohd Adil**
[GitHub @MohdAdil-02](https://github.com/MohdAdil-02)