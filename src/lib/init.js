import { TEAMS_RAW } from "../data/config.js";
import { QUESTS_POOL } from "../data/quests.js";

export function initPlayers() {
  let pid = 1;
  return TEAMS_RAW.flatMap(t =>
    t.players.map((name, i) => ({
      id: pid++, name, teamId: t.id,
      glory: i === 0 ? 4 : 3,
      classeId: null, initiative: 99,
      hasAttackedThisPhase: false,
      kills: 0, itemsOwned: [], pvpAttacks: 0, zeroReturns: 0, wasZero: false, lastKill: null, ksCount: 0, voidCount: 0, coupDeGrace: 0,
    }))
  );
}
export function initTeams() {
  return TEAMS_RAW.map(t => ({ ...t, glory: 10, quest: null, questDone: false }));
}
export function initMonsters(phaseData) {
  return phaseData.monsters.map(m => {
    if (m.hiddenHpOptions) {
      const chosen = m.hiddenHpOptions[Math.floor(Math.random() * m.hiddenHpOptions.length)];
      return { ...m, hp: chosen, maxHp: chosen };
    }
    return { ...m };
  });
}
export function assignQuests(teams, players) {
  const hasBarde = players.some(p => p.classeId === "barde");
  let pool = QUESTS_POOL.filter(q => !q.auto).map(q => ({ ...q }));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return teams.map((t, i) => {
    const bardeInTeam = hasBarde && players.filter(p => p.teamId === t.id && p.classeId === "barde").length > 0;
    if (bardeInTeam) return { ...t, quest: QUESTS_POOL.find(q => q.id === "barde_quest"), questDone: false };
    return { ...t, quest: pool[i] || null, questDone: false };
  });
}
export function hpColor(pct) {
  return pct > 0.6 ? "#4caf50" : pct > 0.3 ? "#ff9800" : "#f44336";
}
