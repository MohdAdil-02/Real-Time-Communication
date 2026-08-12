const { verifyToken } = require("../middleware/authMiddleware");

// Keep track of who is in which room: { roomId: { socketId: userName } }
const rooms = {};

function initSocket(io) {
  // Authenticate every socket connection using the JWT sent from frontend
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    const decoded = verifyToken(token);
    if (!decoded) {
      return next(new Error("Authentication error: invalid token"));
    }
    socket.user = decoded; // { id, name, email }
    next();
  });

  io.on("connection", (socket) => {
    console.log(`🔌 Socket connected: ${socket.id} (${socket.user.name})`);

    // ---------- JOIN ROOM ----------
    socket.on("join-room", (roomId) => {
      socket.join(roomId);
      socket.roomId = roomId;

      if (!rooms[roomId]) rooms[roomId] = {};
      rooms[roomId][socket.id] = socket.user.name;

      // Tell existing members a new user joined (they will initiate WebRTC offer)
      socket.to(roomId).emit("user-joined", {
        socketId: socket.id,
        userName: socket.user.name,
      });

      // Send the new user the list of people already in the room
      const existingUsers = Object.entries(rooms[roomId])
        .filter(([id]) => id !== socket.id)
        .map(([id, name]) => ({ socketId: id, userName: name }));

      socket.emit("existing-users", existingUsers);
    });

    // ---------- WEBRTC SIGNALING (mesh: offer/answer/ice per peer pair) ----------
    socket.on("signal", ({ to, data }) => {
      io.to(to).emit("signal", { from: socket.id, data });
    });

    // ---------- SCREEN SHARE NOTIFICATION ----------
    socket.on("screen-share-toggle", ({ roomId, sharing }) => {
      socket.to(roomId).emit("screen-share-toggle", {
        socketId: socket.id,
        userName: socket.user.name,
        sharing,
      });
    });

    // ---------- WHITEBOARD SYNC ----------
    socket.on("whiteboard-draw", (strokeData) => {
      // strokeData: { roomId, x0, y0, x1, y1, color, lineWidth }
      socket.to(strokeData.roomId).emit("whiteboard-draw", strokeData);
    });

    socket.on("whiteboard-clear", (roomId) => {
      socket.to(roomId).emit("whiteboard-clear");
    });

    // ---------- CHAT / FILE SHARE NOTIFICATIONS ----------
    socket.on("chat-message", ({ roomId, message }) => {
      io.to(roomId).emit("chat-message", {
        userName: socket.user.name,
        message,
        time: new Date().toISOString(),
      });
    });

    socket.on("file-shared", ({ roomId, file }) => {
      io.to(roomId).emit("file-shared", {
        userName: socket.user.name,
        file,
        time: new Date().toISOString(),
      });
    });

    // ---------- DISCONNECT ----------
    socket.on("disconnect", () => {
      const roomId = socket.roomId;
      if (roomId && rooms[roomId]) {
        delete rooms[roomId][socket.id];
        if (Object.keys(rooms[roomId]).length === 0) delete rooms[roomId];
      }
      socket.to(roomId).emit("user-left", { socketId: socket.id });
      console.log(`❌ Socket disconnected: ${socket.id}`);
    });
  });
}

module.exports = initSocket;
