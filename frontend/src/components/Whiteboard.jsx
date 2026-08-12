import React, { useEffect, useRef, useState } from "react";

export default function Whiteboard({ socket, roomId }) {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });
  const [color, setColor] = useState("#000000");
  const [lineWidth, setLineWidth] = useState(3);

  useEffect(() => {
    const canvas = canvasRef.current;
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    const ctx = canvas.getContext("2d");
    ctx.lineCap = "round";

    // Listen for strokes drawn by other users
    const handleRemoteDraw = (data) => {
      drawLine(ctx, data.x0, data.y0, data.x1, data.y1, data.color, data.lineWidth);
    };
    const handleClear = () => ctx.clearRect(0, 0, canvas.width, canvas.height);

    socket.on("whiteboard-draw", handleRemoteDraw);
    socket.on("whiteboard-clear", handleClear);

    return () => {
      socket.off("whiteboard-draw", handleRemoteDraw);
      socket.off("whiteboard-clear", handleClear);
    };
  }, [socket]);

  const drawLine = (ctx, x0, y0, x1, y1, strokeColor, width) => {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.closePath();
  };

  const getPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleMouseDown = (e) => {
    drawing.current = true;
    lastPos.current = getPos(e);
  };

  const handleMouseMove = (e) => {
    if (!drawing.current) return;
    const ctx = canvasRef.current.getContext("2d");
    const pos = getPos(e);
    drawLine(ctx, lastPos.current.x, lastPos.current.y, pos.x, pos.y, color, lineWidth);

    // Broadcast this stroke segment to everyone else in the room
    socket.emit("whiteboard-draw", {
      roomId,
      x0: lastPos.current.x,
      y0: lastPos.current.y,
      x1: pos.x,
      y1: pos.y,
      color,
      lineWidth,
    });

    lastPos.current = pos;
  };

  const handleMouseUp = () => (drawing.current = false);

  const clearBoard = () => {
    const ctx = canvasRef.current.getContext("2d");
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    socket.emit("whiteboard-clear", roomId);
  };

  return (
    <div className="whiteboard-container">
      <div className="whiteboard-toolbar">
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
        <input
          type="range"
          min="1"
          max="15"
          value={lineWidth}
          onChange={(e) => setLineWidth(Number(e.target.value))}
        />
        <button onClick={clearBoard}>Clear Board</button>
      </div>
      <canvas
        ref={canvasRef}
        className="whiteboard-canvas"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
    </div>
  );
}
