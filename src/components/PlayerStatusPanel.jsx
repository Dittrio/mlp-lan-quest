import { TEAMS_RAW, CLASSES } from "../data/config.js";
const className = id => CLASSES.find(c => c.id === id)?.name || "—";

export function PlayerStatusPanel({ lobby = {}, players = [], actionQueue = [], teams = [] }) {
  const lobbyByName = {};
  Object.values(lobby).forEach(e => { lobbyByName[e.playerName] = e; });
  const validatedIds = new Set(actionQueue.map(a => a.playerId));
  const teamById = id => teams.find(t => t.id === id) || TEAMS_RAW.find(t => t.id === id);
  const totalPlayers = TEAMS_RAW.reduce((n, t) => n + t.players.length, 0);
  const onlineCount = Object.values(lobby).filter(e => e.online).length;
  const validatedCount = players.filter(p => validatedIds.has(p.id)).length;

  return (
    <div style={{ background:"#12121c", border:"1px solid #2a2a45", borderRadius:10, padding:"12px 14px", marginBottom:12 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
        <div style={{ fontSize:11, fontWeight:700, color:"#888", textTransform:"uppercase", letterSpacing:1 }}>Statut des joueurs</div>
        <div style={{ fontSize:11, color:"#aaa" }}>
          <span style={{ color:"#6fdf8f" }}>{validatedCount}</span><span style={{ color:"#555" }}> / {totalPlayers} prêts</span>
          <span style={{ color:"#555", margin:"0 6px" }}>·</span>
          <span style={{ color: onlineCount === totalPlayers ? "#6fdf8f" : "#e0b060" }}>{onlineCount}</span><span style={{ color:"#555" }}> en ligne</span>
        </div>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(150px, 1fr))", gap:4 }}>
        {TEAMS_RAW.map(team => {
          const t = teamById(team.id);
          return team.players.map(name => {
            const entry = lobbyByName[name];
            const online = entry?.online;
            const gamePlayer = players.find(p => p.name === name);
            const validated = gamePlayer && validatedIds.has(gamePlayer.id);
            const connected = !!entry;
            return (
              <div key={name} style={{ display:"flex", alignItems:"center", gap:6, padding:"4px 8px", background:"#0d0d14", borderRadius:6, borderLeft:`3px solid ${t?.color || "#444"}`, opacity: connected ? 1 : 0.45 }}>
                <div title={connected ? (online ? "En ligne" : "Déconnecté") : "Pas encore connecté"} style={{ width:8, height:8, borderRadius:"50%", flexShrink:0, background: !connected ? "#444" : online ? "#4caf50" : "#c0504a" }} />
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:11, color:"#ddd", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{name}</div>
                  {entry?.classeId && <div style={{ fontSize:9, color:"#777", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{className(entry.classeId)}</div>}
                </div>
                <div style={{ fontSize:12, flexShrink:0 }} title={validated ? "A validé" : "Pas encore validé"}>{validated ? "✅" : connected ? "⏳" : ""}</div>
              </div>
            );
          });
        })}
      </div>
    </div>
  );
}
