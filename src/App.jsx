import { useState, useRef, useEffect, useCallback } from "react";

// ─── FLOW DATA ───────────────────────────────────────────────────────────────
const INITIAL_FLOW = {
  nodes: [
    {
      id: "start",
      type: "start",
      question: "Welcome! How can we help you today?",
      x: 340,
      y: 60,
      options: [
        { label: "Billing Issue", nextId: "billing" },
        { label: "Technical Support", nextId: "tech" },
        { label: "Account Help", nextId: "account" },
      ],
    },
    {
      id: "billing",
      type: "question",
      question: "What kind of billing issue are you experiencing?",
      x: 100,
      y: 260,
      options: [
        { label: "Incorrect Charge", nextId: "billing_charge" },
        { label: "Cancel Subscription", nextId: "billing_cancel" },
      ],
    },
    {
      id: "tech",
      type: "question",
      question: "What's the nature of your technical problem?",
      x: 380,
      y: 260,
      options: [
        { label: "Can't Log In", nextId: "tech_login" },
        { label: "App is Crashing", nextId: "tech_crash" },
      ],
    },
    {
      id: "account",
      type: "question",
      question: "What do you need help with on your account?",
      x: 660,
      y: 260,
      options: [
        { label: "Reset Password", nextId: "account_password" },
        { label: "Update Profile", nextId: "account_profile" },
      ],
    },
    {
      id: "billing_charge",
      type: "question",
      question: "We're sorry about that. Was the charge from this month?",
      x: 40,
      y: 480,
      options: [
        { label: "Yes, this month", nextId: "end_refund" },
        { label: "No, older charge", nextId: "end_escalate" },
      ],
    },
    {
      id: "billing_cancel",
      type: "question",
      question: "Are you sure you want to cancel? We have special offers!",
      x: 220,
      y: 480,
      options: [
        { label: "Yes, cancel now", nextId: "end_cancelled" },
        { label: "Show me offers", nextId: "end_offer" },
      ],
    },
    {
      id: "tech_login",
      type: "question",
      question: "Have you tried resetting your password?",
      x: 380,
      y: 480,
      options: [
        { label: "Yes, didn't work", nextId: "end_escalate" },
        { label: "No, let me try", nextId: "account_password" },
      ],
    },
    {
      id: "tech_crash",
      type: "question",
      question: "Which device are you using?",
      x: 540,
      y: 480,
      options: [
        { label: "iOS / Android", nextId: "end_mobile" },
        { label: "Desktop / Web", nextId: "end_desktop" },
      ],
    },
    {
      id: "account_password",
      type: "question",
      question: "We'll send a reset link. What's your registered email?",
      x: 700,
      y: 480,
      options: [{ label: "Send the link", nextId: "end_email_sent" }],
    },
    {
      id: "account_profile",
      type: "end",
      question: "You can update your profile under Settings > My Account. Is there anything else?",
      x: 880,
      y: 480,
      options: [],
    },
    { id: "end_refund", type: "end", question: "Great! We'll process your refund within 3-5 business days. You'll receive a confirmation email shortly.", x: 20, y: 700, options: [] },
    { id: "end_escalate", type: "end", question: "Our billing specialist will review your case and contact you within 24 hours. Sorry for the inconvenience!", x: 180, y: 700, options: [] },
    { id: "end_cancelled", type: "end", question: "Your subscription has been cancelled. You'll retain access until the end of your billing period. We hope to see you again!", x: 340, y: 700, options: [] },
    { id: "end_offer", type: "end", question: "We've applied a 30% discount to your next 3 months! Your new rate starts immediately. Thank you for staying!", x: 500, y: 700, options: [] },
    { id: "end_mobile", type: "end", question: "Please try uninstalling and reinstalling the app. If the issue persists, contact support@supportflow.ai", x: 640, y: 700, options: [] },
    { id: "end_desktop", type: "end", question: "Please clear your browser cache and try again. If issues continue, try a different browser.", x: 800, y: 700, options: [] },
    { id: "end_email_sent", type: "end", question: "Password reset link sent! Check your inbox (and spam folder). The link expires in 30 minutes.", x: 960, y: 700, options: [] },
  ],
};

// ─── DESIGN TOKENS ──────────────────────────────────────────────────────────
const T = {
  nodeW: 200,
  nodeH: 90,
  startColor: "#1a1a2e",
  questionColor: "#16213e",
  endColor: "#0f3460",
  accentA: "#e94560",
  accentB: "#533483",
  accentC: "#0f9b8e",
  bg: "#0a0a18",
  surface: "#12122a",
  surfaceHover: "#1a1a35",
  border: "#2a2a4a",
  borderActive: "#e94560",
  text: "#e8e8f0",
  textMuted: "#8888aa",
  connector: "#533483",
  connectorHover: "#e94560",
  optionBg: "#1e1e3a",
  font: "'Sora', 'Segoe UI', sans-serif",
};

const nodeTypeConfig = {
  start: { bg: "#1a1a35", border: "#e94560", label: "START", labelColor: "#e94560", dot: "#e94560" },
  question: { bg: "#141430", border: "#533483", label: "QUESTION", labelColor: "#8888cc", dot: "#533483" },
  end: { bg: "#0d2030", border: "#0f9b8e", label: "END", labelColor: "#0f9b8e", dot: "#0f9b8e" },
};

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function nodeCenter(node) {
  return { x: node.x + T.nodeW / 2, y: node.y + T.nodeH / 2 };
}

function getEdges(nodes) {
  const edges = [];
  nodes.forEach((node) => {
    node.options.forEach((opt, i) => {
      const target = nodes.find((n) => n.id === opt.nextId);
      if (target) {
        edges.push({ from: node, to: target, label: opt.label, optIdx: i });
      }
    });
  });
  return edges;
}

function buildCubicPath(from, to, fromNode, toNode) {
  const fx = fromNode.x + T.nodeW / 2;
  const fy = fromNode.y + T.nodeH;
  const tx = toNode.x + T.nodeW / 2;
  const ty = toNode.y;
  const cy = fy + Math.abs(ty - fy) * 0.5;
  return `M ${fx} ${fy} C ${fx} ${cy}, ${tx} ${cy}, ${tx} ${ty}`;
}

// ─── MINIMAP ─────────────────────────────────────────────────────────────────
function Minimap({ nodes, viewport, onViewportChange }) {
  const SCALE = 0.12;
  const PAD = 8;
  const mapW = 180;
  const mapH = 110;
  const isDragging = useRef(false);

  const allX = nodes.map((n) => n.x);
  const allY = nodes.map((n) => n.y);
  const minX = Math.min(...allX) - 40;
  const minY = Math.min(...allY) - 40;
  const maxX = Math.max(...allX) + T.nodeW + 40;
  const maxY = Math.max(...allY) + T.nodeH + 40;
  const worldW = maxX - minX;
  const worldH = maxY - minY;
  const scaleX = (mapW - PAD * 2) / worldW;
  const scaleY = (mapH - PAD * 2) / worldH;
  const scale = Math.min(scaleX, scaleY);

  function toMap(wx, wy) {
    return { x: PAD + (wx - minX) * scale, y: PAD + (wy - minY) * scale };
  }

  function handleClick(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const wx = (mx - PAD) / scale + minX;
    const wy = (my - PAD) / scale + minY;
    onViewportChange(wx - viewport.w / 2, wy - viewport.h / 2);
  }

  const vpX = PAD + (viewport.x - minX) * scale;
  const vpY = PAD + (viewport.y - minY) * scale;
  const vpW = viewport.w * scale;
  const vpH = viewport.h * scale;

  return (
    <div
      style={{
        position: "absolute",
        bottom: 16,
        right: 16,
        width: mapW,
        height: mapH,
        background: "rgba(10,10,24,0.92)",
        border: `1px solid ${T.border}`,
        borderRadius: 8,
        overflow: "hidden",
        cursor: "crosshair",
        zIndex: 50,
      }}
      onClick={handleClick}
    >
      <svg width={mapW} height={mapH}>
        {nodes.map((n) => {
          const p = toMap(n.x, n.y);
          const cfg = nodeTypeConfig[n.type];
          return (
            <rect
              key={n.id}
              x={p.x}
              y={p.y}
              width={T.nodeW * scale}
              height={T.nodeH * scale}
              rx={2}
              fill={cfg.bg}
              stroke={cfg.border}
              strokeWidth={0.5}
            />
          );
        })}
        <rect
          x={vpX}
          y={vpY}
          width={Math.max(vpW, 8)}
          height={Math.max(vpH, 8)}
          fill="rgba(233,69,96,0.1)"
          stroke="#e94560"
          strokeWidth={1}
          rx={2}
        />
      </svg>
      <div style={{ position: "absolute", bottom: 3, left: 6, fontSize: 9, color: T.textMuted, fontFamily: T.font, letterSpacing: 1 }}>
        MINIMAP
      </div>
    </div>
  );
}

// ─── NODE CARD ───────────────────────────────────────────────────────────────
function NodeCard({ node, isSelected, isHighlighted, onSelect, onDragEnd, onUpdate, isDragging: parentIsDragging }) {
  const cfg = nodeTypeConfig[node.type];
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(node.question);
  const dragStart = useRef(null);
  const moved = useRef(false);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (editing && textareaRef.current) textareaRef.current.focus();
  }, [editing]);

  function handleMouseDown(e) {
    if (editing) return;
    e.stopPropagation();
    moved.current = false;
    dragStart.current = { mx: e.clientX, my: e.clientY, nx: node.x, ny: node.y };

    function onMove(ev) {
      const dx = ev.clientX - dragStart.current.mx;
      const dy = ev.clientY - dragStart.current.my;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved.current = true;
      onDragEnd(node.id, dragStart.current.nx + dx, dragStart.current.ny + dy, true);
    }
    function onUp(ev) {
      const dx = ev.clientX - dragStart.current.mx;
      const dy = ev.clientY - dragStart.current.my;
      onDragEnd(node.id, dragStart.current.nx + dx, dragStart.current.ny + dy, false);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      if (!moved.current) onSelect(node.id);
    }
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }

  function commitEdit() {
    onUpdate(node.id, draft);
    setEditing(false);
  }

  const border = isSelected ? T.accentA : isHighlighted ? T.accentC : cfg.border;
  const shadow = isSelected
    ? `0 0 0 2px ${T.accentA}40, 0 8px 32px rgba(233,69,96,0.2)`
    : isHighlighted
    ? `0 0 0 2px ${T.accentC}40, 0 8px 24px rgba(15,155,142,0.2)`
    : `0 4px 16px rgba(0,0,0,0.4)`;

  return (
    <div
      onMouseDown={handleMouseDown}
      onDoubleClick={() => { if (!moved.current) { setEditing(true); setDraft(node.question); } }}
      style={{
        position: "absolute",
        left: node.x,
        top: node.y,
        width: T.nodeW,
        height: T.nodeH,
        background: cfg.bg,
        border: `1.5px solid ${border}`,
        borderRadius: 10,
        boxShadow: shadow,
        cursor: "grab",
        userSelect: "none",
        fontFamily: T.font,
        transition: "box-shadow 0.15s, border-color 0.15s",
        overflow: "hidden",
        zIndex: isSelected ? 10 : 1,
      }}
    >
      {/* Type badge */}
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0,
        padding: "3px 10px",
        background: `${cfg.border}22`,
        borderBottom: `1px solid ${cfg.border}44`,
        display: "flex", alignItems: "center", gap: 5,
      }}>
        <div style={{ width: 6, height: 6, borderRadius: "50%", background: cfg.dot }} />
        <span style={{ fontSize: 9, fontWeight: 700, color: cfg.labelColor, letterSpacing: 1.5, textTransform: "uppercase" }}>
          {cfg.label}
        </span>
      </div>

      {/* Content */}
      <div style={{ padding: "22px 10px 6px", height: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", justifyContent: "center" }}>
        {editing ? (
          <textarea
            ref={textareaRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitEdit}
            onKeyDown={(e) => { if (e.key === "Enter" && e.metaKey) commitEdit(); if (e.key === "Escape") { setEditing(false); setDraft(node.question); } }}
            style={{
              width: "100%", flex: 1, background: "rgba(255,255,255,0.05)",
              border: `1px solid ${T.accentA}`, borderRadius: 4, color: T.text,
              fontFamily: T.font, fontSize: 11, resize: "none", outline: "none", padding: 4,
            }}
          />
        ) : (
          <p style={{
            margin: 0, fontSize: 11.5, lineHeight: 1.45, color: T.text,
            display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}>
            {node.question}
          </p>
        )}
      </div>

      {/* Option count badge */}
      {node.options.length > 0 && (
        <div style={{
          position: "absolute", bottom: 5, right: 8,
          fontSize: 9, color: cfg.labelColor,
          background: `${cfg.border}22`, padding: "1px 5px", borderRadius: 10,
        }}>
          {node.options.length} option{node.options.length !== 1 ? "s" : ""}
        </div>
      )}
    </div>
  );
}

// ─── EDIT PANEL ──────────────────────────────────────────────────────────────
function EditPanel({ node, nodes, onUpdate, onClose }) {
  const [q, setQ] = useState(node.question);
  const [opts, setOpts] = useState(node.options.map((o) => ({ ...o })));

  function save() {
    onUpdate(node.id, q, opts);
    onClose();
  }

  function updateOpt(i, field, val) {
    const next = opts.map((o, idx) => (idx === i ? { ...o, [field]: val } : o));
    setOpts(next);
  }

  function addOpt() {
    setOpts([...opts, { label: "New option", nextId: "" }]);
  }

  function removeOpt(i) {
    setOpts(opts.filter((_, idx) => idx !== i));
  }

  const endpointIds = nodes.map((n) => n.id);
  const cfg = nodeTypeConfig[node.type];

  return (
    <div style={{
      position: "absolute", top: 0, right: 0, width: 280, height: "100%",
      background: "#0e0e22", borderLeft: `1px solid ${T.border}`,
      fontFamily: T.font, color: T.text, zIndex: 100,
      display: "flex", flexDirection: "column",
      boxShadow: "-8px 0 32px rgba(0,0,0,0.5)",
    }}>
      {/* Header */}
      <div style={{ padding: "14px 16px 12px", borderBottom: `1px solid ${T.border}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: cfg.dot }} />
          <span style={{ fontSize: 12, fontWeight: 600, color: cfg.labelColor, letterSpacing: 1 }}>{cfg.label} NODE</span>
        </div>
        <button onClick={onClose} style={{ background: "none", border: "none", color: T.textMuted, cursor: "pointer", fontSize: 18, lineHeight: 1 }}>×</button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "14px 16px" }}>
        {/* Question text */}
        <label style={{ fontSize: 11, color: T.textMuted, letterSpacing: 0.8, display: "block", marginBottom: 6 }}>QUESTION TEXT</label>
        <textarea
          value={q}
          onChange={(e) => setQ(e.target.value)}
          rows={3}
          style={{
            width: "100%", boxSizing: "border-box", background: "#12122a",
            border: `1px solid ${T.border}`, borderRadius: 6, color: T.text,
            fontFamily: T.font, fontSize: 12.5, padding: "8px 10px",
            resize: "vertical", outline: "none", lineHeight: 1.5,
          }}
        />
        <p style={{ fontSize: 10, color: T.textMuted, margin: "4px 0 16px" }}>Double-click any node on canvas to quick-edit.</p>

        {/* Options */}
        {node.type !== "end" && (
          <>
            <label style={{ fontSize: 11, color: T.textMuted, letterSpacing: 0.8, display: "block", marginBottom: 8 }}>ANSWER OPTIONS</label>
            {opts.map((opt, i) => (
              <div key={i} style={{ background: "#12122a", border: `1px solid ${T.border}`, borderRadius: 6, padding: "8px 10px", marginBottom: 8 }}>
                <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                  <input
                    value={opt.label}
                    onChange={(e) => updateOpt(i, "label", e.target.value)}
                    placeholder="Option text"
                    style={{
                      flex: 1, background: "#0a0a18", border: `1px solid ${T.border}`,
                      borderRadius: 4, color: T.text, fontFamily: T.font, fontSize: 12,
                      padding: "5px 8px", outline: "none",
                    }}
                  />
                  <button onClick={() => removeOpt(i)} style={{ background: "#2a0a0a", border: `1px solid #5a1a1a`, borderRadius: 4, color: "#e94560", cursor: "pointer", padding: "0 8px", fontSize: 12 }}>✕</button>
                </div>
                <select
                  value={opt.nextId}
                  onChange={(e) => updateOpt(i, "nextId", e.target.value)}
                  style={{
                    width: "100%", background: "#0a0a18", border: `1px solid ${T.border}`,
                    borderRadius: 4, color: T.text, fontFamily: T.font, fontSize: 11,
                    padding: "4px 8px", outline: "none",
                  }}
                >
                  <option value="">— select next node —</option>
                  {endpointIds.filter((id) => id !== node.id).map((id) => (
                    <option key={id} value={id}>{id}</option>
                  ))}
                </select>
              </div>
            ))}
            <button
              onClick={addOpt}
              style={{
                width: "100%", background: "transparent", border: `1px dashed ${T.border}`,
                borderRadius: 6, color: T.textMuted, fontFamily: T.font, fontSize: 12,
                padding: "7px", cursor: "pointer", marginTop: 2,
              }}
            >
              + Add option
            </button>
          </>
        )}
      </div>

      {/* Save */}
      <div style={{ padding: "12px 16px", borderTop: `1px solid ${T.border}` }}>
        <button
          onClick={save}
          style={{
            width: "100%", padding: "9px", background: T.accentA,
            border: "none", borderRadius: 7, color: "#fff",
            fontFamily: T.font, fontWeight: 600, fontSize: 13, cursor: "pointer",
            letterSpacing: 0.5,
          }}
        >
          Save Changes
        </button>
      </div>
    </div>
  );
}

// ─── PREVIEW (CHAT) MODE ─────────────────────────────────────────────────────
function PreviewMode({ nodes, onExit }) {
  const startNode = nodes.find((n) => n.type === "start") || nodes[0];
  const [current, setCurrent] = useState(startNode);
  const [history, setHistory] = useState([{ node: startNode, choice: null }]);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history]);

  function choose(opt) {
    const next = nodes.find((n) => n.id === opt.nextId);
    if (!next) return;
    setHistory((h) => [...h, { node: next, choice: opt.label }]);
    setCurrent(next);
  }

  function restart() {
    setCurrent(startNode);
    setHistory([{ node: startNode, choice: null }]);
  }

  const isEnd = current.type === "end" || current.options.length === 0;

  return (
    <div style={{
      width: "100%", height: "100%", background: T.bg,
      display: "flex", flexDirection: "column", fontFamily: T.font,
    }}>
      {/* Top bar */}
      <div style={{
        padding: "12px 20px", borderBottom: `1px solid ${T.border}`,
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "#0c0c1e",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: T.accentC, boxShadow: `0 0 8px ${T.accentC}` }} />
          <span style={{ fontSize: 13, fontWeight: 600, color: T.text }}>Preview Mode</span>
          <span style={{ fontSize: 11, color: T.textMuted }}>— Testing bot as customer</span>
        </div>
        <button onClick={onExit} style={{
          background: "#1a1a35", border: `1px solid ${T.border}`,
          borderRadius: 6, color: T.text, fontFamily: T.font, fontSize: 12,
          padding: "5px 12px", cursor: "pointer",
        }}>
          ← Back to Editor
        </button>
      </div>

      {/* Chat area */}
      <div style={{ flex: 1, overflowY: "auto", padding: "20px 0" }}>
        <div style={{ maxWidth: 560, margin: "0 auto", padding: "0 20px" }}>
          {history.map((item, idx) => {
            const isLast = idx === history.length - 1;
            const isCurrent = isLast;
            return (
              <div key={idx} style={{ marginBottom: 20 }}>
                {/* User choice bubble */}
                {item.choice && (
                  <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
                    <div style={{
                      background: T.accentB, borderRadius: "14px 14px 4px 14px",
                      padding: "8px 14px", maxWidth: "70%",
                      fontSize: 13, color: "#e8e8f0",
                    }}>
                      {item.choice}
                    </div>
                  </div>
                )}
                {/* Bot message */}
                <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
                    background: `linear-gradient(135deg, ${T.accentA}, ${T.accentB})`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 14, fontWeight: 700, color: "#fff",
                  }}>S</div>
                  <div style={{
                    background: T.surface, borderRadius: "4px 14px 14px 14px",
                    border: `1px solid ${T.border}`,
                    padding: "10px 14px", maxWidth: "80%",
                    fontSize: 13.5, lineHeight: 1.55, color: T.text,
                  }}>
                    {item.node.question}
                  </div>
                </div>

                {/* Options (only on last node if not end) */}
                {isCurrent && !isEnd && (
                  <div style={{ marginTop: 12, marginLeft: 42, display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {item.node.options.map((opt, i) => (
                      <button
                        key={i}
                        onClick={() => choose(opt)}
                        style={{
                          background: T.optionBg, border: `1px solid ${T.border}`,
                          borderRadius: 20, padding: "7px 14px",
                          color: T.text, fontFamily: T.font, fontSize: 12.5,
                          cursor: "pointer", transition: "all 0.15s",
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = T.accentA;
                          e.currentTarget.style.color = T.accentA;
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = T.border;
                          e.currentTarget.style.color = T.text;
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* End state */}
          {isEnd && (
            <div style={{ marginTop: 10, marginLeft: 42, display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{
                background: "#0d2a20", border: `1px solid ${T.accentC}44`,
                borderRadius: 8, padding: "10px 14px",
                fontSize: 12, color: T.accentC,
              }}>
                ✓ Conversation ended
              </div>
              <button
                onClick={restart}
                style={{
                  alignSelf: "flex-start", background: T.accentA,
                  border: "none", borderRadius: 8, padding: "8px 18px",
                  color: "#fff", fontFamily: T.font, fontWeight: 600,
                  fontSize: 13, cursor: "pointer",
                }}
              >
                ↺ Restart
              </button>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>
    </div>
  );
}

// ─── MAIN APP ────────────────────────────────────────────────────────────────
export default function SupportFlowBuilder() {
  const [flow, setFlow] = useState(INITIAL_FLOW);
  const [selectedId, setSelectedId] = useState(null);
  const [mode, setMode] = useState("editor"); // "editor" | "preview"
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(0.9);
  const [hoveredEdge, setHoveredEdge] = useState(null);
  const canvasRef = useRef(null);
  const isPanning = useRef(false);
  const panStart = useRef(null);
  const containerRef = useRef(null);
  const [containerSize, setContainerSize] = useState({ w: 900, h: 600 });

  useEffect(() => {
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerSize({ w: entry.contentRect.width, h: entry.contentRect.height });
      }
    });
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // Canvas pan
  function handleCanvasMouseDown(e) {
    if (e.target !== canvasRef.current && e.target.tagName !== "svg") return;
    setSelectedId(null);
    isPanning.current = true;
    panStart.current = { mx: e.clientX, my: e.clientY, px: pan.x, py: pan.y };
    function onMove(ev) {
      setPan({ x: panStart.current.px + ev.clientX - panStart.current.mx, y: panStart.current.py + ev.clientY - panStart.current.my });
    }
    function onUp() {
      isPanning.current = false;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    }
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }

  // Zoom
  function handleWheel(e) {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.08 : 0.08;
    setZoom((z) => Math.min(2, Math.max(0.3, z + delta)));
  }

  // Update node position
  function handleNodeDrag(id, nx, ny, live) {
    setFlow((f) => ({
      ...f,
      nodes: f.nodes.map((n) => (n.id === id ? { ...n, x: nx, y: ny } : n)),
    }));
  }

  // Update node question (quick)
  function handleQuickUpdate(id, question) {
    setFlow((f) => ({
      ...f,
      nodes: f.nodes.map((n) => (n.id === id ? { ...n, question } : n)),
    }));
  }

  // Update node from panel
  function handlePanelUpdate(id, question, options) {
    setFlow((f) => ({
      ...f,
      nodes: f.nodes.map((n) => (n.id === id ? { ...n, question, options } : n)),
    }));
  }

  const selectedNode = flow.nodes.find((n) => n.id === selectedId);
  const edges = getEdges(flow.nodes);

  // Compute SVG bounds
  const allX = flow.nodes.map((n) => n.x);
  const allY = flow.nodes.map((n) => n.y);
  const svgMinX = Math.min(...allX) - 80;
  const svgMinY = Math.min(...allY) - 80;
  const svgW = Math.max(...allX) + T.nodeW + 80 - svgMinX;
  const svgH = Math.max(...allY) + T.nodeH + 80 - svgMinY;

  if (mode === "preview") return <PreviewMode nodes={flow.nodes} onExit={() => setMode("editor")} />;

  return (
    <div
      ref={containerRef}
      style={{ width: "100%", height: "100vh", minHeight: 600, background: T.bg, position: "relative", overflow: "hidden", fontFamily: T.font }}
    >
      {/* ── HEADER ── */}
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0, height: 48, zIndex: 200,
        background: "#09091a", borderBottom: `1px solid ${T.border}`,
        display: "flex", alignItems: "center", padding: "0 16px", gap: 12,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 24, height: 24, borderRadius: 6, background: `linear-gradient(135deg, ${T.accentA}, ${T.accentB})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 800, color: "#fff" }}>S</div>
          <span style={{ fontWeight: 700, fontSize: 14, color: T.text, letterSpacing: 0.3 }}>SupportFlow</span>
          <span style={{ fontSize: 11, color: T.textMuted, marginLeft: 2 }}>Visual Builder</span>
        </div>
        <div style={{ flex: 1 }} />

        {/* Zoom controls */}
        <div style={{ display: "flex", alignItems: "center", gap: 4, background: T.surface, border: `1px solid ${T.border}`, borderRadius: 6, padding: "2px 6px" }}>
          <button onClick={() => setZoom((z) => Math.max(0.3, z - 0.1))} style={{ background: "none", border: "none", color: T.textMuted, cursor: "pointer", fontSize: 16, padding: "0 4px", lineHeight: 1 }}>−</button>
          <span style={{ fontSize: 11, color: T.text, minWidth: 36, textAlign: "center" }}>{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom((z) => Math.min(2, z + 0.1))} style={{ background: "none", border: "none", color: T.textMuted, cursor: "pointer", fontSize: 16, padding: "0 4px", lineHeight: 1 }}>+</button>
        </div>
        <button onClick={() => { setPan({ x: 0, y: 0 }); setZoom(0.9); }} style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 6, color: T.textMuted, fontFamily: T.font, fontSize: 11, padding: "5px 10px", cursor: "pointer" }}>
          Reset View
        </button>

        {/* Node count */}
        <div style={{ fontSize: 11, color: T.textMuted }}>
          {flow.nodes.length} nodes · {edges.length} connections
        </div>

        <button
          onClick={() => setMode("preview")}
          style={{
            background: T.accentC, border: "none", borderRadius: 7,
            color: "#fff", fontFamily: T.font, fontWeight: 700,
            fontSize: 13, padding: "6px 16px", cursor: "pointer",
            display: "flex", alignItems: "center", gap: 6,
          }}
        >
          ▶ Preview
        </button>
      </div>

      {/* ── CANVAS ── */}
      <div
        ref={canvasRef}
        onMouseDown={handleCanvasMouseDown}
        onWheel={handleWheel}
        style={{
          position: "absolute", top: 48, left: 0, right: selectedNode ? 280 : 0, bottom: 0,
          cursor: "default", overflow: "hidden",
          backgroundImage: `radial-gradient(circle, ${T.border} 1px, transparent 1px)`,
          backgroundSize: `${28 * zoom}px ${28 * zoom}px`,
          backgroundPosition: `${pan.x % (28 * zoom)}px ${pan.y % (28 * zoom)}px`,
        }}
      >
        <div style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: "0 0", position: "relative" }}>
          {/* SVG Connectors */}
          <svg
            style={{ position: "absolute", top: svgMinY, left: svgMinX, pointerEvents: "none", overflow: "visible" }}
            width={svgW} height={svgH}
            viewBox={`${svgMinX} ${svgMinY} ${svgW} ${svgH}`}
          >
            <defs>
              <marker id="arrowhead" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                <path d="M0,0 L0,6 L8,3 z" fill={T.connector} />
              </marker>
              <marker id="arrowhead-hot" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                <path d="M0,0 L0,6 L8,3 z" fill={T.accentA} />
              </marker>
            </defs>
            {edges.map((edge, i) => {
              const isHot = hoveredEdge === i || edge.from.id === selectedId || edge.to.id === selectedId;
              const pathD = buildCubicPath(null, null, edge.from, edge.to);
              const midX = (edge.from.x + T.nodeW / 2 + edge.to.x + T.nodeW / 2) / 2;
              const midY = (edge.from.y + T.nodeH + edge.to.y) / 2;
              return (
                <g key={i}>
                  {/* Invisible hit area */}
                  <path d={pathD} fill="none" stroke="transparent" strokeWidth={14} style={{ pointerEvents: "stroke", cursor: "pointer" }}
                    onMouseEnter={() => setHoveredEdge(i)} onMouseLeave={() => setHoveredEdge(null)} />
                  {/* Visible path */}
                  <path
                    d={pathD}
                    fill="none"
                    stroke={isHot ? T.accentA : T.connector}
                    strokeWidth={isHot ? 2 : 1.5}
                    strokeOpacity={isHot ? 1 : 0.5}
                    markerEnd={`url(#arrowhead${isHot ? "-hot" : ""})`}
                    style={{ transition: "stroke 0.15s, stroke-width 0.15s" }}
                  />
                  {/* Edge label */}
                  {isHot && (
                    <text x={midX} y={midY} textAnchor="middle" dominantBaseline="central"
                      style={{ fontSize: 10, fill: T.accentA, fontFamily: T.font, fontWeight: 600,
                        filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.8))" }}>
                      {edge.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Nodes */}
          {flow.nodes.map((node) => (
            <NodeCard
              key={node.id}
              node={node}
              isSelected={selectedId === node.id}
              isHighlighted={
                selectedNode
                  ? selectedNode.options.some((o) => o.nextId === node.id) ||
                    (selectedId !== node.id && flow.nodes.find((n) => n.id === selectedId)?.options.some((o) => o.nextId === node.id))
                  : false
              }
              onSelect={setSelectedId}
              onDragEnd={handleNodeDrag}
              onUpdate={handleQuickUpdate}
            />
          ))}
        </div>
      </div>

      {/* ── EDIT PANEL ── */}
      {selectedNode && (
        <div style={{ position: "absolute", top: 48, right: 0, bottom: 0, width: 280, zIndex: 100 }}>
          <EditPanel
            node={selectedNode}
            nodes={flow.nodes}
            onUpdate={handlePanelUpdate}
            onClose={() => setSelectedId(null)}
          />
        </div>
      )}

      {/* ── MINIMAP ── */}
      <Minimap
        nodes={flow.nodes}
        viewport={{ x: -pan.x / zoom, y: -pan.y / zoom, w: (containerSize.w - (selectedNode ? 280 : 0)) / zoom, h: (containerSize.h - 48) / zoom }}
        onViewportChange={(wx, wy) => setPan({ x: -wx * zoom, y: -wy * zoom })}
      />

      {/* ── LEGEND ── */}
      <div style={{
        position: "absolute", bottom: 16, left: 16, zIndex: 50,
        background: "rgba(10,10,24,0.92)", border: `1px solid ${T.border}`,
        borderRadius: 8, padding: "8px 12px",
        display: "flex", gap: 14, alignItems: "center",
      }}>
        {Object.entries(nodeTypeConfig).map(([type, cfg]) => (
          <div key={type} style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: cfg.dot }} />
            <span style={{ fontSize: 10, color: T.textMuted, textTransform: "uppercase", letterSpacing: 1 }}>{type}</span>
          </div>
        ))}
        <span style={{ fontSize: 10, color: T.textMuted, borderLeft: `1px solid ${T.border}`, paddingLeft: 10 }}>
          Drag to move · Double-click to edit · Scroll to zoom
        </span>
      </div>
    </div>
  );
}