const TORCH_DEFS = [
  { id:"e_feu", name:"Feu", color:"#ff6030" },
  { id:"e_eau", name:"Eau", color:"#30a0ff" },
  { id:"e_air", name:"Air", color:"#e0e0e0" },
  { id:"e_roche", name:"Roche", color:"#a07050" },
];
export function ElementalTorches({ monsters }) {
  const torches = TORCH_DEFS.map(t => {
    const monster = monsters.find(m => m.id === t.id);
    return { ...t, lit: monster && monster.hp === 0 };
  });
  const litCount = torches.filter(t => t.lit).length;
  return (
    <div style={{ marginBottom:14, padding:"12px 16px", background:"linear-gradient(135deg,#0a0a1a,#10102a)", border:"1px solid #3a3a6a", borderRadius:12 }}>
      <div style={{ fontSize:10, fontWeight:700, color:"#666", textTransform:"uppercase", letterSpacing:2, marginBottom:10, textAlign:"center" }}>Autel des éléments — {litCount} / 4 flammes</div>
      <div style={{ display:"flex", justifyContent:"space-around", alignItems:"flex-end", gap:12 }}>
        {torches.map(t => (
          <div key={t.id} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:4, transition:"all 0.6s ease", opacity: t.lit ? 1 : 0.4 }}>
            <div style={{ fontSize:32, filter: t.lit ? `drop-shadow(0 0 14px ${t.color})` : "grayscale(100%) brightness(0.5)", transition:"all 0.6s ease", animation: t.lit ? "flame-flicker 1.5s ease-in-out infinite alternate" : "none" }}>{t.lit ? "🔥" : "🕯️"}</div>
            <div style={{ width:30, height:6, background: t.lit ? `linear-gradient(180deg, ${t.color}aa, ${t.color}33)` : "#222", borderRadius:2, boxShadow: t.lit ? `0 0 10px ${t.color}` : "none", transition:"all 0.6s ease" }} />
            <div style={{ fontSize:10, color: t.lit ? t.color : "#555", fontWeight:600, marginTop:2, textTransform:"uppercase", letterSpacing:1 }}>{t.name}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
