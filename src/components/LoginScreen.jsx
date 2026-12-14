import { useState } from "react";
import { Btn } from "./UIPrimitives.jsx";
import { MJ_PASSWORD } from "../data/config.js";
export function LoginScreen({ onSuccess }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState(false);
  const attempt = () => { if (pw === MJ_PASSWORD) { setErr(false); onSuccess(); } else { setErr(true); setPw(""); } };
  return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", minHeight:"100vh", background:"#0d0d14" }}>
      <div style={{ background:"#1a1a2e", border:"1px solid #3a3a6a", borderRadius:14, padding:"32px 28px", minWidth:300, textAlign:"center" }}>
        <div style={{ fontSize:32, marginBottom:8 }}>🔒</div>
        <div style={{ fontWeight:700, color:"#c0a0ff", fontSize:16, marginBottom:4 }}>Vue Maître du Jeu</div>
        <div style={{ color:"#888", fontSize:12, marginBottom:20 }}>Accès restreint</div>
        <input type="password" value={pw} onChange={e => setPw(e.target.value)} onKeyDown={e => e.key === "Enter" && attempt()}
          placeholder="Mot de passe…"
          style={{ width:"100%", background:"#111", border:`1px solid ${err?"#c03030":"#444"}`, color:"#fff", borderRadius:8, padding:"8px 12px", fontSize:14, marginBottom:8, boxSizing:"border-box" }} />
        {err && <div style={{ color:"#f44", fontSize:12, marginBottom:8 }}>Mot de passe incorrect.</div>}
        <Btn onClick={attempt} color="#4040a0" textColor="#e0e0ff">Entrer</Btn>
      </div>
    </div>
  );
}
