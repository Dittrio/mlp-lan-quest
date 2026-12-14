import { useEffect, useState } from "react";
export function KillFeed({ recap }) {
  const [shown, setShown] = useState(null);
  const [lastTour, setLastTour] = useState(null);
  useEffect(() => {
    if (!recap || recap.tour === lastTour) return;
    if (!recap.kills || recap.kills.length === 0) { setLastTour(recap.tour); return; }
    setLastTour(recap.tour);
    setShown(recap);
    const timer = setTimeout(() => setShown(null), 3500);
    return () => clearTimeout(timer);
  }, [recap, lastTour]);
  if (!shown) return null;
  const hasBoss = shown.kills.some(k => k.isBoss);
  return (
    <div style={{ position:"fixed", top:0, left:0, right:0, zIndex:500, display:"flex", flexDirection:"column", alignItems:"center", pointerEvents:"none", paddingTop:"12vh" }}>
      <div style={{ animation: hasBoss ? "kill-boss-in 0.6s cubic-bezier(.2,1.4,.4,1)" : "kill-pop-in 0.4s cubic-bezier(.2,1.4,.4,1)", background: hasBoss ? "linear-gradient(135deg,#3a0808,#1a0404)" : "rgba(20,10,10,0.92)", border:`2px solid ${hasBoss ? "#ff5030" : "#a04030"}`, borderRadius:16, padding: hasBoss ? "24px 40px" : "16px 30px", boxShadow: hasBoss ? "0 0 60px #ff303066, 0 0 100px #ff000033" : "0 0 30px #a0303044", textAlign:"center", maxWidth:"90vw" }}>
        {hasBoss && <div style={{ fontSize:12, color:"#ff8060", letterSpacing:4, textTransform:"uppercase", marginBottom:6, animation:"kill-text-glow 1s ease-in-out infinite alternate" }}>⚔️ Boss vaincu ⚔️</div>}
        {shown.kills.map((k, i) => (
          <div key={i} style={{ fontSize: k.isBoss ? 26 : 18, fontWeight:800, color: k.isBoss ? "#ffb040" : "#ff9060", padding:"3px 0", lineHeight:1.3, textShadow: k.isBoss ? "0 0 20px #ff803088" : "none" }}>
            <span style={{ display:"inline-block", animation:"kill-sword 0.5s ease" }}>💀</span>{" "}
            <span style={{ color:"#fff" }}>{k.killerName}</span>
            <span style={{ color:"#888", fontWeight:400, fontSize: k.isBoss ? 18 : 14 }}> a vaincu </span>{k.monsterName}
          </div>
        ))}
      </div>
    </div>
  );
}
