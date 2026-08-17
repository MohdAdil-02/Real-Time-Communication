import React, { useEffect, useRef, useState } from "react";

/**
 * Landing page for the Real-Time-Communication app, with a built-in
 * login / sign-up modal (toggle between the two, no separate route needed).
 *
 * Drop into frontend/src/pages/LandingPage.jsx and render it at "/".
 * On successful auth it calls onAuthSuccess(data) — wire that to store the
 * JWT and navigate into the app (e.g. the lobby).
 *
 * Expects a REST API at:
 *   POST {apiUrl}/api/auth/login    { email, password }
 *   POST {apiUrl}/api/auth/register { name, email, password }
 * matching the backend already in this repo. Adjust the fetch calls below
 * if your routes differ.
 */

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

const MeshDiagram = () => {
  const edgesRef = useRef(null);
  const nodesRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    const NS = "http://www.w3.org/2000/svg";
    const edgesG = edgesRef.current;
    const nodesG = nodesRef.current;
    if (!edgesG || !nodesG) return;

    edgesG.innerHTML = "";
    nodesG.innerHTML = "";

    const cx = 500, cy = 190, r = 130, count = 5;
    const points = Array.from({ length: count }, (_, i) => {
      const angle = (Math.PI * 2 / count) * i - Math.PI / 2;
      return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
    });

    const edgeEls = [];
    let edgeIndex = 0;
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const line = document.createElementNS(NS, "line");
        line.setAttribute("x1", points[i].x);
        line.setAttribute("y1", points[i].y);
        line.setAttribute("x2", points[j].x);
        line.setAttribute("y2", points[j].y);
        line.setAttribute("stroke", "#232A38");
        line.setAttribute("stroke-width", "1.4");
        edgesG.appendChild(line);

        const dot = document.createElementNS(NS, "circle");
        dot.setAttribute("r", "2.6");
        dot.setAttribute("fill", "#5EEAD4");
        dot.setAttribute("opacity", "0");
        edgesG.appendChild(dot);

        edgeEls.push({
          dot,
          x1: points[i].x, y1: points[i].y,
          x2: points[j].x, y2: points[j].y,
          delay: edgeIndex * 260,
        });
        edgeIndex++;
      }
    }

    const centerDot = document.createElementNS(NS, "circle");
    centerDot.setAttribute("cx", cx);
    centerDot.setAttribute("cy", cy);
    centerDot.setAttribute("r", 3);
    centerDot.setAttribute("fill", "#5C6577");
    nodesG.appendChild(centerDot);

    const labels = ["You", "Priya", "Sam", "Alex", "Jo"];
    points.forEach((p, idx) => {
      const g = document.createElementNS(NS, "g");

      const glow = document.createElementNS(NS, "circle");
      glow.setAttribute("cx", p.x);
      glow.setAttribute("cy", p.y);
      glow.setAttribute("r", 26);
      glow.setAttribute("fill", "rgba(94,234,212,0.06)");
      g.appendChild(glow);

      const circle = document.createElementNS(NS, "circle");
      circle.setAttribute("cx", p.x);
      circle.setAttribute("cy", p.y);
      circle.setAttribute("r", 16);
      circle.setAttribute("fill", "#12161F");
      circle.setAttribute("stroke", idx === 0 ? "#5EEAD4" : "#2E3648");
      circle.setAttribute("stroke-width", "1.6");
      g.appendChild(circle);

      const text = document.createElementNS(NS, "text");
      text.setAttribute("x", p.x);
      text.setAttribute("y", p.y + 34);
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("font-family", "JetBrains Mono, monospace");
      text.setAttribute("font-size", "11");
      text.setAttribute("fill", idx === 0 ? "#5EEAD4" : "#5C6577");
      text.textContent = labels[idx];
      g.appendChild(text);

      nodesG.appendChild(g);
    });

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let start = null;
    const DURATION = 1400;
    const frame = (ts) => {
      if (!start) start = ts;
      edgeEls.forEach((e) => {
        const t = ((ts - start - e.delay) % (DURATION * 2)) / DURATION;
        if (t < 0 || t > 1) {
          e.dot.setAttribute("opacity", "0");
          return;
        }
        const x = e.x1 + (e.x2 - e.x1) * t;
        const y = e.y1 + (e.y2 - e.y1) * t;
        e.dot.setAttribute("cx", x);
        e.dot.setAttribute("cy", y);
        e.dot.setAttribute("opacity", Math.sin(t * Math.PI).toFixed(2));
      });
      rafRef.current = requestAnimationFrame(frame);
    };
    rafRef.current = requestAnimationFrame(frame);

    return () => rafRef.current && cancelAnimationFrame(rafRef.current);
  }, []);

  return (
    <svg id="meshSvg" viewBox="0 0 1000 380" preserveAspectRatio="xMidYMid meet">
      <g ref={edgesRef} />
      <g ref={nodesRef} />
    </svg>
  );
};

const features = [
  { icon: "◐", title: "Mesh video calling", body: "Every browser connects directly to every other browser — solid for rooms up to about six people before bandwidth scales O(n²)." },
  { icon: "▣", title: "Screen sharing", body: "getDisplayMedia() captures the screen, then replaceTrack() swaps it into every existing peer connection — no renegotiation flicker." },
  { icon: "✎", title: "Collaborative whiteboard", body: "An HTML5 canvas where every stroke segment is broadcast over Socket.io and replayed live on everyone else's screen." },
  { icon: "⇪", title: "File sharing", body: "Uploads go through a protected multer endpoint; the resulting link is broadcast to the room instantly." },
  { icon: "✉", title: "In-room chat", body: "A lightweight text channel riding the same authenticated socket as everything else in the room." },
  { icon: "⚿", title: "JWT authentication", body: "Every socket connection is verified against a signed token before it can touch a room — no anonymous joins." },
];

const flowSteps = [
  { n: "01 · auth", title: "Register & sign in", body: "Express REST API issues a JWT. Passwords are hashed with bcrypt before they ever reach the database." },
  { n: "02 · handshake", title: "Join a room", body: "The JWT rides on the Socket.io connection and is verified server-side before a socket can join." },
  { n: "03 · signaling", title: "Exchange SDP / ICE", body: "The server relays offers, answers, and ICE candidates only — a few kilobytes of text, once per peer." },
  { n: "04 · media", title: "Talk directly", body: "Browsers open a direct WebRTC mesh. Audio, video, and screen share never pass through Node." },
];

function AuthModal({ mode, setMode, onClose, onAuthSuccess }) {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isLogin = mode === "login";

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const path = isLogin ? "/api/auth/login" : "/api/auth/register";
      const body = isLogin
        ? { email: form.email, password: form.password }
        : { name: form.name, email: form.email, password: form.password };

      const res = await fetch(`${API_URL}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Something went wrong. Try again.");
      onAuthSuccess && onAuthSuccess(data);
    } catch (err) {
      setError(err.message || "Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rtc-modal-overlay" onClick={onClose}>
      <div className="rtc-modal" onClick={(e) => e.stopPropagation()}>
        <button className="rtc-modal-close" onClick={onClose} aria-label="Close">✕</button>

        <div className="rtc-modal-tabs">
          <button className={`rtc-tab${isLogin ? " active" : ""}`} onClick={() => setMode("login")}>Log in</button>
          <button className={`rtc-tab${!isLogin ? " active" : ""}`} onClick={() => setMode("signup")}>Sign up</button>
        </div>

        <h3 className="rtc-modal-title">{isLogin ? "Welcome back" : "Create your account"}</h3>
        <p className="rtc-modal-sub">{isLogin ? "Log in to create or join a room." : "Takes about ten seconds. No credit card, it's your own server."}</p>

        <form onSubmit={submit} className="rtc-form">
          {!isLogin && (
            <label className="rtc-field">
              <span>Name</span>
              <input type="text" required value={form.name} onChange={update("name")} placeholder="Ada Lovelace" />
            </label>
          )}
          <label className="rtc-field">
            <span>Email</span>
            <input type="email" required value={form.email} onChange={update("email")} placeholder="you@example.com" />
          </label>
          <label className="rtc-field">
            <span>Password</span>
            <input type="password" required minLength={6} value={form.password} onChange={update("password")} placeholder="••••••••" />
          </label>

          {error && <div className="rtc-form-error">{error}</div>}

          <button type="submit" className="rtc-btn rtc-btn-primary rtc-btn-block" disabled={loading}>
            {loading ? "Please wait…" : isLogin ? "Log in" : "Create account"}
          </button>
        </form>

        <p className="rtc-modal-switch">
          {isLogin ? "New here? " : "Already have an account? "}
          <button className="rtc-link" onClick={() => setMode(isLogin ? "signup" : "login")}>
            {isLogin ? "Sign up" : "Log in"}
          </button>
        </p>
      </div>
    </div>
  );
}

export default function LandingPage({ onAuthSuccess }) {
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");

  const openAuth = (mode) => {
    setAuthMode(mode);
    setAuthOpen(true);
  };

  return (
    <div className="rtc-landing">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');
        .rtc-landing {
          --bg:#0A0D12; --surface:#12161F; --surface-2:#171C27; --line:#232A38;
          --text:#E8ECF2; --muted:#8892A3; --dim:#5C6577;
          --signal:#5EEAD4; --signal-dim:#2B4844; --amber:#FFB454;
          --mono:'JetBrains Mono', monospace; --display:'Space Grotesk', sans-serif; --body:'Inter', sans-serif;
          background:var(--bg); color:var(--text); font-family:var(--body); line-height:1.5;
          min-height:100vh; position:relative;
        }
        .rtc-landing *{box-sizing:border-box;}
        .rtc-landing a{color:inherit; text-decoration:none;}
        .rtc-wrap{max-width:1100px; margin:0 auto; padding:0 32px;}
        .rtc-nav{position:sticky; top:0; z-index:50; background:rgba(10,13,18,0.82); backdrop-filter:blur(10px); border-bottom:1px solid var(--line);}
        .rtc-nav .rtc-wrap{display:flex; align-items:center; justify-content:space-between; height:68px;}
        .rtc-brand{display:flex; align-items:center; gap:10px; font-family:var(--display); font-weight:700; font-size:18px; letter-spacing:-0.01em;}
        .rtc-dot{width:9px; height:9px; border-radius:50%; background:var(--signal); box-shadow:0 0 12px var(--signal);}
        .rtc-navlinks{display:flex; align-items:center; gap:32px; font-size:14px; color:var(--muted);}
        .rtc-navlinks a:hover{color:var(--text);}
        .rtc-nav-actions{display:flex; align-items:center; gap:10px;}
        .rtc-nav-cta{border:1px solid var(--line); padding:8px 16px; border-radius:6px; font-size:13px; font-family:var(--mono); cursor:pointer; background:transparent; color:var(--text); transition:border-color .2s, color .2s;}
        .rtc-nav-cta:hover{border-color:var(--signal); color:var(--signal);}
        .rtc-nav-cta.filled{background:var(--signal); color:#0A0D12; border-color:var(--signal);}
        @media (max-width:720px){ .rtc-navlinks{display:none;} }

        .rtc-hero{padding:96px 0 64px;}
        .rtc-eyebrow{display:inline-flex; align-items:center; gap:8px; font-family:var(--mono); font-size:12px; color:var(--signal); border:1px solid var(--signal-dim); background:rgba(94,234,212,0.06); padding:6px 12px; border-radius:100px; margin-bottom:28px;}
        .rtc-eyebrow::before{content:''; width:6px; height:6px; border-radius:50%; background:var(--signal); animation:rtcPulse 2s infinite;}
        @keyframes rtcPulse{0%,100%{opacity:1;} 50%{opacity:.35;}}
        .rtc-hero h1{font-family:var(--display); font-weight:700; font-size:clamp(38px,5.6vw,68px); line-height:1.04; letter-spacing:-0.025em; max-width:800px; margin:0;}
        .rtc-hero h1 em{font-style:normal; color:var(--signal);}
        .rtc-sub{margin-top:24px; max-width:560px; color:var(--muted); font-size:17px; line-height:1.65;}
        .rtc-ctas{display:flex; gap:14px; margin-top:36px; flex-wrap:wrap;}
        .rtc-btn{font-family:var(--body); font-weight:600; font-size:14px; padding:13px 22px; border-radius:7px; display:inline-flex; align-items:center; justify-content:center; gap:8px; cursor:pointer; border:none; transition:transform .15s, box-shadow .15s, background .15s, border-color .15s;}
        .rtc-btn-primary{background:var(--signal); color:#0A0D12;}
        .rtc-btn-primary:hover{transform:translateY(-1px); box-shadow:0 8px 24px rgba(94,234,212,0.25);}
        .rtc-btn-primary:disabled{opacity:0.6; cursor:not-allowed; transform:none; box-shadow:none;}
        .rtc-btn-ghost{border:1px solid var(--line); color:var(--text); background:transparent;}
        .rtc-btn-ghost:hover{border-color:var(--dim); background:var(--surface);}
        .rtc-btn-block{width:100%;}

        .rtc-mesh-stage{margin-top:72px; border:1px solid var(--line); border-radius:14px; background:linear-gradient(180deg, var(--surface) 0%, var(--bg) 100%); overflow:hidden;}
        .rtc-mesh-label-row{display:flex; justify-content:space-between; align-items:center; padding:16px 22px; border-bottom:1px solid var(--line); font-family:var(--mono); font-size:12px; color:var(--dim);}
        .rtc-mesh-label-row .rtc-lights span{display:inline-block; width:8px; height:8px; border-radius:50%; background:var(--line); margin-left:5px;}
        #meshSvg{display:block; width:100%; height:auto;}
        .rtc-mesh-caption{display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding:16px 22px; border-top:1px solid var(--line); font-family:var(--mono); font-size:12px; color:var(--dim);}
        .rtc-mesh-caption .k{color:var(--signal);}

        .rtc-section{padding:88px 0;}
        .rtc-section-head{max-width:600px; margin-bottom:52px;}
        .rtc-kicker{font-family:var(--mono); font-size:12px; color:var(--amber); text-transform:uppercase; letter-spacing:0.08em; margin-bottom:14px; display:block;}
        .rtc-section h2{font-family:var(--display); font-weight:600; font-size:clamp(26px,3.2vw,36px); letter-spacing:-0.02em; margin:0;}
        .rtc-section-desc{color:var(--muted); margin-top:14px; font-size:15.5px; line-height:1.65;}

        .rtc-feat-grid{display:grid; grid-template-columns:repeat(3, 1fr); gap:1px; background:var(--line); border:1px solid var(--line); border-radius:12px; overflow:hidden;}
        .rtc-feat{background:var(--surface); padding:28px 26px; transition:background .2s;}
        .rtc-feat:hover{background:var(--surface-2);}
        .rtc-feat .fi{width:34px; height:34px; border-radius:8px; border:1px solid var(--line); display:flex; align-items:center; justify-content:center; margin-bottom:18px; color:var(--signal);}
        .rtc-feat h3{font-family:var(--display); font-size:16px; font-weight:600; margin:0 0 8px;}
        .rtc-feat p{color:var(--muted); font-size:13.5px; line-height:1.6; margin:0;}
        @media (max-width:820px){ .rtc-feat-grid{grid-template-columns:1fr 1fr;} }
        @media (max-width:560px){ .rtc-feat-grid{grid-template-columns:1fr;} }

        .rtc-flow{display:flex; align-items:stretch; border:1px solid var(--line); border-radius:12px; overflow:hidden; background:var(--surface);}
        .rtc-flow-step{flex:1; padding:26px 22px; border-right:1px solid var(--line); position:relative;}
        .rtc-flow-step:last-child{border-right:none;}
        .rtc-flow-step .fn{font-family:var(--mono); font-size:11px; color:var(--dim); margin-bottom:12px;}
        .rtc-flow-step h4{font-family:var(--display); font-size:15px; font-weight:600; margin:0 0 8px;}
        .rtc-flow-step p{font-size:13px; color:var(--muted); line-height:1.55; margin:0;}
        @media (max-width:820px){ .rtc-flow{flex-direction:column;} .rtc-flow-step{border-right:none; border-bottom:1px solid var(--line);} .rtc-flow-step:last-child{border-bottom:none;} }

        .rtc-footer{border-top:1px solid var(--line); padding:48px 0;}
        .rtc-footer .rtc-wrap{display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;}
        .rtc-fmeta{font-size:13px; color:var(--dim); font-family:var(--mono);}
        .rtc-flinks{display:flex; gap:22px; font-size:13.5px; color:var(--muted);}
        .rtc-flinks a:hover{color:var(--signal);}

        /* ---------- auth modal ---------- */
        .rtc-modal-overlay{
          position:fixed; inset:0; z-index:100; background:rgba(6,8,12,0.72); backdrop-filter:blur(4px);
          display:flex; align-items:center; justify-content:center; padding:20px; animation:rtcFadeIn .15s ease-out;
        }
        @keyframes rtcFadeIn{from{opacity:0;} to{opacity:1;}}
        .rtc-modal{
          width:100%; max-width:400px; background:var(--surface); border:1px solid var(--line); border-radius:14px;
          padding:32px 30px; position:relative; box-shadow:0 24px 60px rgba(0,0,0,0.5);
        }
        .rtc-modal-close{
          position:absolute; top:16px; right:16px; background:transparent; border:none; color:var(--dim);
          font-size:14px; cursor:pointer; width:28px; height:28px; border-radius:6px; transition:background .15s, color .15s;
        }
        .rtc-modal-close:hover{background:var(--surface-2); color:var(--text);}
        .rtc-modal-tabs{display:flex; gap:4px; background:var(--bg); border:1px solid var(--line); border-radius:8px; padding:4px; margin-bottom:24px;}
        .rtc-tab{flex:1; background:transparent; border:none; color:var(--muted); font-family:var(--body); font-weight:600; font-size:13px; padding:9px 0; border-radius:5px; cursor:pointer; transition:background .15s, color .15s;}
        .rtc-tab.active{background:var(--surface-2); color:var(--signal);}
        .rtc-modal-title{font-family:var(--display); font-size:22px; font-weight:600; margin:0 0 6px; letter-spacing:-0.01em;}
        .rtc-modal-sub{color:var(--muted); font-size:13.5px; margin:0 0 24px; line-height:1.5;}
        .rtc-form{display:flex; flex-direction:column; gap:16px;}
        .rtc-field{display:flex; flex-direction:column; gap:7px; font-size:12.5px; color:var(--muted); font-family:var(--mono);}
        .rtc-field input{
          font-family:var(--body); font-size:14px; color:var(--text); background:var(--bg);
          border:1px solid var(--line); border-radius:7px; padding:11px 13px; outline:none;
          transition:border-color .15s;
        }
        .rtc-field input:focus{border-color:var(--signal);}
        .rtc-field input::placeholder{color:var(--dim);}
        .rtc-form-error{
          font-size:12.5px; color:#FF8080; background:rgba(255,90,90,0.08); border:1px solid rgba(255,90,90,0.25);
          border-radius:7px; padding:9px 12px;
        }
        .rtc-modal-switch{text-align:center; font-size:13px; color:var(--muted); margin:20px 0 0;}
        .rtc-link{background:none; border:none; color:var(--signal); font-size:13px; font-weight:600; cursor:pointer; padding:0;}

        @media (prefers-reduced-motion: reduce){ .rtc-landing *{animation:none !important; transition:none !important;} }
      `}</style>

      <nav className="rtc-nav">
        <div className="rtc-wrap">
          <div className="rtc-brand"><span className="rtc-dot" />Wire</div>
          <div className="rtc-navlinks">
            <a href="#how">How it works</a>
            <a href="#features">Features</a>
          </div>
          <div className="rtc-nav-actions">
            <button className="rtc-nav-cta" onClick={() => openAuth("login")}>Log in</button>
            <button className="rtc-nav-cta filled" onClick={() => openAuth("signup")}>Sign up</button>
          </div>
        </div>
      </nav>

      <header className="rtc-hero">
        <div className="rtc-wrap">
          <div className="rtc-eyebrow">open source · self-hosted · WebRTC mesh</div>
          <h1>Your video never touches<br />our <em>server.</em></h1>
          <p className="rtc-sub">Wire is a real-time communication app you run yourself: multi-user video calling, screen sharing, a live whiteboard, file sharing, and chat — with a Node signaling layer that only ever sees the handshake, never the media.</p>
          <div className="rtc-ctas">
            <button className="rtc-btn rtc-btn-primary" onClick={() => openAuth("signup")}>Create a room</button>
            <button className="rtc-btn rtc-btn-ghost" onClick={() => openAuth("login")}>Already have an account?</button>
          </div>

          <div className="rtc-mesh-stage">
            <div className="rtc-mesh-label-row">
              <span>room / 8f2a-c19</span>
              <span className="rtc-lights"><span></span><span></span><span></span></span>
            </div>
            <MeshDiagram />
            <div className="rtc-mesh-caption">
              <span>peers connect <span className="k">directly</span> · DTLS-SRTP encrypted</span>
              <span>server relays <span className="k">signaling only</span> (SDP / ICE)</span>
            </div>
          </div>
        </div>
      </header>

      <section className="rtc-section" id="how">
        <div className="rtc-wrap">
          <div className="rtc-section-head">
            <span className="rtc-kicker">How it works</span>
            <h2>Four steps from browser tab to live call</h2>
            <p className="rtc-section-desc">The backend's job ends the moment two browsers agree how to talk to each other. Everything after that flows peer to peer.</p>
          </div>
          <div className="rtc-flow">
            {flowSteps.map((s) => (
              <div className="rtc-flow-step" key={s.n}>
                <div className="fn">{s.n}</div>
                <h4>{s.title}</h4>
                <p>{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rtc-section" id="features">
        <div className="rtc-wrap">
          <div className="rtc-section-head">
            <span className="rtc-kicker">What's in the room</span>
            <h2>One socket connection, five things happening on it</h2>
          </div>
          <div className="rtc-feat-grid">
            {features.map((f) => (
              <div className="rtc-feat" key={f.title}>
                <div className="fi">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="rtc-footer">
        <div className="rtc-wrap">
          <div className="rtc-fmeta">MohdAdil-02 / Real-Time-Communication</div>
          <div className="rtc-flinks">
            <a href="https://github.com/MohdAdil-02/Real-Time-Communication" target="_blank" rel="noopener noreferrer">Source</a>
            <a href="https://github.com/MohdAdil-02/Real-Time-Communication/issues" target="_blank" rel="noopener noreferrer">Issues</a>
          </div>
        </div>
      </footer>

      {authOpen && (
        <AuthModal
          mode={authMode}
          setMode={setAuthMode}
          onClose={() => setAuthOpen(false)}
          onAuthSuccess={(data) => {
            setAuthOpen(false);
            onAuthSuccess && onAuthSuccess(data);
          }}
        />
      )}
    </div>
  );
}