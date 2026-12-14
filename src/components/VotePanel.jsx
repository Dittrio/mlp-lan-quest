import { useState } from "react";

/**
 * VotePanel (MJ side) — launch a team vote, watch the live tally, and close it.
 * Players vote from their screens; majority wins. On a tie the MJ decides.
 */
export function VotePanel({ vote, voteTally, voteCount, totalVoters, onStart, onClose }) {
  const [question, setQuestion] = useState("");
  const [preset, setPreset] = useState("");

  const PRESETS = [
    "Meilleur Héraut ? (proclamation)",
    "Meilleur Barde ? (poème)",
    "Meilleur Roleplay du moment",
    "Meilleure mise en scène de kill",
  ];

  if (!vote) {
    return (
      <div style={{ background:"#12121c", border:"1px solid #3a2a4a", borderRadius:10, padding:"10px 12px", marginBottom:12 }}>
        <div style={{ fontSize:10, fontWeight:700, color:"#a080c0", textTransform:"uppercase", letterSpacing:1, marginBottom:8 }}>🗳️ Lancer un vote</div>
        <select value={preset} onChange={e => { setPreset(e.target.value); setQuestion(e.target.value); }}
          style={{ width:"100%", background:"#111", border:"1px solid #444", color:"#fff", borderRadius:6, padding:"5px 8px", fontSize:12, marginBottom:6 }}>
          <option value="">— Question prédéfinie —</option>
          {PRESETS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <input value={question} onChange={e => setQuestion(e.target.value)} placeholder="…ou saisir une question"
          style={{ width:"100%", background:"#0d0d14", border:"1px solid #3a3a5a", color:"#fff", borderRadius:6, padding:"7px 10px", fontSize:12, marginBottom:6, boxSizing:"border-box" }} />
        <button onClick={() => { onStart(question); setQuestion(""); setPreset(""); }}
          style={{ width:"100%", background:"#3a2a4a", color:"#d0b0f0", border:"none", borderRadius:8, padding:"8px", fontSize:12, fontWeight:700, cursor:"pointer" }}>
          Lancer le vote (les joueurs votent)
        </button>
      </div>
    );
  }

  const sorted = [...vote.options].sort((a, b) => (voteTally[b.id] || 0) - (voteTally[a.id] || 0));
  const maxVotes = Math.max(0, ...vote.options.map(o => voteTally[o.id] || 0));

  return (
    <div style={{ background:"#1a1226", border:"1px solid #6a4a8a", borderRadius:10, padding:"10px 12px", marginBottom:12 }}>
      <div style={{ fontSize:10, fontWeight:700, color:"#c0a0e0", textTransform:"uppercase", letterSpacing:1, marginBottom:4 }}>🗳️ Vote en cours</div>
      <div style={{ fontSize:13, fontWeight:700, color:"#e0c0ff", marginBottom:2 }}>{vote.question}</div>
      <div style={{ fontSize:10, color:"#888", marginBottom:8 }}>{voteCount} / {totalVoters} votes exprimés</div>
      <div style={{ display:"flex", flexDirection:"column", gap:4, marginBottom:10 }}>
        {sorted.map(o => {
          const n = voteTally[o.id] || 0;
          const pct = totalVoters ? (n / totalVoters) * 100 : 0;
          const leading = n > 0 && n === maxVotes;
          return (
            <div key={o.id} style={{ position:"relative", padding:"5px 8px", background:"#0d0d14", borderRadius:6, overflow:"hidden", border:`1px solid ${leading ? o.color : "#2a2a3a"}` }}>
              <div style={{ position:"absolute", inset:0, width:`${pct}%`, background:`${o.color}22`, transition:"width 0.4s ease" }} />
              <div style={{ position:"relative", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <span style={{ fontSize:12, color:o.color, fontWeight: leading ? 700 : 400 }}>{o.label}</span>
                <span style={{ fontSize:12, color:"#ddd", fontWeight:700 }}>{n}{leading ? " 👑" : ""}</span>
              </div>
            </div>
          );
        })}
      </div>
      <button onClick={onClose}
        style={{ width:"100%", background:"#2a3a2a", color:"#a0e0a0", border:"none", borderRadius:8, padding:"8px", fontSize:12, fontWeight:700, cursor:"pointer" }}>
        Clôturer le vote
      </button>
    </div>
  );
}
