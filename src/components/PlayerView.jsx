import { useState, useMemo } from "react";
import { CLASSES, ITEMS } from "../data/config.js";
import { questProgress } from "../lib/questProgress.js";
import { ElementalTorches } from "./ElementalTorches.jsx";

const className = id => CLASSES.find(c => c.id === id)?.name || "";
const itemIcon = name => ITEMS.find(i => i.name === name)?.icon || "🎁";

export function PlayerView({ game, me, myAction, actions = [], onSubmit, onRetract, vote, myBallot, onVote }) {
  const [selMonster, setSelMonster] = useState(null);
  const [selPvpPlayer, setSelPvpPlayer] = useState(null);
  const [selItems, setSelItems] = useState([]);
  const [selItemTargets, setSelItemTargets] = useState({});
  const [d20Value, setD20Value] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [dismissedRecapTour, setDismissedRecapTour] = useState(null);

  const recap = game.lastTurnRecap;
  const showRecap = recap && recap.tour !== dismissedRecapTour;

  const team = game.teams.find(t => t.id === me.teamId);
  const myTeamPlayers = game.players.filter(p => p.teamId === me.teamId);
  const aliveMonsters = game.monsters.filter(m => m.hp === null || m.hp > 0);
  const event = game.currentEvent;
  const publicLogs = game.publicLogs || [];
  const quest = team?.quest;
  const d20Active = event?.mechanic === "d20";
  const effects = game.activeEffects || [];

  const validatedIds = useMemo(() => new Set(actions.map(a => a.playerId)), [actions]);
  const alreadyValidated = validatedIds.has(me.id) || !!myAction;

  const toggleItem = (name) => {
    setSelItems(prev => prev.includes(name) ? prev.filter(x => x !== name) : [...prev, name]);
    setSelItemTargets(prev => { const n = { ...prev }; delete n[name]; return n; });
  };

  const d20Num = d20Value === "" ? null : Number(d20Value);
  const d20Valid = d20Num != null && d20Num >= 1 && d20Num <= 20;

  const buildAction = () => {
    // Glaçon and Bombe each use their own chosen target (selItemTargets), so a
    // player can freeze/bomb one monster and attack another in the same turn.
    const itemMonsterIds = { ...selItemTargets };
    return {
      playerId: me.id,
      attackMonsterId: selPvpPlayer ? null : selMonster,
      pvpTargetId: selPvpPlayer || null,
      itemIds: selItems,
      itemMonsterIds,
      amstram: false,
      d20: d20Active ? d20Num : null,
    };
  };

  const hasTarget = selMonster || selPvpPlayer || selItems.length > 0;
  const d20Ok = !d20Active || !selMonster || d20Valid;
  // Potion de Rage requires a victim to be chosen before validating.
  const rageOk = !selItems.includes("Potion de Rage") || selItemTargets["Potion de Rage"] != null;
  // Glaçon and Bombe each require their own target monster to be chosen.
  const glaconOk = !selItems.includes("Glaçon") || selItemTargets["Glaçon"] != null;
  const bombeOk = !selItems.includes("Bombe") || selItemTargets["Bombe"] != null;
  const canSubmit = hasTarget && d20Ok && rageOk && glaconOk && bombeOk && !alreadyValidated;

  const submit = () => {
    onSubmit(buildAction());
    setShowConfirm(false);
    setSelMonster(null); setSelPvpPlayer(null); setSelItems([]); setSelItemTargets({}); setD20Value("");
  };

  const page = { minHeight:"100vh", background:"#0d0d14", color:"#e0e0ff", fontFamily:"Georgia, serif", padding:"20px", boxSizing:"border-box" };
  const section = { background:"#15151f", border:"1px solid #262640", borderRadius:12, padding:"14px 16px", marginBottom:14 };
  const sectionTitle = { fontSize:10, fontWeight:700, color:"#666", textTransform:"uppercase", letterSpacing:2, marginBottom:10 };

  const effectLabel = (e) => {
    const mon = game.monsters.find(m => m.id === e.monsterId);
    if (e.type === "bombe") return { icon:"💣", color:"#ff8060", txt:`Bombe sur ${mon?.name || "?"}` };
    if (e.type === "glacon") return { icon:"❄️", color:"#60c0ff", txt:`${mon?.name || "?"} gelé` };
    if (e.type === "rage") { const fm = game.monsters.find(m => m.id === e.forcedMonsterId); return { icon:"🧪", color:"#c080ff", txt:`Rage → ${fm?.name || "?"}` }; }
    return { icon:"✦", color:"#aaa", txt:e.type };
  };

  return (
    <div style={page}>
      {showRecap && (
        <div onClick={() => setDismissedRecapTour(recap.tour)} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.9)", zIndex:200, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
          <div onClick={e => e.stopPropagation()} style={{ background:"#15151f", border:"1px solid #3a3a5a", borderRadius:14, padding:"24px 22px", maxWidth:460, width:"100%", maxHeight:"80vh", overflowY:"auto" }}>
            <div style={{ textAlign:"center", marginBottom:16 }}>
              <div style={{ fontSize:11, color:"#666", textTransform:"uppercase", letterSpacing:2 }}>Fin du tour {recap.tour}</div>
              <div style={{ fontSize:19, fontWeight:700, color:"#c9a227", marginTop:2 }}>Ce qui s'est passé</div>
            </div>
            {/* Public unmasking — a level-3 traitor is exposed to EVERYONE */}
            {recap.publicUnmask?.length > 0 && (
              <div style={{ marginBottom:14 }}>
                {recap.publicUnmask.map((u, i) => (
                  <div key={i} style={{ padding:"14px 16px", background:"#2a1015", border:"2px solid #8a2030", borderRadius:12, textAlign:"center", marginBottom:8 }}>
                    <div style={{ fontSize:12, color:"#c08088", textTransform:"uppercase", letterSpacing:2, marginBottom:4 }}>⚖️ Le traître démasqué</div>
                    <div style={{ fontSize:13, color:"#e0b0b8", fontStyle:"italic", marginBottom:8, lineHeight:1.5 }}>
                      « Le coupable a été trouvé. »
                    </div>
                    <div style={{ fontSize:17, fontWeight:800, color:"#ff6070" }}>
                      🗡️ <span style={{ color: u.teamColor }}>{u.traitorName}</span> est un traître !
                    </div>
                    <div style={{ fontSize:12, color:"#c08088", marginTop:4 }}>Sa félonie lui coûte 5 gloire.</div>
                  </div>
                ))}
              </div>
            )}

            {/* Private betrayal notice — shown only to the victim, exposure grows with the traitor's count */}
            {recap.betrayalNotices && recap.betrayalNotices[me.id] && (() => {
              const notice = recap.betrayalNotices[me.id];
              return (
                <div style={{ marginBottom:14, padding:"12px 14px", background:"#2a1015", border:"1px solid #6a2030", borderRadius:10, textAlign:"center" }}>
                  <div style={{ fontSize:15, fontWeight:700, color:"#ff8090" }}>🗡️ Tu as été trahi{notice.count > 1 ? ` ${notice.count} fois` : ""} !</div>
                  {notice.traitorName ? (
                    <div style={{ fontSize:13, color:"#e0b0b8", marginTop:4 }}>
                      Le coupable est démasqué : <span style={{ color: notice.teamColor, fontWeight:700 }}>{notice.traitorName}</span> !
                    </div>
                  ) : notice.teamClue ? (
                    <div style={{ fontSize:12, color:"#c08088", marginTop:4, fontStyle:"italic", lineHeight:1.5 }}>
                      Un morceau de tissu aux couleurs de <span style={{ color: notice.teamColor, fontWeight:700 }}>{notice.teamClue}</span> a été trouvé sur les lieux…
                    </div>
                  ) : (
                    <div style={{ fontSize:12, color:"#c08088", marginTop:3 }}>
                      Quelqu'un t'a frappé dans le dos — tu perds {3 * notice.count} gloire. Mais qui ?…
                    </div>
                  )}
                </div>
              );
            })()}
            {recap.kills?.length > 0 && (
              <div style={{ marginBottom:14 }}>
                {recap.kills.map((k, i) => <div key={i} style={{ fontSize:14, color:"#ff9060", padding:"3px 0", textAlign:"center" }}>💀 {k.killerName} a vaincu {k.monsterName}</div>)}
              </div>
            )}
            <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
              {recap.logs?.map((l, i) => <div key={i} style={{ fontSize:12, color:"#bbb", lineHeight:1.4, padding:"3px 0", borderBottom:"1px solid #1a1a2a" }}>{l}</div>)}
            </div>
            <button onClick={() => setDismissedRecapTour(recap.tour)} style={{ width:"100%", marginTop:16, background:"#2a3a5a", color:"#c0d0ff", border:"none", borderRadius:10, padding:"12px 0", fontSize:14, fontWeight:700, cursor:"pointer" }}>Continuer ⚔️</button>
          </div>
        </div>
      )}

      {showConfirm && (
        <div onClick={() => setShowConfirm(false)} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.9)", zIndex:100, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
          <div onClick={e => e.stopPropagation()} style={{ background:"#15151f", border:"1px solid #3a3a5a", borderRadius:14, padding:"24px 22px", maxWidth:360, width:"100%", textAlign:"center" }}>
            <div style={{ fontSize:15, fontWeight:700, color:"#e0e0ff", marginBottom:8 }}>Confirmer ton action ?</div>
            <div style={{ fontSize:12, color:"#888", marginBottom:14, lineHeight:1.4 }}>Ton choix reste secret jusqu'à la résolution.</div>
            {d20Active && selMonster && d20Valid && <div style={{ fontSize:13, color:"#c0a060", marginBottom:6 }}>🎲 Dé : {d20Num}</div>}
            {selItems.length > 0 && <div style={{ fontSize:12, color:"#88a0d0", marginBottom:10 }}>Objets : {selItems.map(i => itemIcon(i) + " " + i).join(", ")}</div>}
            <div style={{ display:"flex", gap:8, marginTop:12 }}>
              <button onClick={() => setShowConfirm(false)} style={{ flex:1, background:"#2a2a3a", color:"#999", border:"none", borderRadius:8, padding:"10px 0", fontSize:13, cursor:"pointer" }}>Annuler</button>
              <button onClick={submit} style={{ flex:1, background:"#3a6a3a", color:"#fff", border:"none", borderRadius:8, padding:"10px 0", fontSize:13, fontWeight:700, cursor:"pointer" }}>Valider ⚔️</button>
            </div>
          </div>
        </div>
      )}

      {/* Header (full width) */}
      <div style={{ ...section, borderColor: team?.color || "#262640", display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:10 }}>
        <div>
          <span style={{ fontSize:20, fontWeight:800, color:team?.color }}>{me.name}</span>
          <span style={{ fontSize:13, color:"#999", marginLeft:10 }}>{className(me.classeId)} · {team?.name}</span>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:20 }}>
          <span style={{ fontSize:15, color:"#ffd700" }}>✦ {me.glory} gloire</span>
          <span style={{ fontSize:13, color:"#a0a0ff", fontWeight:700 }}>Tour {game.tour} · Phase {game.phase + 1}</span>
        </div>
      </div>

      {/* Vote card (full width, appears when a vote is active) */}
      {vote && (
        <div style={{ ...section, background:"#1a1226", borderColor:"#6a4a8a" }}>
          <div style={{ textAlign:"center", marginBottom:12 }}>
            <div style={{ fontSize:11, color:"#a080c0", textTransform:"uppercase", letterSpacing:2 }}>🗳️ Vote des gorilles</div>
            <div style={{ fontSize:17, fontWeight:700, color:"#e0c0ff", marginTop:2 }}>{vote.question}</div>
            {myBallot && <div style={{ fontSize:12, color:"#6fdf8f", marginTop:4 }}>✓ Ton vote est enregistré — tu peux le changer</div>}
            {!myBallot && <div style={{ fontSize:12, color:"#c0a060", marginTop:4 }}>Choisis une équipe (pas la tienne !)</div>}
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(140px, 1fr))", gap:8 }}>
            {vote.options.filter(o => o.id !== me.teamId).map(o => {
              const chosen = myBallot === o.id;
              return (
                <button key={o.id} onClick={() => onVote(o.id)}
                  style={{ padding:"12px 8px", background: chosen ? `${o.color}33` : "#0d0d14", border:`2px solid ${chosen ? o.color : "#2a2a3a"}`, borderRadius:10, cursor:"pointer", color: o.color, fontSize:14, fontWeight: chosen ? 800 : 600 }}>
                  {chosen ? "✓ " : ""}{o.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3 columns */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(300px, 1fr))", gap:16, alignItems:"start" }}>

        {/* LEFT: context */}
        <div>
          {game.phase === 5 && <div style={{ marginBottom:14 }}><ElementalTorches monsters={game.monsters} /></div>}
          {event && (
            <div style={{ ...section, background:"#1a1420", borderColor:"#4a3a5a" }}>
              <div style={sectionTitle}>Événement du tour</div>
              <div style={{ fontSize:15, fontWeight:700, color:"#e0a0ff" }}>{event.icon} {event.name}</div>
              <div style={{ fontSize:12, color:"#b0a0c0", marginTop:4, lineHeight:1.5 }}>{event.desc}</div>
            </div>
          )}

          {quest && (
            <div style={section}>
              <div style={sectionTitle}>Quête de la compagnie</div>
              <div style={{ fontSize:15, fontWeight:700, color:"#ffd280" }}>{quest.icon} {quest.name}</div>
              <div style={{ fontSize:12, color:"#999", marginTop:4, lineHeight:1.5 }}>{quest.desc}</div>
              {(() => {
                const prog = questProgress(quest, myTeamPlayers);
                if (!prog) return null;
                const pct = Math.round((prog.current / prog.target) * 100);
                const done = prog.current >= prog.target;
                return (
                  <div style={{ marginTop:10 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, color: done ? "#6fdf8f" : "#aaa", marginBottom:3 }}>
                      <span>{prog.label}</span><span>{prog.current} / {prog.target}{done ? " ✓" : ""}</span>
                    </div>
                    <div style={{ height:7, background:"#0d0d14", borderRadius:4, overflow:"hidden" }}>
                      <div style={{ width:`${pct}%`, height:"100%", background: done ? "#4caf50" : "#c9a227", transition:"width 0.4s ease" }} />
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {(() => {
            // Bombs stay hidden from players (like the rage's secret target):
            // a planted bomb must not reveal its presence or location.
            const visibleEffects = effects.filter(e => e.type !== "bombe");
            if (visibleEffects.length === 0) return null;
            return (
              <div style={section}>
                <div style={sectionTitle}>Effets en cours</div>
                <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
                  {visibleEffects.map((e, i) => {
                    const { icon, color, txt } = effectLabel(e);
                    return <div key={i} style={{ display:"flex", alignItems:"center", gap:8, fontSize:12, color }}><span>{icon}</span><span>{txt}</span></div>;
                  })}
                </div>
              </div>
            );
          })()}
        </div>

        {/* CENTER: action */}
        <div>
          <div style={{ ...section, background: alreadyValidated ? "#0f2015" : "#201510", borderColor: alreadyValidated ? "#2a6a3a" : "#6a4a2a", textAlign:"center" }}>
            {alreadyValidated ? (<>
              <div style={{ fontSize:14, color:"#6fdf8f", fontWeight:700 }}>✓ Action validée</div>
              <div style={{ fontSize:12, color:"#888", marginTop:4 }}>En attente des autres combattants…</div>
              <button onClick={onRetract} style={{ marginTop:10, background:"none", border:"1px solid #444", color:"#999", borderRadius:8, padding:"6px 16px", fontSize:12, cursor:"pointer" }}>Modifier mon action</button>
            </>) : (
              <div style={{ fontSize:14, color:"#e0b060", fontWeight:700 }}>⚔️ À toi de jouer — choisis ton action</div>
            )}
          </div>

          <div style={section}>
            <div style={sectionTitle}>{alreadyValidated ? "Champ de bataille" : "Cible"}</div>
            {aliveMonsters.length === 0 && <div style={{ fontSize:12, color:"#666" }}>Aucun monstre en vue…</div>}
            <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
              {aliveMonsters.map(m => {
                const selected = selMonster === m.id;
                const hpText = m.hp === null ? "??" : `${m.hp}/${m.maxHp}`;
                const pct = m.maxHp ? (m.hp || 0) / m.maxHp : 0;
                return (
                  <div key={m.id} onClick={() => { if (!alreadyValidated) { setSelMonster(m.id); setSelPvpPlayer(null); } }}
                    style={{ padding:"10px 12px", background: selected && !alreadyValidated ? "#1a2a3a" : "#0d0d14", border:`1px solid ${selected && !alreadyValidated ? "#4080c0" : "#2a2a40"}`, borderRadius:8, cursor: alreadyValidated ? "default" : "pointer" }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                      <span style={{ fontSize:14, color: selected && !alreadyValidated ? "#a0d0ff" : "#ccc" }}>
                        {m.isBoss ? "👑 " : ""}{m.name}
                        {game.bountyMonsterId === m.id && <span style={{ marginLeft:6, fontSize:11, color:"#1a1408", background:"#d0b040", borderRadius:4, padding:"1px 5px", fontWeight:700 }}>💰 PRIME +3</span>}
                      </span>
                      <span style={{ fontSize:12, color:"#888" }}>{hpText} PV</span>
                    </div>
                    {m.hp !== null && (
                      <div style={{ height:5, background:"#0d0d14", borderRadius:3, overflow:"hidden", marginTop:6, border:"1px solid #1a1a2a" }}>
                        <div style={{ width:`${pct*100}%`, height:"100%", background: pct > 0.6 ? "#4caf50" : pct > 0.3 ? "#ff9800" : "#f44336" }} />
                      </div>
                    )}
                    {m.hp !== null && !m.isTrap && (typeof m.glory === "number" && m.glory > 0 || (m.reward && m.reward !== "—" && m.reward !== "")) && (
                      <div style={{ fontSize:10, color:"#778", marginTop:6, display:"flex", gap:10, flexWrap:"wrap" }}>
                        {typeof m.glory === "number" && m.glory > 0 && <span style={{ color:"#c9a227" }}>✦ +{m.glory} gloire</span>}
                        {m.reward && m.reward !== "—" && m.reward !== "" && <span>🎁 {m.reward}</span>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {!alreadyValidated && d20Active && selMonster && (
            <div style={{ ...section, borderColor:"#6a5a2a", background:"#1a1610" }}>
              <div style={sectionTitle}>🎲 Mais joue ! — Ton jet de d20</div>
              <div style={{ fontSize:12, color:"#c0a060", marginBottom:10, lineHeight:1.5 }}>Lance ton dé physique, puis entre le résultat (1 à 20). Obligatoire pour valider.</div>
              <input type="number" min="1" max="20" value={d20Value} onChange={e => setD20Value(e.target.value)} placeholder="Résultat du dé (1-20)"
                style={{ width:"100%", background:"#0d0d14", border:`1px solid ${d20Value !== "" && !d20Valid ? "#c03030" : "#5a4a2a"}`, color:"#fff", borderRadius:8, padding:"12px", fontSize:17, textAlign:"center", boxSizing:"border-box" }} />
              {d20Value !== "" && !d20Valid && <div style={{ fontSize:11, color:"#f66", marginTop:6, textAlign:"center" }}>Entre un nombre entre 1 et 20.</div>}
              {d20Valid && (
                <div style={{ fontSize:12, color:"#c0a060", marginTop:8, textAlign:"center" }}>
                  {d20Num === 1 && "😖 Aïe… coup dans le vide et malus !"}
                  {d20Num >= 2 && d20Num <= 6 && "Dégâts réduits de moitié."}
                  {d20Num >= 7 && d20Num <= 15 && "Dégâts normaux."}
                  {d20Num >= 16 && d20Num <= 19 && "✨ Dégâts ×1,5 !"}
                  {d20Num === 20 && "🌟 Coup critique ×2 + butin !"}
                </div>
              )}
            </div>
          )}

          {!alreadyValidated && me.itemsOwned.length > 0 && (
            <div style={section}>
              <div style={sectionTitle}>Tes objets</div>
              <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
                {[...new Set(me.itemsOwned)].map(name => {
                  const checked = selItems.includes(name);
                  return (
                    <div key={name} onClick={() => toggleItem(name)} style={{ display:"flex", alignItems:"center", gap:8, padding:"10px 12px", background: checked ? "#1a2a3a" : "#0d0d14", border:`1px solid ${checked ? "#4080a0" : "#2a2a40"}`, borderRadius:8, cursor:"pointer" }}>
                      <div style={{ width:17, height:17, borderRadius:4, background: checked ? "#60c0ff" : "#222", display:"flex", alignItems:"center", justifyContent:"center", fontSize:11 }}>{checked ? "✓" : ""}</div>
                      <span style={{ fontSize:14, color: checked ? "#a0c0ff" : "#ccc" }}>{itemIcon(name)} {name}</span>
                    </div>
                  );
                })}
              </div>
              {selItems.includes("Dague") && selItems.includes("Ciblage prioritaire") && (
                <div style={{ marginTop:10, fontSize:12, color:"#ffd700", textAlign:"center", padding:"6px", background:"#2a2010", borderRadius:6 }}>⚔️🎯 Coup de Maître !</div>
              )}
              {selItems.includes("Glaçon") && (
                <div style={{ marginTop:10, padding:"10px 12px", background:"#0e1a26", border:"1px solid #2a5a8a", borderRadius:8 }}>
                  <div style={{ fontSize:12, color:"#8ac0ff", marginBottom:6 }}>❄️ Geler quel monstre ? (tu peux en attaquer un autre)</div>
                  <select value={selItemTargets["Glaçon"] || ""}
                    onChange={e => setSelItemTargets(prev => ({ ...prev, "Glaçon": e.target.value || undefined }))}
                    style={{ width:"100%", background:"#0d0d14", border:"1px solid #2a5a8a", color:"#fff", borderRadius:6, padding:"8px 10px", fontSize:13, cursor:"pointer" }}>
                    <option value="">— Choisir un monstre —</option>
                    {aliveMonsters.map(m => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
              )}
              {selItems.includes("Bombe") && (
                <div style={{ marginTop:10, padding:"10px 12px", background:"#26140e", border:"1px solid #8a3a2a", borderRadius:8 }}>
                  <div style={{ fontSize:12, color:"#ffa080", marginBottom:6 }}>💣 Poser la bombe sur quel monstre ? (tu peux en attaquer un autre)</div>
                  <select value={selItemTargets["Bombe"] || ""}
                    onChange={e => setSelItemTargets(prev => ({ ...prev, "Bombe": e.target.value || undefined }))}
                    style={{ width:"100%", background:"#0d0d14", border:"1px solid #8a3a2a", color:"#fff", borderRadius:6, padding:"8px 10px", fontSize:13, cursor:"pointer" }}>
                    <option value="">— Choisir un monstre —</option>
                    {aliveMonsters.map(m => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
              )}
              {selItems.includes("Potion de Rage") && (
                <div style={{ marginTop:10, padding:"10px 12px", background:"#171426", border:"1px solid #4a3a7a", borderRadius:8 }}>
                  <div style={{ fontSize:12, color:"#c0a0ff", marginBottom:6 }}>🧪 Asperger quel joueur ? (il frappera un monstre au hasard)</div>
                  <select value={selItemTargets["Potion de Rage"] || ""}
                    onChange={e => setSelItemTargets(prev => ({ ...prev, "Potion de Rage": e.target.value ? Number(e.target.value) : undefined }))}
                    style={{ width:"100%", background:"#0d0d14", border:"1px solid #4a3a7a", color:"#fff", borderRadius:6, padding:"8px 10px", fontSize:13, cursor:"pointer" }}>
                    <option value="">— Choisir une victime —</option>
                    {game.players.filter(p => p.id !== me.id).map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {!alreadyValidated && (
            <button onClick={() => setShowConfirm(true)} disabled={!canSubmit}
              style={{ width:"100%", background: canSubmit ? "#3a6a3a" : "#1a1a2a", color: canSubmit ? "#fff" : "#555", border:"none", borderRadius:10, padding:"16px 0", fontSize:16, fontWeight:700, cursor: canSubmit ? "pointer" : "default", letterSpacing:1 }}>
              Valider mon action
            </button>
          )}
        </div>

        {/* RIGHT: team + roster */}
        <div>
          <div style={section}>
            <div style={sectionTitle}>Ma compagnie — {team?.name}</div>
            {myTeamPlayers.map(p => {
              const validated = validatedIds.has(p.id);
              return (
                <div key={p.id} style={{ padding:"9px 0", borderBottom:"1px solid #1a1a2a" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <div style={{ fontSize:14, color:"#ddd", fontWeight: p.id === me.id ? 700 : 400 }}>{p.name} {p.id === me.id ? "(toi)" : ""}</div>
                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                      <span style={{ fontSize:13, color:"#ffd700" }}>✦{p.glory}</span>
                      <span style={{ fontSize:10, color: validated ? "#6fdf8f" : "#775" }}>{validated ? "✓ prêt" : "⋯ réfléchit"}</span>
                    </div>
                  </div>
                  <div style={{ fontSize:11, color:"#888", marginTop:2 }}>
                    {className(p.classeId)}{p.itemsOwned.length > 0 && <span> · {p.itemsOwned.map(i => itemIcon(i)).join(" ")}</span>}
                  </div>
                </div>
              );
            })}
          </div>

          <div style={section}>
            <div style={sectionTitle}>Classement du royaume</div>
            {[...game.players].sort((a, b) => b.glory - a.glory || a.initiative - b.initiative).map((p, idx) => {
              const isSelf = p.id === me.id;
              const isPvpTarget = selPvpPlayer === p.id;
              const betrayalsLeft = 3 - (me.pvpAttacks || 0);
              const canBetray = betrayalsLeft > 0;
              const clickable = !isSelf && !alreadyValidated && canBetray;
              const teamColor = game.teams.find(t => t.id === p.teamId)?.color || "#888";
              return (
                <div key={p.id} onClick={() => { if (clickable) { setSelPvpPlayer(isPvpTarget ? null : p.id); setSelMonster(null); } }}
                  style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"7px 8px", background: isPvpTarget ? "#16202e" : "transparent", border: isPvpTarget ? "1px solid #33465e" : "1px solid transparent", borderRadius:6, cursor: clickable ? "pointer" : "default" }}>
                  <span style={{ fontSize:13, color: isSelf ? "#a0a0ff" : "#bbb", display:"flex", alignItems:"center", gap:7 }}>
                    <span style={{ width:9, height:9, borderRadius:"50%", background:teamColor, flexShrink:0, display:"inline-block" }} />
                    {idx + 1}. {p.name}{isSelf ? " (toi)" : ""}
                  </span>
                  <span style={{ fontSize:13, color:"#ffd700" }}>✦{p.glory}</span>
                </div>
              );
            })}
            {(me.pvpAttacks || 0) >= 3 && (
              <div style={{ fontSize:10, color:"#664", marginTop:8, textAlign:"center", fontStyle:"italic" }}>Tu es trop exposé pour agir dans l'ombre désormais…</div>
            )}
          </div>

          {/* Public journal */}
          {publicLogs.length > 0 && (
            <div style={section}>
              <div style={sectionTitle}>Chronique du royaume</div>
              <div style={{ maxHeight:260, overflowY:"auto", marginTop:4 }}>
                {publicLogs.map((l, i) => (
                  <div key={i} style={{ fontSize:11, color: i === 0 ? "#c9b060" : "#888", padding:"3px 0", borderBottom: i < publicLogs.length-1 ? "1px solid #17171f" : "none", lineHeight:1.4 }}>
                    {l}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
