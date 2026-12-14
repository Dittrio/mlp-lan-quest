const KEYS = [
  "lq_phase","lq_tour","lq_monsters","lq_bossSpawned","lq_players","lq_teams",
  "lq_questsAssigned","lq_killHistory","lq_pubSnapshot","lq_activeEffects",
  "lq_currentEvent","lq_usedEventIds","lq_bountyMonsterId","lq_actionQueue",
  "lq_introShown","lq_fogActive",
];
export function loadJSON(key, fallback) {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
}
export function saveJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}
export function clearAll() {
  KEYS.forEach(k => { try { localStorage.removeItem(k); } catch {} });
}
