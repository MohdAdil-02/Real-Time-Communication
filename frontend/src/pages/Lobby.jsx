import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Lobby() {
  const [roomId, setRoomId] = useState("");
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const createRoom = () => {
    const id = Math.random().toString(36).substring(2, 9);
    navigate(`/room/${id}`);
  };

  const joinRoom = (e) => {
    e.preventDefault();
    if (roomId.trim()) navigate(`/room/${roomId.trim()}`);
  };

  const logout = () => {
    localStorage.clear();
    navigate("/login");
  };

  return (
    <div className="lobby-container">
      <div className="lobby-header">
        <h2>Welcome, {user.name}</h2>
        <button onClick={logout} className="logout-btn">Logout</button>
      </div>
      <div className="lobby-actions">
        <button onClick={createRoom} className="primary-btn">+ Create New Room</button>
        <form onSubmit={joinRoom} className="join-form">
          <input
            placeholder="Enter Room ID to join"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
          />
          <button type="submit">Join Room</button>
        </form>
      </div>
    </div>
  );
}
