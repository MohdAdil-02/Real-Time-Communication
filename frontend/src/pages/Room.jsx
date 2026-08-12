import React, { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { connectSocket, disconnectSocket } from "../utils/socket";
import { createPeerConnection, replaceVideoTrack } from "../utils/webrtc";
import Whiteboard from "../components/Whiteboard";
import ChatFilePanel from "../components/ChatFilePanel";

export default function Room() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const [remoteStreams, setRemoteStreams] = useState({}); // { socketId: { stream, userName } }
  const [activeTab, setActiveTab] = useState("video"); // video | whiteboard
  const [isSharingScreen, setIsSharingScreen] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [socketReady, setSocketReady] = useState(false);

  const socketRef = useRef(null);
  const localVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const peersRef = useRef({}); // { socketId: RTCPeerConnection }
  const userNamesRef = useRef({}); // { socketId: userName }

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/login");
      return;
    }

    let socket;

    const init = async () => {
      // 1. Get local camera/mic
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      // 2. Connect to signaling server
      socket = connectSocket();
      socketRef.current = socket;

      socket.on("connect", () => {
        socket.emit("join-room", roomId);
        setSocketReady(true);
      });

      // 3. When told who's already here, create an offer to each of them
      socket.on("existing-users", (users) => {
        users.forEach(({ socketId, userName }) => {
          userNamesRef.current[socketId] = userName;
          callUser(socketId);
        });
      });

      // 4. When a new user joins after us, wait for their offer (they call us)
      socket.on("user-joined", ({ socketId, userName }) => {
        userNamesRef.current[socketId] = userName;
      });

      // 5. Handle incoming signaling messages (offer / answer / ICE candidates)
      socket.on("signal", async ({ from, data }) => {
        let pc = peersRef.current[from];

        if (data.type === "offer") {
          if (!pc) pc = setupPeer(from);
          await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit("signal", { to: from, data: { type: "answer", sdp: answer } });
        } else if (data.type === "answer") {
          if (pc) await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
        } else if (data.type === "ice-candidate") {
          if (pc) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
            } catch (e) {
              console.error("ICE candidate error", e);
            }
          }
        }
      });

      // 6. Cleanup when someone leaves
      socket.on("user-left", ({ socketId }) => {
        if (peersRef.current[socketId]) {
          peersRef.current[socketId].close();
          delete peersRef.current[socketId];
        }
        setRemoteStreams((prev) => {
          const copy = { ...prev };
          delete copy[socketId];
          return copy;
        });
      });
    };

    const setupPeer = (targetSocketId) => {
      const pc = createPeerConnection({
        socket,
        targetSocketId,
        localStream: localStreamRef.current,
        onTrack: (stream) => {
          setRemoteStreams((prev) => ({
            ...prev,
            [targetSocketId]: { stream, userName: userNamesRef.current[targetSocketId] || "Guest" },
          }));
        },
      });
      peersRef.current[targetSocketId] = pc;
      return pc;
    };

    const callUser = async (targetSocketId) => {
      const pc = setupPeer(targetSocketId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit("signal", { to: targetSocketId, data: { type: "offer", sdp: offer } });
    };

    init();

    return () => {
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      Object.values(peersRef.current).forEach((pc) => pc.close());
      disconnectSocket();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  // ---------- SCREEN SHARE ----------
  const toggleScreenShare = useCallback(async () => {
    const socket = socketRef.current;
    if (!isSharingScreen) {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const screenTrack = screenStream.getVideoTracks()[0];

        await replaceVideoTrack(peersRef.current, screenTrack);
        if (localVideoRef.current) localVideoRef.current.srcObject = screenStream;

        setIsSharingScreen(true);
        socket.emit("screen-share-toggle", { roomId, sharing: true });

        // When user clicks the browser's built-in "Stop sharing" button
        screenTrack.onended = () => stopScreenShare();
      } catch (err) {
        console.error("Screen share failed/cancelled", err);
      }
    } else {
      stopScreenShare();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSharingScreen, roomId]);

  const stopScreenShare = async () => {
    const camTrack = localStreamRef.current.getVideoTracks()[0];
    await replaceVideoTrack(peersRef.current, camTrack);
    if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current;
    setIsSharingScreen(false);
    socketRef.current?.emit("screen-share-toggle", { roomId, sharing: false });
  };

  // ---------- MIC / CAM TOGGLES ----------
  const toggleMic = () => {
    const track = localStreamRef.current.getAudioTracks()[0];
    track.enabled = !track.enabled;
    setMicOn(track.enabled);
  };

  const toggleCam = () => {
    const track = localStreamRef.current.getVideoTracks()[0];
    track.enabled = !track.enabled;
    setCamOn(track.enabled);
  };

  const leaveCall = () => {
    navigate("/lobby");
  };

  return (
    <div className="room-container">
      <div className="room-header">
        <h3>Room: {roomId}</h3>
        <div className="tabs">
          <button className={activeTab === "video" ? "active" : ""} onClick={() => setActiveTab("video")}>
            Video
          </button>
          <button className={activeTab === "whiteboard" ? "active" : ""} onClick={() => setActiveTab("whiteboard")}>
            Whiteboard
          </button>
        </div>
        <button className="leave-btn" onClick={leaveCall}>Leave</button>
      </div>

      <div className="room-body">
        <div className="main-panel">
          {activeTab === "video" ? (
            <div className="video-grid">
              <div className="video-tile">
                <video ref={localVideoRef} autoPlay muted playsInline />
                <span className="video-label">{user.name} (You)</span>
              </div>
              {Object.entries(remoteStreams).map(([id, { stream, userName }]) => (
                <RemoteVideo key={id} stream={stream} userName={userName} />
              ))}
            </div>
          ) : (
            socketReady && <Whiteboard socket={socketRef.current} roomId={roomId} />
          )}

          {activeTab === "video" && (
            <div className="controls-bar">
              <button onClick={toggleMic}>{micOn ? "🎤 Mute" : "🔇 Unmute"}</button>
              <button onClick={toggleCam}>{camOn ? "📷 Camera Off" : "📷 Camera On"}</button>
              <button onClick={toggleScreenShare}>
                {isSharingScreen ? "🛑 Stop Sharing" : "🖥️ Share Screen"}
              </button>
            </div>
          )}
        </div>

        {socketReady && <ChatFilePanel socket={socketRef.current} roomId={roomId} />}
      </div>
    </div>
  );
}

function RemoteVideo({ stream, userName }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return (
    <div className="video-tile">
      <video ref={ref} autoPlay playsInline />
      <span className="video-label">{userName}</span>
    </div>
  );
}
