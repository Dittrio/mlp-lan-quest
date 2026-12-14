import { PHASE_LORE } from "../data/lore.js";
export function LoreModal({ loreKey, onClose }) {
  const lore = PHASE_LORE[loreKey];
  if (!lore) return null;
  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.92)", zIndex:2000, display:"flex", alignItems:"center", justifyContent:"center", padding:"20px 16px", cursor:"pointer" }}>
      <div onClick={e => e.stopPropagation()} style={{ background: lore.bg, border:`2px solid ${lore.color}88`, borderRadius:18, padding:"36px 32px", maxWidth:620, width:"100%", boxShadow:`0 0 80px ${lore.color}33`, cursor:"default", maxHeight:"85vh", overflowY:"auto" }}>
        <div style={{ textAlign:"center", marginBottom:18 }}>
          <div style={{ fontSize:64, filter:`drop-shadow(0 0 20px ${lore.color}88)`, marginBottom:8 }}>{lore.icon}</div>
          <div style={{ fontSize:10, color:"#555", textTransform:"uppercase", letterSpacing:4, marginBottom:4 }}>Chapitre</div>
          <div style={{ fontSize:24, fontWeight:700, color: lore.color, textShadow:`0 0 20px ${lore.color}66`, letterSpacing:1 }}>{lore.title}</div>
        </div>
        <div style={{ fontFamily:"Georgia, serif", fontSize:15, lineHeight:1.75, color:"#d4d4dc", textAlign:"justify" }}>
          {lore.paragraphs.map((p, i) => <p key={i} style={{ marginBottom: i < lore.paragraphs.length - 1 ? 14 : 0, textIndent:14 }}>{p}</p>)}
        </div>
        <div style={{ textAlign:"center", marginTop:24 }}>
          <button onClick={onClose} style={{ background:`${lore.color}22`, color: lore.color, border:`1px solid ${lore.color}66`, borderRadius:10, padding:"10px 28px", fontSize:13, fontWeight:600, cursor:"pointer", letterSpacing:1 }}>Continuer ✦</button>
        </div>
      </div>
    </div>
  );
}
