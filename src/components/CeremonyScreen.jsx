import { useState } from "react";

export function CeremonyScreen({ players, teams, tiamatKillerTeam, rpWinnerTeam, setRpWinnerTeam, onClose, isMJ }) {
  const [slide, setSlide] = useState(0);
  const sortedTeams = [...teams].sort((a,b) => b.glory - a.glory);
  const winner = sortedTeams[0];
  const getTeam = id => teams.find(t => t.id === id);
  const pdet = p => p ? getTeam(p.teamId)?.name || "" : "";

  const boucher   = [...players].sort((a,b) => b.kills - a.kills)[0];
  const traitre   = [...players].filter(p => p.pvpAttacks > 0).sort((a,b) => b.pvpAttacks - a.pvpAttacks)[0];
  const sniper    = [...players].sort((a,b) => b.coupDeGrace - a.coupDeGrace)[0];
  const ks        = [...players].sort((a,b) => b.ksCount - a.ksCount)[0];
  const maisJoue  = [...players].sort((a,b) => b.voidCount - a.voidCount)[0];
  const accro     = [...players].sort((a,b) => (b.itemsOwned?.length||0) - (a.itemsOwned?.length||0))[0];
  const survivant = [...players].filter(p => !p.wasZero && p.glory > 0).sort((a,b) => a.glory - b.glory)[0];
  const tiamatTeam = teams.find(t => t.id === tiamatKillerTeam);
  const rpTeam    = teams.find(t => t.id === rpWinnerTeam);

  const awards = [
    { icon:"🎒", title:"Accro au Butin", subtitle:"Le plus d'objets accumulés", value: accro && (accro.itemsOwned?.length||0) > 0 ? accro.name : "Personne", detail: accro && (accro.itemsOwned?.length||0) > 0 ? `${accro.itemsOwned.length} objets · ${pdet(accro)}` : "", color:"#a78bfa" },
    { icon:"💨", title:"Mais joue !", subtitle:"Le plus d'attaques dans le vide", value: maisJoue && maisJoue.voidCount > 0 ? maisJoue.name : "Personne", detail: maisJoue && maisJoue.voidCount > 0 ? `${maisJoue.voidCount} dans le vide · ${pdet(maisJoue)}` : "", color:"#94a3b8" },
    { icon:"🎯", title:"Sniper", subtitle:"Le plus de coups de grâce", value: sniper && sniper.coupDeGrace > 0 ? sniper.name : "Personne", detail: sniper && sniper.coupDeGrace > 0 ? `${sniper.coupDeGrace} coups de grâce · ${pdet(sniper)}` : "", color:"#34d399" },
    { icon:"🏅", title:"KS !!", subtitle:"Le plus de kills volés", value: ks && ks.ksCount > 0 ? ks.name : "Personne", detail: ks && ks.ksCount > 0 ? `${ks.ksCount} kills volés · ${pdet(ks)}` : "", color:"#fb923c" },
    { icon:"⚡", title:"Survivant", subtitle:"Moins de gloire sans jamais tomber à 0", value: survivant ? survivant.name : "Personne", detail: survivant ? `✦ ${survivant.glory} gloire · ${pdet(survivant)}` : "", color:"#38bdf8" },
    { icon:"🗡️", title:"Traître", subtitle:"Le plus de trahisons", value: traitre ? traitre.name : "Personne", detail: traitre ? `${traitre.pvpAttacks} trahisons · ${pdet(traitre)}` : "", color:"#e040fb" },
    { icon:"💀", title:"Boucher", subtitle:"Le plus de monstres tués", value: boucher && boucher.kills > 0 ? boucher.name : "Personne", detail: boucher && boucher.kills > 0 ? `${boucher.kills} kills · ${pdet(boucher)}` : "", color:"#f44336" },
    { icon:"🐉", title:"Pourfendeur de Tiamat", subtitle:"Coup fatal à Tiamat", value: tiamatTeam ? tiamatTeam.name : "Tiamat survit…", detail: tiamatTeam ? `✦ ${tiamatTeam.glory} gloire` : "", color: tiamatTeam?.color || "#ff7043" },
    { icon:"🎭", title:"Meilleur Roleplay", subtitle:"Vote du public", value: rpTeam ? rpTeam.name : "Vote en cours…", detail: rpTeam ? `✦ ${rpTeam.glory} gloire` : "", color: rpTeam?.color || "#aaa", isVote:true },
    { icon:"🏆", title:"Vainqueur", subtitle:"Le plus de gloire", value: winner ? winner.name : "—", detail: winner ? `✦ ${winner.glory} gloire` : "", color: winner?.color || "#ffd700", big:true },
    { icon:"📊", title:"Récap final", subtitle:"Classement complet", isRecap:true, color:"#a0a0ff" },
  ];

  const total = awards.length;
  const a = awards[slide];
  const isLast = slide === total - 1;

  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.95)", zIndex:1000, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"20px 16px" }}>
      <div style={{ textAlign:"center", marginBottom:24 }}>
        <div style={{ fontSize:13, color:"#555", letterSpacing:3, textTransform:"uppercase" }}>LAN Quest — Cérémonie de fin</div>
        <div style={{ display:"flex", gap:5, justifyContent:"center", marginTop:8 }}>
          {awards.map((_, i) => <div key={i} onClick={() => setSlide(i)} style={{ width: i===slide?20:6, height:6, borderRadius:3, background: i===slide?"#ffd700":i<slide?"#555":"#2a2a2a", cursor:"pointer", transition:"all 0.3s" }} />)}
        </div>
      </div>
      <div style={{ width:"100%", maxWidth:540, minHeight:320, display:"flex", flexDirection:"column" }}>
        {a.isRecap ? (
          <div style={{ background:"#0d0d14", border:"1px solid #2a2a4a", borderRadius:16, padding:"24px 28px", flex:1 }}>
            <div style={{ fontSize:11, fontWeight:700, color:"#666", textTransform:"uppercase", letterSpacing:2, marginBottom:16, textAlign:"center" }}>📊 Classement Final</div>
            {sortedTeams.map((t, idx) => {
              const medals = ["🥇","🥈","🥉","4️⃣","5️⃣","6️⃣"];
              const teamPlayers = players.filter(p => p.teamId === t.id).sort((a,b) => b.kills - a.kills);
              return (
                <div key={t.id} style={{ padding:"10px 0", borderBottom: idx < sortedTeams.length-1 ? "1px solid #1a1a2a" : "none" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                    <div style={{ fontSize:22, width:30 }}>{medals[idx]}</div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontWeight:700, color:t.color, fontSize:15 }}>{t.name}</div>
                      <div style={{ fontSize:11, color:"#555", marginTop:2 }}>{teamPlayers.map(p => `${p.name} (${p.kills}⚔ ${p.glory}✦)`).join(" · ")}</div>
                    </div>
                    <div style={{ fontSize:22, fontWeight:700, color:"#ffd700" }}>✦{t.glory}</div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ background: a.big ? "linear-gradient(135deg,#1a1500,#2a2000)" : "#111", border:`2px solid ${a.color}${a.big?"":"88"}`, borderRadius:16, padding:"36px 32px", flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", textAlign:"center", boxShadow:`0 0 60px ${a.color}22` }}>
            <div style={{ fontSize: a.big ? 64 : 52, marginBottom:16 }}>{a.icon}</div>
            <div style={{ fontSize:10, color:"#666", textTransform:"uppercase", letterSpacing:3, marginBottom:8 }}>{a.title}</div>
            <div style={{ fontSize: a.big ? 32 : 26, fontWeight:700, color:a.color, marginBottom:8, lineHeight:1.2 }}>{a.value}</div>
            {a.detail && <div style={{ fontSize:14, color:"#aaa", marginBottom:6 }}>{a.detail}</div>}
            <div style={{ fontSize:12, color:"#444", fontStyle:"italic", marginTop:4 }}>{a.subtitle}</div>
            {a.isVote && isMJ && (
              <div style={{ marginTop:16, display:"flex", gap:6, flexWrap:"wrap", justifyContent:"center" }}>
                {teams.map(t => <button key={t.id} onClick={() => setRpWinnerTeam(t.id)} style={{ background: rpWinnerTeam===t.id ? t.color+"44" : "#1a1a1a", color: rpWinnerTeam===t.id ? t.color : "#888", border:`1px solid ${rpWinnerTeam===t.id ? t.color : "#333"}`, borderRadius:8, padding:"5px 14px", fontSize:12, cursor:"pointer", fontWeight:600 }}>{t.name}</button>)}
              </div>
            )}
          </div>
        )}
      </div>
      <div style={{ display:"flex", alignItems:"center", gap:16, marginTop:24 }}>
        <button onClick={() => setSlide(s => Math.max(0, s-1))} disabled={slide===0} style={{ background: slide===0?"#111":"#1a1a2e", color: slide===0?"#333":"#a0a0ff", border:`1px solid ${slide===0?"#222":"#4040a0"}`, borderRadius:10, padding:"10px 24px", fontSize:18, cursor:slide===0?"default":"pointer" }}>←</button>
        <div style={{ fontSize:12, color:"#555", minWidth:80, textAlign:"center" }}>{slide+1} / {total}</div>
        {isLast
          ? <button onClick={onClose} style={{ background:"#1a1a2e", color:"#a0a0ff", border:"1px solid #4040a0", borderRadius:10, padding:"10px 24px", fontSize:13, cursor:"pointer", fontWeight:600 }}>Fermer ✕</button>
          : <button onClick={() => setSlide(s => Math.min(total-1, s+1))} style={{ background:"#1a1a2e", color:"#a0a0ff", border:"1px solid #4040a0", borderRadius:10, padding:"10px 24px", fontSize:18, cursor:"pointer" }}>→</button>}
      </div>
    </div>
  );
}
