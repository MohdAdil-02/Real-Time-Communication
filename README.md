# Real-Time Communication App

Video calling (multi-user, WebRTC mesh) + screen sharing + collaborative whiteboard + file sharing + chat, with JWT authentication and an encrypted signaling channel.

```
rtc-app/
├── backend/     Node.js + Express + Socket.io + MongoDB
└── frontend/    React + WebRTC + Socket.io-client
```

## How it works (architecture)

- **Auth**: Express REST API (`/api/auth`) issues a JWT on register/login. Passwords are hashed with bcrypt. The JWT is sent with every Socket.io connection and verified server-side before a socket can join a room.
- **Video calling**: Each browser talks directly to every other browser in the room over WebRTC (mesh topology — fine for small rooms, e.g. up to ~6 people). The Node server only relays the initial "signaling" messages (SDP offers/answers and ICE candidates) over Socket.io; actual audio/video never touches the server.
- **Screen sharing**: Uses `getDisplayMedia()`, then swaps the outgoing video track on every existing peer connection (`replaceTrack`), so no renegotiation flicker.
- **Whiteboard**: HTML5 canvas; each stroke segment is broadcast to the room via Socket.io and replayed on everyone else's canvas.
- **File sharing**: Files are uploaded via a protected REST endpoint (`multer`), stored on the server, and a link is broadcast to the room over Socket.io.
- **Encryption**:
  - WebRTC media (audio/video/screen) is encrypted end-to-end by the browsers themselves (DTLS-SRTP) — this is mandatory in WebRTC and not optional.
  - Signaling, auth, and file transfer are encrypted in transit via HTTPS/WSS once you deploy behind TLS (see note at bottom). Locally over `http://localhost` there's no TLS, which is normal for dev.
  - Passwords are hashed (bcrypt) before storage; JWTs are signed (not stored in cookies to keep it simple — swap for httpOnly cookies if hardening for production).

---

## Prerequisites

Install these once:

1. **Node.js** (v18+): https://nodejs.org
2. **VS Code**: https://code.visualstudio.com
3. **MongoDB** — pick one:
   - Local install: https://www.mongodb.com/try/download/community, or
   - Free cloud cluster (easier): https://www.mongodb.com/cloud/atlas — copy the connection string.

---

## Step-by-step setup in VS Code

### 1. Open the project
- Unzip the project.
- In VS Code: `File → Open Folder` → select the `rtc-app` folder.
- Open two terminals via `Terminal → New Terminal` (one for backend, one for frontend), or use the split-terminal icon.

### 2. Set up the backend
```bash
cd backend
npm install
cp .env.example .env
```
Open `.env` and fill in:
```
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
`.env` should contain:
```
REACT_APP_API_URL=http://localhost:5000
```
Start the frontend:
```bash
npm start
```
This opens `http://localhost:3000` automatically.

### 4. Try it out
1. Register a user at `/register`, you'll land on the Lobby.
2. Click **Create New Room** — note the room ID in the URL.
3. Open the same URL in a second browser tab/window (or another device on the same network, using your machine's LAN IP instead of `localhost`), and register/login as a second user, then **Join Room** with that ID.
4. Allow camera/mic permissions in both tabs — you should see both video feeds.
5. Try **Share Screen**, the **Whiteboard** tab, and file sharing/chat in the side panel.

---

## Useful VS Code extensions (optional but recommended)
- ESLint
- Prettier
- MongoDB for VS Code
- Thunder Client (to test the `/api/auth` REST endpoints directly)

## Notes & next steps for production
- Deploy backend + frontend behind HTTPS (e.g. Nginx + Let's Encrypt, or platforms like Render/Railway/Vercel) so Socket.io upgrades to `wss://` automatically — required for camera/mic access on non-localhost origins anyway.
- For rooms larger than ~6 people, replace the WebRTC mesh with an SFU (e.g. mediasoup, LiveKit, or Janus) since mesh bandwidth grows O(n²).
- Add a TURN server (e.g. coturn) alongside STUN for users behind restrictive NATs/firewalls.
- Move the JWT from `localStorage` to an httpOnly cookie to reduce XSS risk.
