/**
 * Podium — top 3 teams on a classic 2nd-1st-3rd podium.
 * Reusable in the MJ view (modal) and the public TV view.
 */
export function Podium({ teams, onClose }) {
  const sorted = [...teams].sort((a, b) => (b.glory ?? 0) - (a.glory ?? 0));
  const [first, second, third] = sorted;

  const step = (team, place, height, medal) => {
    if (!team) return <div style={{ flex:1 }} />;
    const colors = { 1:"#ffd700", 2:"#c0c0c0", 3:"#cd7f32" };
    return (
      <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"flex-end" }}>
        <div style={{ fontSize:40, marginBottom:6 }}>{medal}</div>
        <div style={{ fontSize:18, fontWeight:800, color: team.color, marginBottom:4, textAlign:"center" }}>{team.name}</div>
        <div style={{ fontSize:22, fontWeight:800, color:"#ffd700", marginBottom:10 }}>✦{team.glory ?? 0}</div>
        <div style={{ width:"90%", height, background:`linear-gradient(180deg, ${colors[place]}, ${colors[place]}66)`, borderRadius:"8px 8px 0 0", display:"flex", alignItems:"flex-start", justifyContent:"center", paddingTop:12, boxShadow:`0 0 30px ${colors[place]}44` }}>
          <span style={{ fontSize:48, fontWeight:900, color:"#0d0d14" }}>{place}</span>
        </div>
      </div>
    );
  };

  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.94)", zIndex:1500, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"40px 20px", cursor: onClose ? "pointer" : "default" }}>
      <div onClick={e => e.stopPropagation()} style={{ cursor:"default", width:"100%", maxWidth:700 }}>
        <div style={{ textAlign:"center", marginBottom:40 }}>
          <div style={{ fontSize:14, color:"#666", letterSpacing:4, textTransform:"uppercase" }}>Podium</div>
          <div style={{ fontSize:32, fontWeight:800, color:"#c9a227", marginTop:4 }}>Les compagnies de tête</div>
        </div>
        <div style={{ display:"flex", alignItems:"flex-end", gap:16, height:340 }}>
          {step(second, 2, 160, "🥈")}
          {step(first, 1, 240, "🥇")}
          {step(third, 3, 110, "🥉")}
        </div>
        {onClose && (
          <div style={{ textAlign:"center", marginTop:30 }}>
            <button onClick={onClose} style={{ background:"#1a1a2e", color:"#a0a0ff", border:"1px solid #4040a0", borderRadius:10, padding:"10px 28px", fontSize:14, cursor:"pointer", fontWeight:600 }}>Fermer ✕</button>
          </div>
        )}
      </div>
    </div>
  );
}
