// Free public STUN server for NAT traversal.
// For production behind strict firewalls, add a TURN server here too.
export const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

// Creates a new RTCPeerConnection wired up to send ICE candidates via socket
// and to forward incoming tracks to the provided callback.
export function createPeerConnection({ socket, targetSocketId, localStream, onTrack }) {
  const pc = new RTCPeerConnection(ICE_SERVERS);

  // Send our local audio/video tracks to the peer
  localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));

  // When we discover a network path (ICE candidate), send it to the peer via signaling server
  pc.onicecandidate = (event) => {
    if (event.candidate) {
      socket.emit("signal", {
        to: targetSocketId,
        data: { type: "ice-candidate", candidate: event.candidate },
      });
    }
  };

  // When the peer's media arrives, hand it back to the UI
  pc.ontrack = (event) => {
    onTrack(event.streams[0]);
  };

  return pc;
}

// Replaces the outgoing video track on all peer connections (used for screen share)
export async function replaceVideoTrack(peerConnections, newTrack) {
  Object.values(peerConnections).forEach((pc) => {
    const sender = pc.getSenders().find((s) => s.track && s.track.kind === "video");
    if (sender) sender.replaceTrack(newTrack);
  });
}
