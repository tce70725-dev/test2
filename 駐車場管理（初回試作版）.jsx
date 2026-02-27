import { useState, useEffect, useCallback } from "react";

const SPOTS = [
  { id: "A", label: "A" },
  { id: "B", label: "B" },
  { id: "C", label: "C" },
  { id: "D", label: "D" },
];

const STORAGE_KEY = "parking-spots-v2";

function CarIcon({ occupied }) {
  return occupied ? (
    <svg viewBox="0 0 64 32" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: 52, height: 26 }}>
      <rect x="6" y="10" width="52" height="16" rx="4" fill="currentColor" opacity="0.9" />
      <rect x="14" y="4" width="28" height="12" rx="3" fill="currentColor" opacity="0.7" />
      <circle cx="16" cy="27" r="5" fill="#0d0d1a" stroke="currentColor" strokeWidth="2" />
      <circle cx="48" cy="27" r="5" fill="#0d0d1a" stroke="currentColor" strokeWidth="2" />
      <rect x="18" y="6" width="10" height="8" rx="1.5" fill="white" opacity="0.3" />
      <rect x="30" y="6" width="10" height="8" rx="1.5" fill="white" opacity="0.3" />
    </svg>
  ) : (
    <svg viewBox="0 0 64 32" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: 52, height: 26 }}>
      <rect x="6" y="10" width="52" height="16" rx="4" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.25" />
      <text x="32" y="22" textAnchor="middle" fill="currentColor" opacity="0.2" fontSize="11" fontFamily="monospace" fontWeight="bold">P</text>
    </svg>
  );
}

function NameModal({ spotLabel, onConfirm, onCancel }) {
  const [name, setName] = useState("");
  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 100,
      background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 24,
    }}>
      <div style={{
        background: "#12121f", border: "1.5px solid rgba(0,229,255,0.25)",
        borderRadius: 20, padding: 32, width: "100%", maxWidth: 340,
        boxShadow: "0 0 40px rgba(0,229,255,0.1)",
      }}>
        <div style={{ fontSize: 12, color: "rgba(0,229,255,0.7)", letterSpacing: "0.14em", marginBottom: 6 }}>
          スペース {spotLabel}
        </div>
        <div style={{ fontSize: 20, fontWeight: 700, color: "#fff", marginBottom: 22 }}>
          使用者の名前を入力
        </div>
        <input
          autoFocus
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => e.key === "Enter" && name.trim() && onConfirm(name.trim())}
          placeholder="例: 田中"
          style={{
            width: "100%", background: "rgba(255,255,255,0.06)",
            border: "1.5px solid rgba(0,229,255,0.2)", borderRadius: 10,
            color: "#fff", fontSize: 16, padding: "12px 16px",
            outline: "none", fontFamily: "inherit", marginBottom: 18,
            boxSizing: "border-box",
          }}
        />
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onCancel} style={{
            flex: 1, padding: "11px", borderRadius: 10,
            border: "1px solid rgba(255,255,255,0.1)", background: "transparent",
            color: "rgba(255,255,255,0.45)", fontSize: 14, cursor: "pointer", fontFamily: "inherit",
          }}>キャンセル</button>
          <button onClick={() => name.trim() && onConfirm(name.trim())} disabled={!name.trim()} style={{
            flex: 2, padding: "11px", borderRadius: 10, border: "none",
            background: name.trim() ? "rgba(0,229,255,0.18)" : "rgba(255,255,255,0.04)",
            color: name.trim() ? "#00e5ff" : "rgba(255,255,255,0.2)",
            fontSize: 14, fontWeight: 700, cursor: name.trim() ? "pointer" : "default",
            fontFamily: "inherit", letterSpacing: "0.04em", transition: "all 0.2s",
          }}>使用中にする</button>
        </div>
      </div>
    </div>
  );
}

export default function ParkingApp() {
  const [spots, setSpots] = useState(() =>
    SPOTS.reduce((acc, s) => ({ ...acc, [s.id]: { occupied: false, name: "" } }), {})
  );
  const [lastUpdated, setLastUpdated] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [animating, setAnimating] = useState({});
  const [modal, setModal] = useState(null);

  const loadState = useCallback(async () => {
    try {
      const result = await window.storage.get(STORAGE_KEY, true);
      if (result) {
        const data = JSON.parse(result.value);
        setSpots(data.spots);
        setLastUpdated(data.timestamp);
      }
    } catch (e) {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    loadState();
    const iv = setInterval(loadState, 5000);
    return () => clearInterval(iv);
  }, [loadState]);

  const saveSpots = async (newSpots) => {
    setSyncing(true);
    try {
      const now = new Date().toISOString();
      await window.storage.set(STORAGE_KEY, JSON.stringify({ spots: newSpots, timestamp: now }), true);
      setLastUpdated(now);
    } catch (e) { console.error(e); }
    finally { setSyncing(false); }
  };

  const handleCardClick = (id) => {
    if (spots[id].occupied) {
      setAnimating(a => ({ ...a, [id]: true }));
      setTimeout(() => setAnimating(a => ({ ...a, [id]: false })), 400);
      const ns = { ...spots, [id]: { occupied: false, name: "" } };
      setSpots(ns);
      saveSpots(ns);
    } else {
      setModal(id);
    }
  };

  const handleNameConfirm = (name) => {
    const id = modal;
    setModal(null);
    setAnimating(a => ({ ...a, [id]: true }));
    setTimeout(() => setAnimating(a => ({ ...a, [id]: false })), 400);
    const ns = { ...spots, [id]: { occupied: true, name } };
    setSpots(ns);
    saveSpots(ns);
  };

  const occupiedCount = Object.values(spots).filter(s => s.occupied).length;
  const freeCount = SPOTS.length - occupiedCount;
  const formatTime = (iso) => iso ? new Date(iso).toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : null;

  return (
    <div style={{
      minHeight: "100vh", background: "#0d0d1a",
      fontFamily: "'DM Mono', 'Courier New', monospace",
      display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center",
      padding: "24px 16px", position: "relative", overflow: "hidden",
    }}>
      <div style={{
        position: "absolute", inset: 0, opacity: 0.04,
        backgroundImage: "linear-gradient(#00e5ff 1px, transparent 1px), linear-gradient(90deg, #00e5ff 1px, transparent 1px)",
        backgroundSize: "40px 40px",
      }} />
      <div style={{
        position: "absolute", top: "5%", left: "50%", transform: "translateX(-50%)",
        width: 500, height: 250, borderRadius: "50%",
        background: "radial-gradient(ellipse, rgba(0,229,255,0.05) 0%, transparent 70%)",
        pointerEvents: "none",
      }} />

      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 32, position: "relative", zIndex: 1 }}>
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 8,
          background: "rgba(0,229,255,0.08)", border: "1px solid rgba(0,229,255,0.2)",
          borderRadius: 20, padding: "4px 14px", marginBottom: 14,
          fontSize: 11, color: "#00e5ff", letterSpacing: "0.15em", textTransform: "uppercase",
        }}>
          <div style={{
            width: 6, height: 6, borderRadius: "50%",
            background: syncing ? "#ffd600" : "#00e5ff",
            boxShadow: syncing ? "0 0 6px #ffd600" : "0 0 6px #00e5ff",
            animation: "pulse 2s infinite",
          }} />
          {syncing ? "同期中..." : "リアルタイム共有"}
        </div>
        <h1 style={{ margin: 0, fontSize: "clamp(26px, 6vw, 40px)", fontWeight: 700, color: "#fff", letterSpacing: "-0.02em", lineHeight: 1.1 }}>
          駐車場<span style={{ color: "#00e5ff" }}>管理</span>
        </h1>
        <p style={{ margin: "6px 0 0", color: "rgba(255,255,255,0.3)", fontSize: 12, letterSpacing: "0.05em" }}>
          PARKING MANAGEMENT SYSTEM
        </p>
      </div>

      {/* Stats */}
      <div style={{ display: "flex", gap: 12, marginBottom: 26, position: "relative", zIndex: 1 }}>
        {[
          { label: "空き", value: freeCount, color: "#00e5ff" },
          { label: "使用中", value: occupiedCount, color: "#ff4d6d" },
          { label: "合計", value: SPOTS.length, color: "rgba(255,255,255,0.4)" },
        ].map(({ label, value, color }) => (
          <div key={label} style={{
            textAlign: "center", padding: "10px 18px",
            background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)",
            borderRadius: 12,
          }}>
            <div style={{ fontSize: 24, fontWeight: 700, color, lineHeight: 1 }}>{value}</div>
            <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", marginTop: 3, letterSpacing: "0.08em" }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Cards */}
      {loading ? (
        <div style={{ color: "rgba(255,255,255,0.3)", fontSize: 14 }}>読み込み中...</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 12, width: "100%", maxWidth: 420, position: "relative", zIndex: 1 }}>
          {SPOTS.map((spot) => {
            const { occupied, name } = spots[spot.id];
            const isAnim = animating[spot.id];
            return (
              <button key={spot.id} onClick={() => handleCardClick(spot.id)} style={{
                position: "relative", overflow: "hidden",
                background: occupied
                  ? "linear-gradient(135deg, rgba(255,77,109,0.15) 0%, rgba(255,77,109,0.07) 100%)"
                  : "linear-gradient(135deg, rgba(0,229,255,0.09) 0%, rgba(0,229,255,0.03) 100%)",
                border: `1.5px solid ${occupied ? "rgba(255,77,109,0.4)" : "rgba(0,229,255,0.22)"}`,
                borderRadius: 18, padding: "16px 20px",
                cursor: "pointer", display: "flex", flexDirection: "row",
                alignItems: "center", gap: 18, transition: "all 0.3s ease",
                transform: isAnim ? "scale(0.97)" : "scale(1)",
                boxShadow: occupied ? "0 0 28px rgba(255,77,109,0.12)" : "0 0 20px rgba(0,229,255,0.06)",
                width: "100%",
              }}>
                {/* Spot letter */}
                <div style={{
                  fontSize: 32, fontWeight: 700, lineHeight: 1, flexShrink: 0, width: 36, textAlign: "center",
                  color: occupied ? "rgba(255,77,109,0.9)" : "rgba(0,229,255,0.7)",
                }}>
                  {spot.label}
                </div>

                {/* Car icon */}
                <div style={{ color: occupied ? "#ff4d6d" : "rgba(0,229,255,0.3)", flexShrink: 0 }}>
                  <CarIcon occupied={occupied} />
                </div>

                {/* Status + name */}
                <div style={{ flex: 1, textAlign: "left" }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: occupied ? "#ff4d6d" : "#00e5ff", letterSpacing: "0.04em" }}>
                    {occupied ? "使用中" : "空き"}
                  </div>
                  {occupied && name ? (
                    <div style={{
                      marginTop: 5, fontSize: 13, color: "rgba(255,255,255,0.75)",
                      background: "rgba(255,77,109,0.1)", border: "1px solid rgba(255,77,109,0.2)",
                      borderRadius: 7, padding: "3px 10px", display: "inline-block",
                      letterSpacing: "0.03em", maxWidth: "100%", overflow: "hidden",
                      textOverflow: "ellipsis", whiteSpace: "nowrap",
                    }}>
                      👤 {name}
                    </div>
                  ) : !occupied ? (
                    <div style={{ fontSize: 10, color: "rgba(255,255,255,0.22)", marginTop: 3, letterSpacing: "0.1em" }}>AVAILABLE</div>
                  ) : null}
                </div>

                {/* Action hint */}
                <div style={{ fontSize: 10, color: "rgba(255,255,255,0.2)", letterSpacing: "0.05em", flexShrink: 0 }}>
                  {occupied ? "タップで解放" : "タップして使用"}
                </div>

                {isAnim && (
                  <div style={{
                    position: "absolute", inset: 0,
                    background: `radial-gradient(circle at 50% 50%, ${occupied ? "rgba(255,77,109,0.1)" : "rgba(0,229,255,0.1)"}, transparent 70%)`,
                    borderRadius: 18, animation: "fadeOut 0.4s ease forwards",
                  }} />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Footer */}
      <div style={{ marginTop: 26, textAlign: "center", position: "relative", zIndex: 1 }}>
        {lastUpdated && (
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.2)", letterSpacing: "0.06em" }}>
            最終更新: {formatTime(lastUpdated)}
          </div>
        )}
        <div style={{ fontSize: 10, color: "rgba(255,255,255,0.13)", marginTop: 3, letterSpacing: "0.05em" }}>
          5秒ごとに自動更新 · 全員で状況共有
        </div>
      </div>

      {modal && <NameModal spotLabel={modal} onConfirm={handleNameConfirm} onCancel={() => setModal(null)} />}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500;700&display=swap');
        * { box-sizing: border-box; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes fadeOut { from{opacity:1} to{opacity:0} }
        button:hover { filter: brightness(1.12); }
        input::placeholder { color: rgba(255,255,255,0.2); }
        input:focus { border-color: rgba(0,229,255,0.5) !important; }
      `}</style>
    </div>
  );
}
