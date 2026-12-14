import { useState, useEffect, useRef } from "react";
import { connectSocket } from "../lib/network.js";
import { ElementalTorches } from "./ElementalTorches.jsx";

const hpColor = pct => pct > 0.6 ? "#4caf50" : pct > 0.3 ? "#ff9800" : "#f44336";

/**
 * PublicView (URL: /tv) — a large, read-only display meant to be projected on a
 * television. Shows the board, the team ranking, the current event, and kills.
 * It connects as a player (sanitized state) so it never leaks secret PvP targets.
 */
export function PublicView() {
  const [shared, setShared] = useState(null);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    const socket = connectSocket();
    socketRef.current = socket;
    socket.on("connect", () => { setConnected(true); socket.emit("role:tv"); });
    socket.on("disconnect", () => setConnected(false));
    socket.on("state:full", (s) => setShared(s));
    return () => socket.close();
  }, []);

  const game = shared?.game;

  if (!connected || !game) {
    return (
      <div style={{ minHeight:"100vh", background:"#0d0d14", color:"#c9a227", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", fontFamily:"Georgia, serif" }}>
        <div style={{ fontSize:80, marginBottom:20 }}>⚔️</div>
        <div style={{ fontSize:32, fontWeight:800, letterSpacing:3 }}>LAN QUEST</div>
        <div style={{ fontSize:16, color:"#666", marginTop:12 }}>{connected ? "En attente du Maître du Jeu…" : "Connexion…"}</div>
      </div>
    );
  }

  const monsters = game.monsters || [];
  const teams = [...(game.teams || [])].sort((a, b) => (b.glory ?? 0) - (a.glory ?? 0));
  const players = game.players || [];
  const event = game.currentEvent;
  const aliveMonsters = monsters.filter(m => m.hp === null || m.hp > 0);
  const publicLogs = game.publicLogs || [];
  const medals = ["🥇","🥈","🥉","4️⃣","5️⃣","6️⃣"];

  return (
    <div style={{ minHeight:"100vh", background:"radial-gradient(ellipse at top, #16121f, #0d0d14)", color:"#e0e0ff", fontFamily:"Georgia, serif", padding:"32px 40px" }}>
      {/* Header */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:28 }}>
        <div style={{ fontSize:38, fontWeight:800, color:"#c9a227", letterSpacing:3 }}>⚔️ LAN QUEST</div>
        <div style={{ textAlign:"right" }}>
          <div style={{ fontSize:22, color:"#a0a0ff", fontWeight:700 }}>Phase {game.phase + 1} · Tour {game.tour}</div>
        </div>
      </div>

      {/* Public unmasking banner — a traitor exposed at level 3, shown on the TV */}
      {game.lastTurnRecap?.publicUnmask?.length > 0 && (
        <div style={{ marginBottom:28, padding:"22px 30px", background:"linear-gradient(135deg,#2a0d12,#3a1018)", border:"3px solid #9a2535", borderRadius:16, textAlign:"center" }}>
          <div style={{ fontSize:16, color:"#e09098", textTransform:"uppercase", letterSpacing:4, marginBottom:8 }}>⚖️ Trahison démasquée</div>
          {game.lastTurnRecap.publicUnmask.map((u, i) => (
            <div key={i} style={{ marginBottom: i < game.lastTurnRecap.publicUnmask.length-1 ? 12 : 0 }}>
              <div style={{ fontSize:18, color:"#e0b0b8", fontStyle:"italic", marginBottom:6 }}>« Le coupable a été trouvé. »</div>
              <div style={{ fontSize:34, fontWeight:900, color:"#ff5060" }}>
                🗡️ <span style={{ color: u.teamColor }}>{u.traitorName}</span> est un traître !
              </div>
              <div style={{ fontSize:16, color:"#c08088", marginTop:6 }}>Sa félonie lui coûte 5 gloire.</div>
            </div>
          ))}
        </div>
      )}

      {/* Vote banner (when a vote is active) */}
      {game.vote && (() => {
        const tally = {};
        Object.values(shared.votes || {}).forEach(opt => { if (opt) tally[opt] = (tally[opt] || 0) + 1; });
        const maxV = Math.max(0, ...game.vote.options.map(o => tally[o.id] || 0));
        const sorted = [...game.vote.options].sort((a, b) => (tally[b.id] || 0) - (tally[a.id] || 0));
        const totalVoters = players.length;
        return (
          <div style={{ marginBottom:28, padding:"20px 28px", background:"linear-gradient(135deg,#1f1428,#2a1a35)", border:"2px solid #8a5aaa", borderRadius:16 }}>
            <div style={{ textAlign:"center", marginBottom:14 }}>
              <div style={{ fontSize:16, color:"#c0a0e0", textTransform:"uppercase", letterSpacing:3 }}>🗳️ Vote des gorilles</div>
              <div style={{ fontSize:28, fontWeight:800, color:"#e0c0ff", marginTop:4 }}>{game.vote.question}</div>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(180px, 1fr))", gap:10 }}>
              {sorted.map(o => {
                const n = tally[o.id] || 0;
                const pct = totalVoters ? (n / totalVoters) * 100 : 0;
                const leading = n > 0 && n === maxV;
                return (
                  <div key={o.id} style={{ position:"relative", padding:"12px 16px", background:"#0d0d14", borderRadius:10, overflow:"hidden", border:`2px solid ${leading ? o.color : "#2a2a3a"}` }}>
                    <div style={{ position:"absolute", inset:0, width:`${pct}%`, background:`${o.color}33`, transition:"width 0.5s ease" }} />
                    <div style={{ position:"relative", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                      <span style={{ fontSize:18, color:o.color, fontWeight: leading ? 800 : 600 }}>{o.label}</span>
                      <span style={{ fontSize:20, color:"#fff", fontWeight:800 }}>{n}{leading ? " 👑" : ""}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Event banner */}
      {event && (
        <div style={{ marginBottom:28, padding:"16px 26px", background:"linear-gradient(135deg,#1f1428,#2a1a35)", border:"2px solid #6a3a8a", borderRadius:16, textAlign:"center" }}>
          <div style={{ fontSize:26, fontWeight:800, color:"#e0a0ff" }}>{event.icon} {event.name}</div>
          <div style={{ fontSize:16, color:"#c0b0d0", marginTop:4 }}>{event.desc}</div>
        </div>
      )}

      <div style={{ display:"grid", gridTemplateColumns:"1.6fr 1fr", gap:32 }}>
        {/* Monsters */}
        <div>
          {game.phase === 5 && <ElementalTorches monsters={monsters} />}
          <div style={{ fontSize:14, fontWeight:700, color:"#666", textTransform:"uppercase", letterSpacing:3, marginBottom:16 }}>Le champ de bataille</div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(200px, 1fr))", gap:14 }}>
            {aliveMonsters.map(m => {
              const pct = m.maxHp ? (m.hp || 0) / m.maxHp : 0;
              const hidden = m.hp === null;
              return (
                <div key={m.id} style={{ padding:"16px", background:"#1a1a26", border:`2px solid ${m.isBoss ? "#8a5030" : "#3a3a4a"}`, borderRadius:14, boxShadow: m.isBoss ? "0 0 24px #8a503033" : "none" }}>
                  <div style={{ fontSize:18, fontWeight:700, color: m.isBoss ? "#ffb060" : "#ddd", marginBottom:8 }}>
                    {m.isBoss ? "👑 " : ""}{m.name}
                    {game.bountyMonsterId === m.id && <span style={{ marginLeft:8, fontSize:13, color:"#1a1408", background:"#d0b040", borderRadius:5, padding:"2px 7px", fontWeight:800 }}>💰 PRIME +3</span>}
                  </div>
                  {hidden ? (
                    <div style={{ fontSize:14, color:"#888" }}>PV : ???</div>
                  ) : (
                    <>
                      <div style={{ fontSize:15, color:"#aaa", marginBottom:6 }}>{m.hp} / {m.maxHp} PV</div>
                      <div style={{ height:10, background:"#0d0d14", borderRadius:5, overflow:"hidden" }}>
                        <div style={{ width:`${pct*100}%`, height:"100%", background: hpColor(pct), transition:"width 0.5s ease" }} />
                      </div>
                      {!m.isTrap && (typeof m.glory === "number" && m.glory > 0 || (m.reward && m.reward !== "—" && m.reward !== "")) && (
                        <div style={{ fontSize:13, color:"#889", marginTop:8, display:"flex", gap:12, flexWrap:"wrap" }}>
                          {typeof m.glory === "number" && m.glory > 0 && <span style={{ color:"#c9a227" }}>✦ +{m.glory}</span>}
                          {m.reward && m.reward !== "—" && m.reward !== "" && <span>🎁 {m.reward}</span>}
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
            {aliveMonsters.length === 0 && <div style={{ fontSize:18, color:"#666", padding:20 }}>Le champ de bataille est calme…</div>}
          </div>

          {/* Public journal — below the monsters */}
          {publicLogs.length > 0 && (
            <div style={{ marginTop:28 }}>
              <div style={{ fontSize:14, fontWeight:700, color:"#666", textTransform:"uppercase", letterSpacing:3, marginBottom:12 }}>Chronique du royaume</div>
              <div style={{ background:"#0d0d14", border:"1px solid #22222e", borderRadius:12, padding:"12px 16px", maxHeight:320, overflowY:"auto" }}>
                {publicLogs.map((l, i) => (
                  <div key={i} style={{ fontSize:13, color: i === 0 ? "#c9b060" : "#8a8a95", padding:"3px 0", borderBottom: i < publicLogs.length-1 ? "1px solid #17171f" : "none", lineHeight:1.4 }}>
                    {l}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Team ranking */}
        <div>
          <div style={{ fontSize:14, fontWeight:700, color:"#666", textTransform:"uppercase", letterSpacing:3, marginBottom:16 }}>Les compagnies</div>
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {teams.map((t, idx) => {
              const teamPlayers = players.filter(p => p.teamId === t.id);
              const itemCount = teamPlayers.reduce((n, p) => n + (p.itemsOwned?.length || 0), 0);
              return (
                <div key={t.id} style={{ padding:"14px 18px", background: idx === 0 ? "linear-gradient(135deg,#1f1a08,#2a2210)" : "#15151f", border:`2px solid ${idx === 0 ? "#c9a227" : t.color + "66"}`, borderRadius:14 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                      <span style={{ fontSize:24 }}>{medals[idx]}</span>
                      <span style={{ fontSize:20, fontWeight:800, color:t.color }}>{t.name}</span>
                    </div>
                    <div style={{ display:"flex", alignItems:"center", gap:14 }}>
                      {itemCount > 0 && <span title="Objets en réserve" style={{ fontSize:17, color:"#b0a080" }}>🎒 {itemCount}</span>}
                      <span style={{ fontSize:26, fontWeight:800, color:"#ffd700" }}>✦{t.glory ?? 0}</span>
                    </div>
                  </div>
                  <div style={{ fontSize:13, color:"#888", marginTop:6 }}>
                    {teamPlayers.map(p => `${p.name} (✦${p.glory})`).join(" · ")}
                  </div>
                  {t.quest && <div style={{ fontSize:12, color:"#c9a227", marginTop:4 }}>{t.quest.icon} {t.quest.name}</div>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
