require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const helmet = require("helmet");
const path = require("path");
const { Server } = require("socket.io");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const fileRoutes = require("./routes/fileRoutes");
const initSocket = require("./socket/socketHandler");

// CORS must allow your deployed frontend origin, not just localhost
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL,
    methods: ["GET", "POST"],
    credentials: true
  }
});
const app = express();
const server = http.createServer(app);

// ---------- Security & Middleware ----------
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || "*", credentials: true }));
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ---------- DB ----------
connectDB();

// ---------- REST Routes ----------
app.use("/api/auth", authRoutes);
app.use("/api/files", fileRoutes);

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

// ---------- Socket.io (with HTTPS in production, WebRTC signaling is encrypted via TLS) ----------
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || "*", methods: ["GET", "POST"] },
});
initSocket(io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
