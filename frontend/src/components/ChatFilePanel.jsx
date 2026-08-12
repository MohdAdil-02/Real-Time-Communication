import React, { useEffect, useRef, useState } from "react";
import api from "../utils/api";

export default function ChatFilePanel({ socket, roomId }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [uploading, setUploading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    const handleChat = (msg) => setMessages((prev) => [...prev, { type: "chat", ...msg }]);
    const handleFile = (data) => setMessages((prev) => [...prev, { type: "file", ...data }]);

    socket.on("chat-message", handleChat);
    socket.on("file-shared", handleFile);

    return () => {
      socket.off("chat-message", handleChat);
      socket.off("file-shared", handleFile);
    };
  }, [socket]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    socket.emit("chat-message", { roomId, message: text });
    setText("");
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const { data } = await api.post("/api/files/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      socket.emit("file-shared", { roomId, file: data });
    } catch (err) {
      alert("File upload failed: " + (err.response?.data?.message || err.message));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const apiBase = process.env.REACT_APP_API_URL || "http://localhost:5000";

  return (
    <div className="chat-panel">
      <div className="chat-messages">
        {messages.map((m, i) =>
          m.type === "chat" ? (
            <div key={i} className="chat-msg">
              <strong>{m.userName}:</strong> {m.message}
            </div>
          ) : (
            <div key={i} className="chat-msg file-msg">
              <strong>{m.userName}</strong> shared a file:{" "}
              <a href={apiBase + m.file.url} target="_blank" rel="noreferrer">
                {m.file.fileName}
              </a>
            </div>
          )
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={sendMessage} className="chat-input-row">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message..."
        />
        <button type="submit">Send</button>
      </form>

      <label className="file-upload-label">
        {uploading ? "Uploading..." : "📎 Share File"}
        <input type="file" hidden onChange={handleFileUpload} disabled={uploading} />
      </label>
    </div>
  );
}
