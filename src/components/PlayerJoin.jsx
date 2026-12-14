import { useState, useMemo } from "react";
import { TEAMS_RAW, CLASSES } from "../data/config.js";

const GAME_CODE = "GORILLE";
const ALL_PLAYERS = TEAMS_RAW.flatMap(t => t.players.map(name => ({ name, teamId: t.id, teamName: t.name, color: t.color })));
function findTeamOfPlayer(name) { return ALL_PLAYERS.find(p => p.name === name) || null; }

export function PlayerJoin({ onJoin, takenClassIds = [], takenPlayerNames = [] }) {
  const [step, setStep] = useState("code");
  const [codeInput, setCodeInput] = useState("");
  const [codeErr, setCodeErr] = useState(false);
  const [playerName, setPlayerName] = useState("");
  const [classeId, setClasseId] = useState("");
  const team = useMemo(() => findTeamOfPlayer(playerName), [playerName]);
  const availableClasses = CLASSES.filter(c => !takenClassIds.includes(c.id));

  const checkCode = () => {
    if (codeInput.trim().toUpperCase() === GAME_CODE) { setCodeErr(false); setStep("pseudo"); }
    else setCodeErr(true);
  };
  const confirmPseudo = () => { if (playerName) setStep("classe"); };
  const confirmClass = () => { if (classeId && team) onJoin({ playerName, teamId: team.teamId, classeId }); };

  const wrap = { display:"flex", alignItems:"center", justifyContent:"center", minHeight:"100vh", background:"#0d0d14", padding:"20px 16px" };
  const card = { background:"#15151f", border:"1px solid #2a2a45", borderRadius:16, padding:"32px 26px", width:"100%", maxWidth:380, textAlign:"center" };
  const input = { width:"100%", background:"#0d0d14", border:"1px solid #3a3a5a", color:"#fff", borderRadius:10, padding:"12px 14px", fontSize:16, marginBottom:12, boxSizing:"border-box", textAlign:"center", letterSpacing:1 };
  const bigBtn = (enabled) => ({ width:"100%", background: enabled ? "#4040a0" : "#1a1a2a", color: enabled ? "#fff" : "#555", border:"none", borderRadius:10, padding:"13px 0", fontSize:15, fontWeight:700, cursor: enabled ? "pointer" : "default", letterSpacing:1 });

  return (
    <div style={wrap}>
      <div style={card}>
        <div style={{ fontSize:40, marginBottom:6 }}>⚔️</div>
        <div style={{ fontSize:20, fontWeight:800, color:"#c9a227", letterSpacing:2, marginBottom:2 }}>LAN QUEST</div>
        <div style={{ fontSize:11, color:"#555", textTransform:"uppercase", letterSpacing:3, marginBottom:24 }}>Rejoindre l'aventure</div>

        {step === "code" && (<>
          <div style={{ fontSize:13, color:"#999", marginBottom:14 }}>Entrez le code de la partie pour franchir les portes du royaume.</div>
          <input style={{ ...input, borderColor: codeErr ? "#c03030" : "#3a3a5a" }} value={codeInput}
            onChange={e => { setCodeInput(e.target.value); setCodeErr(false); }} onKeyDown={e => e.key === "Enter" && checkCode()}
            placeholder="Code de la partie" autoFocus />
          {codeErr && <div style={{ color:"#f66", fontSize:12, marginBottom:10 }}>Ce code n'ouvre aucune porte…</div>}
          <button style={bigBtn(codeInput.trim().length > 0)} onClick={checkCode}>Entrer</button>
        </>)}

        {step === "pseudo" && (<>
          <div style={{ fontSize:13, color:"#999", marginBottom:14 }}>Qui êtes-vous, valeureux combattant ?</div>
          <select style={{ ...input, cursor:"pointer" }} value={playerName} onChange={e => setPlayerName(e.target.value)} autoFocus>
            <option value="">— Choisissez votre nom —</option>
            {ALL_PLAYERS.map(p => {
              const taken = takenPlayerNames.includes(p.name);
              return <option key={p.name} value={p.name} disabled={taken}>{p.name}{taken ? " (déjà connecté)" : ""}</option>;
            })}
          </select>
          {team && <div style={{ fontSize:13, color:team.color, fontWeight:700, marginBottom:14 }}>Compagnie : {team.teamName}</div>}
          <button style={bigBtn(!!playerName)} onClick={confirmPseudo}>Continuer</button>
          <div style={{ marginTop:10 }}><button onClick={() => setStep("code")} style={{ background:"none", border:"none", color:"#555", fontSize:12, cursor:"pointer" }}>← Retour</button></div>
        </>)}

        {step === "classe" && (<>
          <div style={{ fontSize:13, color:"#999", marginBottom:4 }}>Quelle voie allez-vous emprunter ?</div>
          {team && <div style={{ fontSize:12, color:team.color, fontWeight:700, marginBottom:14 }}>{playerName} · {team.teamName}</div>}
          <select style={{ ...input, cursor:"pointer", textAlign:"left" }} value={classeId} onChange={e => setClasseId(e.target.value)} autoFocus>
            <option value="">— Choisissez votre classe —</option>
            {availableClasses.map(c => <option key={c.id} value={c.id} title={c.descriptive}>{c.name}{c.descriptive && c.descriptive !== c.name ? ` (${c.descriptive})` : ""}</option>)}
          </select>
          <button style={bigBtn(!!classeId)} onClick={confirmClass}>Prêter serment ⚔️</button>
          <div style={{ marginTop:10 }}><button onClick={() => setStep("pseudo")} style={{ background:"none", border:"none", color:"#555", fontSize:12, cursor:"pointer" }}>← Retour</button></div>
        </>)}
      </div>
    </div>
  );
}
