import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { CLASSES, ITEMS, ITEMS_LIST } from "./data/config.js";
import { PHASES } from "./data/phases.js";
import { resolveTurnLogic } from "./lib/resolveTurn.js";
import { initPlayers, initTeams, initMonsters, assignQuests, hpColor } from "./lib/init.js";
import { loadJSON, saveJSON, clearAll } from "./lib/persistence.js";
import { debounce } from "./lib/debounce.js";
import { pickEvent } from "./lib/eventPicker.js";
import { Btn, Sel } from "./components/UIPrimitives.jsx";
import { LoginScreen } from "./components/LoginScreen.jsx";
import { CeremonyScreen } from "./components/CeremonyScreen.jsx";
import { LoreModal } from "./components/LoreModal.jsx";
import { ElementalTorches } from "./components/ElementalTorches.jsx";
import { PlayerStatusPanel } from "./components/PlayerStatusPanel.jsx";
import { KillFeed } from "./components/KillFeed.jsx";
import { Podium } from "./components/Podium.jsx";
import { VotePanel } from "./components/VotePanel.jsx";

const clsName = id => CLASSES.find(c => c.id === id)?.name || "—";
const itemIcon = name => ITEMS.find(i => i.name === name)?.icon || "🎁";
const MAX_TURNS = 9;

// Filters MJ logs into what players/TV are allowed to see:
//  - drops betrayal lines (they name the traitor)
//  - drops "[mj-only]" lines (e.g. where a bomb is planted)
//  - strips a trailing "[mj: …]" secret detail (e.g. the rage's random monster)
function toPublicLogs(logs = []) {
  return logs
    .filter(l => !l.includes("[TRAHISON") && !l.includes("a tenté de trahir") && !l.includes("[mj-only]"))
    .map(l => l.replace(/\s*\[mj:[^\]]*\]/g, "").trimEnd());
}

export default function MJApp() {
  const isMJ = true;
  const [authed, setAuthed] = useState(false);

  // ── Core game state ─────────────────────────────────────────────────────────
  const [phase, setPhase] = useState(() => loadJSON("lq_phase", 0));
  const [tour, setTour] = useState(() => loadJSON("lq_tour", 1));
  const [players, setPlayers] = useState(() => loadJSON("lq_players", null) || initPlayers());
  const [teams, setTeams] = useState(() => loadJSON("lq_teams", null) || initTeams());
  const [monsters, setMonsters] = useState(() => loadJSON("lq_monsters", null) || initMonsters(PHASES[0]));
  const [bossSpawned, setBossSpawned] = useState(() => loadJSON("lq_bossSpawned", false));
  const [activeEffects, setActiveEffects] = useState(() => loadJSON("lq_activeEffects", []));
  const [currentEvent, setCurrentEvent] = useState(() => loadJSON("lq_currentEvent", null));
  const [usedEventIds, setUsedEventIds] = useState(() => loadJSON("lq_usedEventIds", []));
  const [bountyMonsterId, setBountyMonsterId] = useState(() => loadJSON("lq_bountyMonsterId", null));
  const [fogActive, setFogActive] = useState(() => loadJSON("lq_fogActive", false));
  const [questsAssigned, setQuestsAssigned] = useState(() => loadJSON("lq_questsAssigned", false));
  const [killHistory, setKillHistory] = useState(() => loadJSON("lq_killHistory", []));
  const [logs, setLogs] = useState([]);
  const [introShown, setIntroShown] = useState(() => loadJSON("lq_introShown", false));

  // Action queue (mirrors server's player actions)
  const [actionQueue, setActionQueue] = useState([]);
  const [turnSummary, setTurnSummary] = useState(null);
  const [lastTurnRecap, setLastTurnRecap] = useState(null);
  const [rewardQueue, setRewardQueue] = useState([]);
  const [currentReward, setCurrentReward] = useState(null);

  // Manual action editing (MJ can add/edit an action for a player)
  const [editingPlayerId, setEditingPlayerId] = useState(null);
  const [editAtk, setEditAtk] = useState(null);
  const [editItems, setEditItems] = useState([]);
  const [editItemMons, setEditItemMons] = useState({});
  const [editAmstram, setEditAmstram] = useState(false);
  const [editD20, setEditD20] = useState("");

  // Item give (MJ)
  const [itemTarget, setItemTarget] = useState(null);
  const [selItem, setSelItem] = useState(ITEMS_LIST[0]);

  // Ceremony
  const [showCeremony, setShowCeremony] = useState(false);
  const [showPodium, setShowPodium] = useState(false);
  const [tiamatKillerTeam, setTiamatKillerTeam] = useState(null);
  const [rpWinnerTeam, setRpWinnerTeam] = useState(null);

  // Lore
  const [loreKey, setLoreKey] = useState(introShown ? null : "intro");

  const addLog = useCallback((msg) => setLogs(prev => [`${new Date().toLocaleTimeString()} — ${msg}`, ...prev].slice(0, 100)), []);
  const save = useCallback((key, val) => saveJSON(key, val), []);

  // ── Persistence ─────────────────────────────────────────────────────────────
  useEffect(() => { save("lq_phase", phase); }, [phase, save]);
  useEffect(() => { save("lq_tour", tour); }, [tour, save]);
  useEffect(() => { save("lq_players", players); }, [players, save]);
  useEffect(() => { save("lq_teams", teams); }, [teams, save]);
  useEffect(() => { save("lq_monsters", monsters); }, [monsters, save]);
  useEffect(() => { save("lq_bossSpawned", bossSpawned); }, [bossSpawned, save]);
  useEffect(() => { save("lq_activeEffects", activeEffects); }, [activeEffects, save]);
  useEffect(() => { save("lq_questsAssigned", questsAssigned); }, [questsAssigned, save]);
  useEffect(() => { save("lq_killHistory", killHistory); }, [killHistory, save]);
  useEffect(() => { save("lq_introShown", introShown); }, [introShown, save]);
  useEffect(() => { save("lq_currentEvent", currentEvent); }, [currentEvent, save]);
  useEffect(() => { save("lq_usedEventIds", usedEventIds); }, [usedEventIds, save]);
  useEffect(() => { save("lq_bountyMonsterId", bountyMonsterId); }, [bountyMonsterId, save]);
  useEffect(() => { save("lq_fogActive", fogActive); }, [fogActive, save]);

  // ── SOCKET SYNC (MJ authoritative) ──────────────────────────────────────────
  const socketRef = useRef(null);
  const [lobby, setLobby] = useState({});
  const [playerActions, setPlayerActions] = useState([]);
  const [vote, setVote] = useState(null);          // { question, options:[{id,label,color}], scope }
  const [voteBallots, setVoteBallots] = useState({}); // { playerId: optionId }

  useEffect(() => {
    let socket;
    import("./lib/network.js").then(({ connectSocket }) => {
      socket = connectSocket();
      socketRef.current = socket;
      socket.on("connect", () => socket.emit("role:mj"));
      socket.on("state:full", (shared) => {
        setLobby(shared.lobby || {});
        setPlayerActions(shared.actions || []);
        setVoteBallots(shared.votes || {});
      });
    }).catch(() => console.log("Mode autonome — pas de serveur"));
    return () => { socketRef.current?.close?.(); };
  }, []);

  const debouncedPush = useRef(null);
  if (!debouncedPush.current) {
    debouncedPush.current = debounce((game) => { socketRef.current?.emit("game:update", game); }, 150);
  }
  // Public journal: the MJ log, minus what must stay hidden from players/TV.
  //  - lines about betrayals (which name the traitor) are dropped entirely
  //  - lines tagged "[mj-only]" (e.g. where a bomb is placed) are dropped
  //  - a trailing "[mj: …]" segment (e.g. the rage's random monster) is stripped
  //    so the public sees the action without the secret detail.
  const publicLogs = useMemo(() => toPublicLogs(logs), [logs]);
  useEffect(() => {
    debouncedPush.current({
      phase, tour, monsters, players, teams, currentEvent, fogActive,
      activeEffects, killHistory, usedEventIds, bountyMonsterId, lastTurnRecap, vote, publicLogs,
    });
  }, [phase, tour, monsters, players, teams, currentEvent, fogActive, activeEffects, killHistory, usedEventIds, bountyMonsterId, lastTurnRecap, vote, publicLogs]);

  // Mirror server player actions into the action queue
  useEffect(() => { setActionQueue(playerActions || []); }, [playerActions]);

  // Apply lobby: assign chosen classes to players by pseudo
  useEffect(() => {
    const entries = Object.values(lobby || {});
    if (entries.length === 0) return;
    setPlayers(prev => {
      let changed = false;
      const next = prev.map(p => {
        const entry = entries.find(e => e.playerName === p.name);
        if (entry && entry.classeId && entry.classeId !== p.classeId) {
          changed = true;
          const cls = CLASSES.find(c => c.id === entry.classeId);
          return { ...p, classeId: entry.classeId, initiative: cls?.initiative ?? p.initiative };
        }
        return p;
      });
      return changed ? next : prev;
    });
  }, [lobby]);

  // ── Derived ─────────────────────────────────────────────────────────────────


  const liveSortedPlayers = useMemo(() =>
    [...players].sort((a,b) => b.glory - a.glory || a.initiative - b.initiative), [players]);

  const playersNotInQueue = useMemo(() =>
    liveSortedPlayers.filter(p => !actionQueue.some(a => a.playerId === p.id)),
    [liveSortedPlayers, actionQueue]);

  const sortedTeams = useMemo(() =>
    [...teams].sort((a,b) => (b.glory ?? 0) - (a.glory ?? 0)),
    [teams]);

  // ── Assign quests once classes are set ───────────────────────────────────────
  const doAssignQuests = () => {
    const withQuests = assignQuests(teams, players);
    setTeams(withQuests);
    setQuestsAssigned(true);
    addLog("📜 Quêtes attribuées aux équipes");
  };

  // ── Manual action helpers ────────────────────────────────────────────────────
  const startEdit = (playerId) => {
    const existing = actionQueue.find(a => a.playerId === playerId);
    setEditingPlayerId(playerId);
    setEditAtk(existing?.attackMonsterId ?? null);
    setEditItems(existing?.itemIds ?? []);
    setEditItemMons(existing?.itemMonsterIds ?? {});
    setEditAmstram(existing?.amstram ?? false);
    setEditD20(existing?.d20 != null ? String(existing.d20) : "");
  };

  const saveEdit = () => {
    if (editingPlayerId == null) return;
    // Bombe applies to the chosen attack monster. Glaçon keeps whatever target
    // was set (falls back to the attack monster only if none given).
    const itemMonsterIds = { ...editItemMons };
    if (editAtk) {
      editItems.forEach(it => {
        if ((it === "Bombe" || it === "Glaçon") && itemMonsterIds[it] === undefined) {
          itemMonsterIds[it] = editAtk;
        }
      });
    }
    const action = {
      playerId: editingPlayerId,
      attackMonsterId: editAtk,
      itemIds: editItems,
      itemMonsterIds,
      amstram: editAmstram,
      d20: currentEvent?.mechanic === "d20" && editD20 !== "" ? Number(editD20) : null,
    };
    setActionQueue(prev => [...prev.filter(a => a.playerId !== editingPlayerId), action]);
    // Also push to server so it's part of the shared queue
    socketRef.current?.emit("action:submit", action);
    setEditingPlayerId(null);
    setEditAtk(null); setEditItems([]); setEditItemMons({}); setEditAmstram(false); setEditD20("");
  };

  const removeAction = (playerId) => {
    setActionQueue(prev => prev.filter(a => a.playerId !== playerId));
    socketRef.current?.emit("action:retract", playerId);
  };

  // ── Resolve turn ─────────────────────────────────────────────────────────────
  const resolveTurn = useCallback(() => {
    if (actionQueue.length === 0) return;

    // Separate secret betrayals from normal actions
    const pvpActionsRaw = actionQueue.filter(a => a.pvpTargetId != null);
    const normalActions = actionQueue.filter(a => a.pvpTargetId == null);

    // Progressive exposure: a player's global betrayal count (pvpAttacks) decides
    // how much the victim learns. 4th+ betrayals are blocked entirely.
    //   1st  → anonymous
    //   2nd  → victim learns the traitor's TEAM (cloth clue)
    //   3rd  → traitor publicly unmasked (name), loses 5 glory; then blocked.
    const teamName = id => teams.find(t => t.id === id)?.name || "?";
    const teamColorOf = id => teams.find(t => t.id === id)?.color || "#888";

    // Assign a betrayal number to each attacker based on their running count.
    const runningCount = {};
    players.forEach(p => { runningCount[p.id] = p.pvpAttacks || 0; });
    const pvpActions = [];      // accepted betrayals (with their level)
    const blocked = [];         // attempted 4th+ betrayals (ignored)
    for (const a of pvpActionsRaw) {
      const already = runningCount[a.playerId] || 0;
      if (already >= 3) { blocked.push(a); continue; } // no more betrayals allowed
      const level = already + 1;   // 1, 2 or 3
      runningCount[a.playerId] = level;
      pvpActions.push({ ...a, level });
    }

    let playersAfterPvp = players;
    // Track the real glory lost per team so team.glory (shown on TV) stays in sync.
    const teamGloryDelta = {};
    if (pvpActions.length > 0) {
      playersAfterPvp = players.map(p => {
        let np = p;
        // As attacker: increment exposure; a 3rd betrayal costs 5 glory (punishment).
        const myBetrayals = pvpActions.filter(a => a.playerId === p.id);
        if (myBetrayals.length > 0) {
          const addedExposure = myBetrayals.length;
          const punished = myBetrayals.some(a => a.level === 3);
          np = { ...np, pvpAttacks: np.pvpAttacks + addedExposure, glory: Math.max(0, np.glory - (punished ? 5 : 0)) };
        }
        // As victim: −3 per hit (the 3rd-level betrayal still deals its damage).
        const hitsOnMe = pvpActions.filter(a => a.pvpTargetId === p.id).length;
        if (hitsOnMe > 0) np = { ...np, glory: Math.max(0, np.glory - 3 * hitsOnMe) };
        // Accumulate the actual glory change onto the player's team.
        const realDelta = np.glory - p.glory;
        if (realDelta !== 0) teamGloryDelta[p.teamId] = (teamGloryDelta[p.teamId] || 0) + realDelta;
        return np;
      });
      // Mirror the betrayal glory losses onto team.glory (source of truth for ranking/TV).
      if (Object.keys(teamGloryDelta).length > 0) {
        setTeams(prev => prev.map(t => teamGloryDelta[t.id]
          ? { ...t, glory: Math.max(0, t.glory + teamGloryDelta[t.id]) }
          : t));
      }
    }

    const result = resolveTurnLogic({
      actionQueue: normalActions,
      players: playersAfterPvp, monsters,
      effects: activeEffects,
      currentEvent, bountyMonsterId,
      phase, bossSpawned,
    });

    setPlayers(result.players);
    setMonsters(result.monsters);
    setActiveEffects(result.effects);
    if (result.bossSpawned !== bossSpawned) setBossSpawned(result.bossSpawned);

    // Clear queue (local + server)
    setActionQueue([]);
    socketRef.current?.emit("actions:clear");
    setEditingPlayerId(null);
    setEditAtk(null); setEditItems([]); setEditItemMons({}); setEditAmstram(false); setEditD20("");

    // Logs (MJ journal keeps the full truth, including who betrayed whom + level)
    result.logs.forEach(l => addLog(l));
    pvpActions.forEach(a => {
      const att = players.find(p => p.id === a.playerId);
      const tgt = players.find(p => p.id === a.pvpTargetId);
      if (!att || !tgt) return;
      // Private MJ line (full truth, filtered out of the public journal).
      addLog(`🗡️ [TRAHISON ${a.level}/3] ${att.name} → ${tgt.name} (−3 gloire)${a.level === 3 ? ` · DÉMASQUÉ, ${att.name} −5 gloire` : ""}`);
      // Level 3: also add a PUBLIC line (no [TRAHISON marker → survives the filter)
      // so the unmasking leaves a permanent trace in the shared chronicle.
      if (a.level === 3) addLog(`⚖️ ${att.name} a été démasqué comme traître et perd 5 gloire !`);
    });
    blocked.forEach(a => {
      const att = players.find(p => p.id === a.playerId);
      if (att) addLog(`🚫 ${att.name} a tenté de trahir mais a déjà épuisé ses trahisons (3/3).`);
    });

    // Player-facing recap with progressive exposure.
    //  - betrayalNotices: per victim → { count, teamClue?, traitorName? }
    //    (teamClue given at level 2, traitorName at level 3)
    //  - publicUnmask: level-3 unmaskings shown to EVERYONE.
    const betrayalNotices = {};
    const publicUnmask = [];
    pvpActions.forEach(a => {
      const att = players.find(p => p.id === a.playerId);
      const tgt = players.find(p => p.id === a.pvpTargetId);
      if (!att || !tgt) return;
      const notice = betrayalNotices[a.pvpTargetId] || { count: 0 };
      notice.count += 1;
      if (a.level === 2) { notice.teamClue = teamName(att.teamId); notice.teamColor = teamColorOf(att.teamId); }
      if (a.level === 3) { notice.traitorName = att.name; notice.teamClue = teamName(att.teamId); notice.teamColor = teamColorOf(att.teamId); }
      betrayalNotices[a.pvpTargetId] = notice;
      if (a.level === 3) {
        publicUnmask.push({ traitorName: att.name, teamName: teamName(att.teamId), teamColor: teamColorOf(att.teamId), victimName: tgt.name });
      }
    });
    setLastTurnRecap({
      tour,
      logs: toPublicLogs(result.logs), // filtered: no betrayals, no bomb placement, no rage target
      betrayalNotices,   // { playerId: {count, teamClue?, traitorName?, teamColor?} } → private per victim
      publicUnmask,      // [{traitorName, teamName, teamColor, victimName}] → shown to EVERYONE
      kills: (result.summary?.kills || []).map(k => ({ monsterName: k.monsterName, killerName: k.killerName, isBoss: k.isBoss })),
    });

    if (result.summary) {
      const patchedKills = result.summary.kills.map(k => ({ ...k, teamColor: teams.find(t => t.id === k.teamId)?.color || "#888" }));
      setTurnSummary({ ...result.summary, kills: patchedKills });
    }
    if (result.rewards.length > 0) setRewardQueue(result.rewards);
  }, [actionQueue, players, monsters, activeEffects, currentEvent, bountyMonsterId, phase, tour, bossSpawned, teams, addLog]);

  // Process reward queue one at a time
  useEffect(() => {
    if (!currentReward && rewardQueue.length > 0) {
      setCurrentReward(rewardQueue[0]);
    }
  }, [rewardQueue, currentReward]);

  const confirmReward = useCallback((chosenItems, gloryDelta, extra = {}) => {
    if (!currentReward) return;
    const r = currentReward;
    const recipient = r.player;

    // Loot bonus (roll of 20): the MJ hands out the chosen item(s), no kill.
    if (r.lootBonus) {
      setPlayers(prev => prev.map(p => p.id === recipient.id
        ? { ...p, itemsOwned: [...p.itemsOwned, ...chosenItems] } : p));
      addLog(`🎲 ${recipient.name} choisit son butin du 20 : ${chosenItems.join(", ") || "rien"}`);
      setRewardQueue(prev => prev.slice(1));
      setCurrentReward(null);
      return;
    }

    // Normal kill reward
    const bonusStr = extra.bonusGlory ? ` (+${extra.bonusGlory} prime)` : "";
    const accidentStr = r.monster?.isTrap ? " · piège !" : "";
    const totalGloryDelta = gloryDelta + (extra.bonusGlory || 0);
    setPlayers(prev => prev.map(p => {
      if (p.id !== recipient.id) return p;
      return { ...p, itemsOwned: [...p.itemsOwned, ...chosenItems], glory: Math.max(0, p.glory + totalGloryDelta), lastKill: r.monster?.name };
    }));
    // Mirror glory onto the team (team.glory is the source of truth for ranking).
    setTeams(prev => prev.map(t => t.id === recipient.teamId ? { ...t, glory: Math.max(0, t.glory + totalGloryDelta) } : t));

    // Track kill history (with phase/tour)
    setKillHistory(prev => [...prev, { monster: r.monster?.name, killer: recipient.name, teamId: recipient.teamId, phase: phase + 1, tour }]);

    // Tiamat killer tracking
    if (r.monster?.id?.startsWith("t_")) setTiamatKillerTeam(recipient.teamId);

    addLog(`🎁 ${recipient.name} reçoit ${chosenItems.join(", ")||"rien"} · ${gloryDelta>0?"+":""}${gloryDelta} gloire${bonusStr}${accidentStr}`);

    setRewardQueue(prev => prev.slice(1));
    setCurrentReward(null);
  }, [currentReward, phase, tour, addLog]);

  // ── Turn / phase progression ─────────────────────────────────────────────────
  const nextTurn = () => {
    setTour(t => t + 1);
    setFogActive(false);
    addLog(`⏭️ Tour ${tour + 1}`);
  };

  // Some events have an instant effect the moment they are drawn.
  //  - "Carapace bleue" (curse_top): the most glorious player loses 2 glory.
  const applyEventOnDraw = (ev) => {
    setFogActive(ev.mechanic === "fog");
    if (ev.mechanic === "curse_top") {
      const top = [...players].sort((a, b) => b.glory - a.glory || a.initiative - b.initiative)[0];
      if (top) {
        adjustGlory(top.id, -2);
        addLog(`🐢 Carapace bleue ! ${top.name} (en tête) perd 2 gloire`);
      }
    }
  };

  const drawEvent = () => {
    const res = pickEvent(phase, usedEventIds, currentEvent?.id ?? null);
    if (!res) { addLog("Aucun événement disponible"); return; }
    const ev = res.event;
    setCurrentEvent(ev);
    // When the deck was exhausted, restart the used list from this new draw.
    setUsedEventIds(res.cycled ? [ev.id] : [...usedEventIds, ev.id]);
    if (res.cycled) addLog("🔄 Tous les événements ont été vus — le paquet est relancé.");
    setBountyMonsterId(null);
    applyEventOnDraw(ev);
    addLog(`🎲 Événement : ${ev.name}`);
  };

  const clearEvent = () => { setCurrentEvent(null); setFogActive(false); setBountyMonsterId(null); };

  // Reroll: draw a different event, replacing the current one (keeps it marked used).
  const rerollEvent = () => {
    const res = pickEvent(phase, usedEventIds, currentEvent?.id ?? null);
    if (!res) { addLog("Aucun autre événement disponible"); return; }
    const ev = res.event;
    setCurrentEvent(ev);
    setUsedEventIds(res.cycled ? [ev.id] : [...usedEventIds, ev.id]);
    if (res.cycled) addLog("🔄 Tous les événements ont été vus — le paquet est relancé.");
    setBountyMonsterId(null);
    applyEventOnDraw(ev);
    addLog(`🔄 Reroll → ${ev.name}`);
  };

  const nextPhase = () => {
    if (phase >= PHASES.length - 1) { setShowCeremony(true); return; }
    const np = phase + 1;
    setPhase(np);
    // Keep monsters from the previous phase that are still alive, and add the
    // new phase's monsters after them (survivors stay attackable).
    const survivors = monsters.filter(m => m.hp === null || m.hp > 0);
    const newOnes = initMonsters(PHASES[np]);
    setMonsters([...survivors, ...newOnes]);
    if (survivors.length > 0) addLog(`⚔️ ${survivors.length} monstre(s) de la phase précédente restent en vie !`);
    setBossSpawned(false);
    // Keep pending bombs across the phase change: they explode on the next
    // resolution, even if a phase boundary was crossed. Glaçon (one-turn only)
    // is dropped so a freeze doesn't linger into the new phase.
    setActiveEffects(prev => prev.filter(e => e.type === "bombe"));
    setCurrentEvent(null);
    setFogActive(false);
    setPlayers(prev => prev.map(p => ({ ...p, hasAttackedThisPhase: false })));
    setLoreKey(String(np - 0)); // show lore for the new phase (key by phase index)
    addLog(`📖 Phase ${np + 1} : ${PHASES[np].name}`);
  };

  const giveItem = useCallback(() => {
    if (!itemTarget) return;
    const p = players.find(x => x.id === itemTarget);
    if (!p) return;
    setPlayers(prev => prev.map(x => x.id === itemTarget ? { ...x, itemsOwned: [...x.itemsOwned, selItem] } : x));
    addLog(`🎁 ${p.name} reçoit : ${selItem}`);
  }, [itemTarget, selItem, players, addLog]);

  // Adjust a player's glory by a delta (±1, ±3). Also mirrors onto the team's
  // glory and tracks return-to-zero for the "Survivant" award.
  const adjustGlory = useCallback((playerId, delta) => {
    const player = players.find(p => p.id === playerId);
    if (!player) return;
    setPlayers(prev => prev.map(p => {
      if (p.id !== playerId) return p;
      const newGlory = Math.max(0, p.glory + delta);
      const backFromZero = p.glory === 0 && newGlory > 0;
      const nowZero = newGlory === 0 && p.glory > 0;
      return {
        ...p, glory: newGlory,
        zeroReturns: p.zeroReturns + (backFromZero ? 1 : 0),
        wasZero: nowZero ? true : (backFromZero ? false : p.wasZero),
      };
    }));
    setTeams(prev => prev.map(t => t.id === player.teamId ? { ...t, glory: Math.max(0, t.glory + delta) } : t));
    addLog(`✦ ${player.name} : gloire ${delta > 0 ? "+" : ""}${delta}`);
  }, [players, addLog]);

  const resetSave = clearAll;

  // ── Voting ───────────────────────────────────────────────────────────────────
  // Launch a team vote. Players vote for a team (not their own). Majority wins.
  const startTeamVote = (question) => {
    const options = teams.map(t => ({ id: t.id, label: t.name, color: t.color }));
    setVote({ question: question || "Vote des gorilles", options, scope: "team" });
    setVoteBallots({});
    socketRef.current?.emit("vote:clear");
    addLog(`🗳️ Vote lancé : ${question || "Vote des gorilles"}`);
  };

  const closeVote = () => {
    // Tally ballots and log the winner, then clear.
    const tally = {};
    Object.values(voteBallots).forEach(opt => { if (opt) tally[opt] = (tally[opt] || 0) + 1; });
    let winner = null, max = -1, tie = false;
    for (const [opt, n] of Object.entries(tally)) {
      if (n > max) { max = n; winner = opt; tie = false; }
      else if (n === max) tie = true;
    }
    const winnerLabel = vote?.options.find(o => o.id === winner)?.label;
    if (winner && !tie) addLog(`🏆 Vote clos — gagnant : ${winnerLabel} (${max} voix)`);
    else if (tie) addLog(`🤝 Vote clos — égalité, à toi de trancher !`);
    else addLog(`🗳️ Vote clos — aucun vote exprimé.`);
    setVote(null);
    setVoteBallots({});
    socketRef.current?.emit("vote:clear");
    return { winner: tie ? null : winner, winnerLabel: tie ? null : winnerLabel, tie, tally };
  };

  // Live tally for display
  const voteTally = useMemo(() => {
    const t = {};
    Object.values(voteBallots).forEach(opt => { if (opt) t[opt] = (t[opt] || 0) + 1; });
    return t;
  }, [voteBallots]);
  const voteCount = Object.keys(voteBallots).length;

  // ── Render ───────────────────────────────────────────────────────────────────
  if (!authed) return <LoginScreen onSuccess={() => setAuthed(true)} />;

  const aliveMonsters = monsters.filter(m => m.hp === null || m.hp > 0);

  return (
    <div style={{ fontFamily:"Georgia, serif", background:"#0d0d14", minHeight:"100vh", color:"#e0e0ff" }}>
      <KillFeed recap={lastTurnRecap} />
      <style>{`
        @keyframes flame-flicker { from { transform: scale(1) } to { transform: scale(1.08) translateY(-1px) } }
        @keyframes pulse-critical { 0%,100% { box-shadow: 0 0 8px #ff303044 } 50% { box-shadow: 0 0 20px #ff3030aa } }
        @keyframes fade-in-up { from { opacity:0; transform: translateY(8px) } to { opacity:1; transform: translateY(0) } }
        @keyframes kill-flash { 0% { background:#3a0a0a } 100% { background:#15151f; opacity:0.4 } }
        @keyframes queue-in { from { opacity:0; transform: translateX(-8px) } to { opacity:1; transform: translateX(0) } }
        @keyframes kill-pop-in { 0% { opacity:0; transform: scale(0.6) translateY(-20px) } 100% { opacity:1; transform: scale(1) translateY(0) } }
        @keyframes kill-boss-in { 0% { opacity:0; transform: scale(0.4) rotate(-4deg) } 60% { transform: scale(1.1) rotate(2deg) } 100% { opacity:1; transform: scale(1) rotate(0deg) } }
        @keyframes kill-text-glow { from { text-shadow: 0 0 8px #ff503066 } to { text-shadow: 0 0 20px #ff5030cc, 0 0 40px #ff303088 } }
        @keyframes kill-sword { 0% { transform: rotate(-30deg) scale(1.4) } 50% { transform: rotate(15deg) scale(1.2) } 100% { transform: rotate(0deg) scale(1) } }
        .monster-card { animation: fade-in-up 0.3s ease; }
        .queue-item { animation: queue-in 0.2s ease; }
      `}</style>

      {loreKey && <LoreModal loreKey={loreKey} onClose={() => { setLoreKey(null); if (loreKey === "intro") setIntroShown(true); }} />}
      {showPodium && <Podium teams={sortedTeams} onClose={() => setShowPodium(false)} />}
      {showCeremony && <CeremonyScreen players={players} teams={sortedTeams} tiamatKillerTeam={tiamatKillerTeam} rpWinnerTeam={rpWinnerTeam} setRpWinnerTeam={setRpWinnerTeam} onClose={() => setShowCeremony(false)} isMJ={isMJ} />}

      <div style={{ maxWidth:1400, margin:"0 auto", padding:"16px", display:"grid", gridTemplateColumns:"1fr 340px", gap:16 }}>
        {/* LEFT: game board */}
        <div>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
            <div>
              <div style={{ fontSize:20, fontWeight:800, color:"#c9a227" }}>⚔️ LAN Quest — MJ <span style={{ fontSize:10, color:"#6a6a4a", fontWeight:400 }}>v2</span></div>
              <div style={{ fontSize:12, color:"#888" }}>Phase {phase + 1}/{PHASES.length} : {PHASES[phase].name} · Tour {tour}/{MAX_TURNS}</div>
            </div>
            <div style={{ display:"flex", gap:6 }}>
              <Btn onClick={() => setLoreKey(String(phase))} color="#2a2a4a" textColor="#a0a0ff" style={{ width:"auto", padding:"7px 12px" }}>📖 Lore</Btn>
              <Btn onClick={nextPhase} color="#3a2a4a" textColor="#c0a0ff" style={{ width:"auto", padding:"7px 12px" }}>Phase suivante →</Btn>
            </div>
          </div>

          {/* Elemental torches for phase 6 */}
          {phase === 5 && <ElementalTorches monsters={monsters} />}

          {/* Event banner */}
          <div style={{ marginBottom:12, padding:"10px 14px", background: currentEvent ? "#1a1420" : "#12121c", border:`1px solid ${currentEvent ? "#5a3a6a" : "#2a2a45"}`, borderRadius:10, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            {currentEvent ? (
              <div>
                <div style={{ fontSize:13, fontWeight:700, color:"#e0a0ff" }}>{currentEvent.icon} {currentEvent.name}</div>
                <div style={{ fontSize:11, color:"#b0a0c0", marginTop:2 }}>{currentEvent.desc}</div>
              </div>
            ) : <div style={{ fontSize:12, color:"#666" }}>Aucun événement actif</div>}
            <div style={{ display:"flex", gap:6, flexShrink:0 }}>
              <Btn onClick={drawEvent} color="#3a2a4a" textColor="#c0a0ff" style={{ width:"auto", padding:"6px 12px" }}>🎲 Tirer</Btn>
              {currentEvent && <Btn onClick={rerollEvent} color="#2a3a4a" textColor="#80c0ff" style={{ width:"auto", padding:"6px 12px" }}>🔄 Reroll</Btn>}
              {currentEvent && <Btn onClick={clearEvent} color="#2a2a3a" textColor="#888" style={{ width:"auto", padding:"6px 12px" }}>✕</Btn>}
            </div>
          </div>

          {/* Bounty selector */}
          {currentEvent?.mechanic === "bounty" && (
            <div style={{ marginBottom:12, padding:"8px 12px", background:"#1a1810", border:"1px solid #5a5020", borderRadius:8 }}>
              <div style={{ fontSize:11, color:"#d0b040", marginBottom:5 }}>💰 Monstre à prime (+3 gloire) :</div>
              <Sel label="Choisir un monstre…" value={bountyMonsterId} onChange={v => setBountyMonsterId(v)}
                options={aliveMonsters.map(m => ({ value:m.id, label:m.name }))} />
            </div>
          )}

          {/* Monsters */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(150px, 1fr))", gap:8, marginBottom:16 }}>
            {monsters.map(m => {
              const dead = m.hp !== null && m.hp <= 0;
              const pct = m.maxHp ? (m.hp || 0) / m.maxHp : 0;
              const hidden = m.hidden && m.hp === null;
              return (
                <div key={m.id} className="monster-card" style={{ padding:"10px", background: dead ? "#15151f" : "#1a1a26", border:`1px solid ${dead ? "#2a2a2a" : m.isBoss ? "#8a5030" : "#3a3a4a"}`, borderRadius:10, opacity: dead ? 0.4 : 1 }}>
                  <div style={{ fontSize:12, fontWeight:700, color: m.isBoss ? "#ffb060" : "#ccc", marginBottom:4 }}>{m.isBoss ? "👑 " : ""}{m.name}</div>
                  {hidden ? (
                    <div style={{ fontSize:11, color:"#888" }}>PV : ??? (caché)</div>
                  ) : (
                    <>
                      <div style={{ fontSize:11, color:"#999", marginBottom:3 }}>{m.hp} / {m.maxHp} PV {dead ? "💀" : ""}</div>
                      <div style={{ height:5, background:"#0d0d14", borderRadius:3, overflow:"hidden" }}>
                        <div style={{ width:`${pct*100}%`, height:"100%", background: hpColor(pct) }} />
                      </div>
                    </>
                  )}
                  {!hidden && (m.glory || (m.reward && m.reward !== "—")) && (
                    <div style={{ fontSize:10, color:"#777", marginTop:4, display:"flex", gap:8, flexWrap:"wrap" }}>
                      {typeof m.glory === "number" && m.glory !== 0 && <span style={{ color: m.glory < 0 ? "#c07070" : "#c9a227" }}>✦ {m.glory > 0 ? "+" : ""}{m.glory}</span>}
                      {m.reward && m.reward !== "—" && m.reward !== "" && <span>🎁 {m.reward}</span>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Turn controls */}
          <div style={{ display:"flex", gap:8, marginBottom:16 }}>
            <Btn onClick={nextTurn} color="#1a2a3a" textColor="#80c0ff">⏭️ Tour suivant</Btn>
            <Btn onClick={() => setShowPodium(true)} color="#2a2a1a" textColor="#e0c060">🏆 Podium</Btn>
            <Btn onClick={() => setShowCeremony(true)} color="#2a1a2a" textColor="#c080c0">🎉 Cérémonie</Btn>
          </div>

          {/* Teams ranking with per-player glory controls */}
          <div style={{ background:"#12121c", border:"1px solid #2a2a45", borderRadius:10, padding:"12px 14px" }}>
            <div style={{ fontSize:11, fontWeight:700, color:"#888", textTransform:"uppercase", letterSpacing:1, marginBottom:10 }}>Classement des compagnies</div>
            {sortedTeams.map((t, idx) => {
              const teamPlayers = players.filter(p => p.teamId === t.id).sort((a,b) => b.glory - a.glory || a.initiative - b.initiative);
              return (
                <div key={t.id} style={{ padding:"10px 0", borderBottom: idx < sortedTeams.length-1 ? "1px solid #1a1a2a" : "none" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6 }}>
                    <div style={{ fontSize:13, fontWeight:700, color:t.color }}>{idx+1}. {t.name}</div>
                    <div style={{ fontSize:14, fontWeight:700, color:"#ffd700" }}>✦{t.glory ?? 0}</div>
                  </div>
                  {t.quest && (
                    <div style={{ marginBottom:6 }}>
                      <div style={{ fontSize:11, color:"#c9a227", fontWeight:600 }}>{t.quest.icon} {t.quest.name}</div>
                      <div style={{ fontSize:10, color:"#777", marginTop:1, lineHeight:1.35 }}>{t.quest.desc}</div>
                    </div>
                  )}
                  {/* Per-player glory adjustment */}
                  {teamPlayers.map(p => (
                    <div key={p.id} style={{ display:"flex", alignItems:"center", gap:6, padding:"3px 0" }}>
                      <div style={{ flex:1, fontSize:11, color:"#bbb", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                        {p.name}
                        {p.pvpAttacks > 0 && (
                          <span title={`${p.pvpAttacks}/3 trahison(s) — ${p.pvpAttacks >= 3 ? "démasqué, ne peut plus trahir" : p.pvpAttacks === 2 ? "équipe révélée à la prochaine" : "encore dans l'ombre"}`}
                            style={{ marginLeft:5, fontSize:10, color: p.pvpAttacks >= 3 ? "#ff5060" : p.pvpAttacks === 2 ? "#e0a060" : "#a08060" }}>
                            🗡️{p.pvpAttacks}/3
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize:11, color:"#ffd700", width:26, textAlign:"right" }}>✦{p.glory}</div>
                      {[-3,-1,1,3].map(delta => (
                        <button key={delta} onClick={() => adjustGlory(p.id, delta)}
                          style={{ background: delta<0 ? "#3a1010" : "#103a10", color: delta<0 ? "#ff8080" : "#80ff80", border:"none", borderRadius:5, padding:"2px 5px", fontSize:10, cursor:"pointer", fontWeight:700 }}>
                          {delta>0 ? `+${delta}` : delta}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT: action panel */}
        <div>
          {!questsAssigned && (
            <Btn onClick={doAssignQuests} color="#2a3a2a" textColor="#a0e0a0" style={{ marginBottom:12 }}>📜 Attribuer les quêtes</Btn>
          )}

          <PlayerStatusPanel lobby={lobby} players={players} actionQueue={actionQueue} teams={teams} />

          <Btn onClick={resolveTurn} disabled={actionQueue.length===0} color="#1a3a1a" textColor="#80ff80" style={{ marginBottom:12 }}>
            ▶ Résoudre le tour ({actionQueue.length} action{actionQueue.length > 1 ? "s" : ""})
          </Btn>

          {/* Active effects */}
          {activeEffects.length > 0 && (
            <div style={{ background:"#12121c", border:"1px solid #3a3a5a", borderRadius:10, padding:"10px 12px", marginBottom:12 }}>
              <div style={{ fontSize:10, fontWeight:700, color:"#666", textTransform:"uppercase", letterSpacing:1, marginBottom:8 }}>Effets actifs</div>
              {activeEffects.map((e, i) => {
                const owner = players.find(p => p.id === e.ownerId);
                const mon = monsters.find(m => m.id === e.monsterId);
                let txt, icon, color;
                if (e.type === "bombe") { icon = "💣"; color = "#ff8060"; txt = `Bombe sur ${mon?.name || "?"} (${e.turnsLeft} tour${e.turnsLeft>1?"s":""})`; }
                else if (e.type === "glacon") { icon = "❄️"; color = "#60c0ff"; txt = `${mon?.name || "?"} gelé (${e.turnsLeft})`; }
                else if (e.type === "rage") { icon = "🧪"; color = "#c080ff"; const fm = monsters.find(m => m.id === e.forcedMonsterId); txt = `${owner?.name} enragé → ${fm?.name || "?"}`; }
                else { icon = "✦"; color = "#aaa"; txt = e.type; }
                return (
                  <div key={i} style={{ display:"flex", alignItems:"center", gap:6, fontSize:11, color, padding:"2px 0" }}>
                    <span>{icon}</span><span>{txt}</span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Turn summary */}
          {turnSummary && (
            <div style={{ background:"#0f1a0f", border:"1px solid #2a5a2a", borderRadius:10, padding:"10px 12px", marginBottom:12 }}>
              <div style={{ fontSize:10, fontWeight:700, color:"#6a9a6a", textTransform:"uppercase", letterSpacing:1, marginBottom:8 }}>📋 Résumé du dernier tour</div>
              {turnSummary.kills.length > 0 ? (
                turnSummary.kills.map((k, i) => (
                  <div key={i} style={{ fontSize:11, color:"#a0e0a0", padding:"2px 0" }}>
                    💀 <span style={{ color: k.teamColor, fontWeight:700 }}>{k.killerName}</span> a vaincu {k.monsterName}
                  </div>
                ))
              ) : <div style={{ fontSize:11, color:"#666" }}>Aucun kill ce tour.</div>}
              <div style={{ fontSize:10, color:"#557", marginTop:6 }}>
                {turnSummary.actionsCount} action{turnSummary.actionsCount>1?"s":""}
                {turnSummary.voidAttacks > 0 && ` · ${turnSummary.voidAttacks} dans le vide`}
                {turnSummary.bombs > 0 && ` · ${turnSummary.bombs} explosion${turnSummary.bombs>1?"s":""}`}
              </div>
            </div>
          )}

          {/* Action queue with manual add/edit (MJ safety net) */}
          <div style={{ background:"#12121c", border:"1px solid #2a2a45", borderRadius:10, padding:"10px 12px", marginBottom:12 }}>
            <div style={{ fontSize:10, fontWeight:700, color:"#666", textTransform:"uppercase", letterSpacing:1, marginBottom:8 }}>⚔ File d'actions du tour</div>

            {/* Existing actions */}
            {actionQueue.length === 0 && <div style={{ fontSize:11, color:"#555", marginBottom:8 }}>Aucune action pour l'instant.</div>}
            {actionQueue.map(a => {
              const p = players.find(x => x.id === a.playerId);
              if (!p) return null;
              const target = a.pvpTargetId
                ? `🗡️ ${players.find(x => x.id === a.pvpTargetId)?.name || "?"}`
                : a.attackMonsterId ? (monsters.find(m => m.id === a.attackMonsterId)?.name || "?") : "—";
              const items = (a.itemIds || []).map(i => itemIcon(i)).join(" ");
              return (
                <div key={a.playerId} className="queue-item" style={{ display:"flex", alignItems:"center", gap:6, padding:"4px 6px", background:"#0d0d14", borderRadius:6, marginBottom:4 }}>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:11, color:"#ccc", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{p.name} → {target} {items}{a.d20 != null ? ` 🎲${a.d20}` : ""}</div>
                  </div>
                  <button onClick={() => startEdit(a.playerId)} style={{ background:"#1a2a3a", color:"#80c0ff", border:"none", borderRadius:4, padding:"2px 6px", fontSize:10, cursor:"pointer" }}>✎</button>
                  <button onClick={() => removeAction(a.playerId)} style={{ background:"#3a1a1a", color:"#ff8080", border:"none", borderRadius:4, padding:"2px 6px", fontSize:10, cursor:"pointer" }}>✕</button>
                </div>
              );
            })}

            {/* Add a player to the queue */}
            {editingPlayerId == null ? (
              playersNotInQueue.length > 0 && (
                <div style={{ marginTop:8 }}>
                  <div style={{ fontSize:10, color:"#666", marginBottom:4 }}>Ajouter un joueur à la file :</div>
                  <Sel label="+ Ajouter un joueur…" value={null} onChange={v => v && startEdit(Number(v))}
                    options={playersNotInQueue.map(p => ({ value:p.id, label:`${p.name} (${clsName(p.classeId)})` }))} />
                </div>
              )
            ) : (
              <div style={{ marginTop:8, padding:"8px", background:"#0d0d14", border:"1px solid #3a3a5a", borderRadius:8 }}>
                <div style={{ fontSize:11, fontWeight:700, color:"#a0c0ff", marginBottom:6 }}>
                  {players.find(p => p.id === editingPlayerId)?.name}
                </div>
                <Sel label="Cible (monstre)…" value={editAtk} onChange={v => setEditAtk(v)}
                  options={aliveMonsters.map(m => ({ value:m.id, label:m.name }))} />
                <div style={{ fontSize:10, color:"#666", margin:"6px 0 4px" }}>Objets :</div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:4 }}>
                  {[...new Set(players.find(p => p.id === editingPlayerId)?.itemsOwned || [])].map(it => {
                    const on = editItems.includes(it);
                    return (
                      <button key={it} onClick={() => setEditItems(prev => on ? prev.filter(x=>x!==it) : [...prev, it])}
                        style={{ background: on ? "#1a3a4a" : "#1a1a2a", color: on ? "#80c0ff" : "#888", border:`1px solid ${on ? "#4080a0" : "#333"}`, borderRadius:5, padding:"3px 7px", fontSize:10, cursor:"pointer" }}>
                        {itemIcon(it)} {it}
                      </button>
                    );
                  })}
                </div>
                {currentEvent?.mechanic === "d20" && (
                  <input type="number" min="1" max="20" value={editD20} onChange={e => setEditD20(e.target.value)} placeholder="🎲 Jet d20 (1-20)"
                    style={{ width:"100%", marginTop:6, background:"#111", border:"1px solid #5a4a2a", color:"#fff", borderRadius:6, padding:"5px 8px", fontSize:12, boxSizing:"border-box" }} />
                )}
                <div style={{ display:"flex", gap:5, marginTop:8 }}>
                  <button onClick={() => { setEditingPlayerId(null); setEditAtk(null); setEditItems([]); setEditItemMons({}); setEditD20(""); }} style={{ flex:1, background:"#2a2a3a", color:"#999", border:"none", borderRadius:6, padding:"6px", fontSize:11, cursor:"pointer" }}>Annuler</button>
                  <button onClick={saveEdit} style={{ flex:1, background:"#2a4a2a", color:"#a0e0a0", border:"none", borderRadius:6, padding:"6px", fontSize:11, cursor:"pointer", fontWeight:700 }}>✓ Valider</button>
                </div>
              </div>
            )}
          </div>

          {/* Vote */}
          <VotePanel vote={vote} voteTally={voteTally} voteCount={voteCount} totalVoters={players.length}
            onStart={startTeamVote} onClose={closeVote} />

          {/* Give item */}
          <div style={{ background:"#12121c", border:"1px solid #2a2a45", borderRadius:10, padding:"10px 12px", marginBottom:12 }}>
            <div style={{ fontSize:10, fontWeight:700, color:"#666", textTransform:"uppercase", letterSpacing:1, marginBottom:8 }}>Donner un objet</div>
            <select value={selItem} onChange={e => setSelItem(e.target.value)} style={{ width:"100%", background:"#111", border:"1px solid #444", color:"#fff", borderRadius:6, padding:"5px 8px", fontSize:12, marginBottom:6 }}>
              {ITEMS_LIST.map(i => <option key={i} value={i}>{itemIcon(i)} {i}</option>)}
            </select>
            <Sel label="Donner à…" value={itemTarget} onChange={v => setItemTarget(v?Number(v):null)}
              options={players.map(p => ({ value:p.id, label:p.name }))} />
            <Btn onClick={giveItem} disabled={!itemTarget} color="#1a2a3a" textColor="#60c0ff" style={{ marginTop:5 }}>Attribuer</Btn>
          </div>

          {/* Logs */}
          <div style={{ background:"#0d0d14", border:"1px solid #2a2a45", borderRadius:10, padding:"10px 12px", maxHeight:300, overflowY:"auto" }}>
            <div style={{ fontSize:10, fontWeight:700, color:"#666", textTransform:"uppercase", letterSpacing:1, marginBottom:8 }}>Journal</div>
            {logs.slice(0, 30).map((l, i) => {
              // MJ sees the full detail: strip only the technical markers, keep the info.
              const shown = l.replace("[mj-only] ", "").replace(/\[mj:\s*([^\]]*)\]/g, "($1)");
              return <div key={i} style={{ fontSize:10, color:"#888", padding:"2px 0", lineHeight:1.4 }}>{shown}</div>;
            })}
          </div>

          {/* Reset */}
          <button onClick={() => { if(confirm("Réinitialiser toute la partie ?")) { resetSave(); socketRef.current?.emit("state:reset"); window.location.reload(); } }}
            style={{ width:"100%", marginTop:12, background:"#1a0d0d", color:"#a04040", border:"1px solid #3a1a1a", borderRadius:8, padding:"8px", fontSize:11, cursor:"pointer" }}>
            🗑️ Réinitialiser la partie
          </button>
        </div>
      </div>

      {/* Reward modal */}
      {currentReward && (
        <RewardModal reward={currentReward} onConfirm={confirmReward} players={players} />
      )}
    </div>
  );
}

// ── Reward modal (handles both kill rewards and d20 loot bonus) ────────────────
// Parses the monster's default reward (e.g. "Bombe ×2") into per-item quantities,
// pre-fills the glory from the monster's value, and lets the MJ adjust both.
function RewardModal({ reward, onConfirm, players }) {
  const isLoot = !!reward.lootBonus;
  const monster = reward.monster;

  // Build initial quantities from the monster's reward string.
  const initialQty = () => {
    const q = {};
    if (isLoot) return q;
    const raw = monster?.reward;
    if (raw && raw !== "—" && raw !== "") {
      const m = raw.match(/^(.*?)\s*×\s*(\d+)$/); // "Bombe ×2"
      if (m) { const name = m[1].trim(); if (ITEMS_LIST.includes(name)) q[name] = parseInt(m[2], 10); }
      else if (ITEMS_LIST.includes(raw)) q[raw] = 1;
    }
    return q;
  };
  const [qty, setQty] = useState(initialQty);
  const [glory, setGlory] = useState(isLoot ? 0 : (monster?.glory ?? 0));

  const changeQty = (name, delta) => setQty(prev => {
    const next = { ...prev };
    const v = (next[name] || 0) + delta;
    if (v <= 0) delete next[name]; else next[name] = v;
    return next;
  });

  // Flatten quantities into a list of item names (duplicates allowed).
  const chosenItems = Object.entries(qty).flatMap(([name, n]) => Array(n).fill(name));

  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.9)", zIndex:800, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
      <div style={{ background:"#15151f", border:`1px solid ${isLoot ? "#6a5a2a" : "#3a3a5a"}`, borderRadius:14, padding:"24px 22px", maxWidth:360, width:"100%" }}>
        <div style={{ textAlign:"center", marginBottom:16 }}>
          <div style={{ fontSize:32, marginBottom:6 }}>{isLoot ? "🎲" : "🎁"}</div>
          <div style={{ fontSize:16, fontWeight:700, color: isLoot ? "#e0c060" : "#c9a227" }}>
            {isLoot ? `Butin du 20 !` : `${monster?.name} vaincu !`}
          </div>
          <div style={{ fontSize:12, color:"#999", marginTop:2 }}>
            {isLoot ? `${reward.player.name} choisit son objet bonus` : `Récompense pour ${reward.player.name}`}
          </div>
        </div>

        <div style={{ fontSize:11, color:"#888", marginBottom:8 }}>Objet(s) à donner :</div>
        <div style={{ display:"flex", flexDirection:"column", gap:5, marginBottom:14 }}>
          {ITEMS_LIST.map(name => {
            const n = qty[name] || 0;
            const active = n > 0;
            return (
              <div key={name} style={{ display:"flex", alignItems:"center", gap:8, padding:"6px 10px", background: active ? "#1a2a3a" : "#0d0d14", border:`1px solid ${active ? "#4080a0" : "#2a2a40"}`, borderRadius:8 }}>
                <span style={{ flex:1, fontSize:13, color: active ? "#a0c0ff" : "#ccc" }}>{itemIcon(name)} {name}</span>
                <button onClick={() => changeQty(name, -1)} disabled={n===0} style={{ background: n===0 ? "#151520" : "#2a1a1a", color: n===0 ? "#444" : "#c08080", border:"none", borderRadius:5, width:24, height:24, cursor: n===0?"default":"pointer", fontSize:14, fontWeight:700 }}>−</button>
                <span style={{ width:18, textAlign:"center", fontSize:13, color: active ? "#fff" : "#555", fontWeight:700 }}>{n}</span>
                <button onClick={() => changeQty(name, +1)} style={{ background:"#1a2a1a", color:"#80c080", border:"none", borderRadius:5, width:24, height:24, cursor:"pointer", fontSize:14, fontWeight:700 }}>+</button>
              </div>
            );
          })}
        </div>

        {!isLoot && (
          <div style={{ marginBottom:14 }}>
            <div style={{ fontSize:11, color:"#888", marginBottom:5 }}>Gloire : {glory > 0 ? "+" : ""}{glory}{monster?.bonusGlory ? ` (+${monster.bonusGlory} prime cachée)` : ""}</div>
            <div style={{ display:"flex", gap:5 }}>
              <button onClick={() => setGlory(g => g-1)} style={{ flex:1, background:"#2a1a1a", color:"#c08080", border:"none", borderRadius:6, padding:"6px", cursor:"pointer" }}>−1</button>
              <button onClick={() => setGlory(g => g+1)} style={{ flex:1, background:"#1a2a1a", color:"#80c080", border:"none", borderRadius:6, padding:"6px", cursor:"pointer" }}>+1</button>
            </div>
          </div>
        )}

        <button onClick={() => onConfirm(chosenItems, glory, { bonusGlory: reward.bonusGlory || (monster?.bonusGlory) || 0 })}
          style={{ width:"100%", background:"#3a6a3a", color:"#fff", border:"none", borderRadius:10, padding:"12px 0", fontSize:14, fontWeight:700, cursor:"pointer" }}>
          Confirmer
        </button>
      </div>
    </div>
  );
}
