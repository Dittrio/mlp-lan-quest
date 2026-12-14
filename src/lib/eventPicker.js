import { EVENTS } from "../data/events.js";
export const EXCLUDED_BY_PHASE = { 0: [4, 7, 9, 8], 6: [2, 5] };

// Events allowed for a given phase (excludes the phase-forbidden ones).
function allowedForPhase(phaseIndex) {
  const excluded = EXCLUDED_BY_PHASE[phaseIndex] || [];
  return EVENTS.filter(e => !excluded.includes(e.id));
}

// Picks a random event for the phase that hasn't been used yet.
// When every allowed event has already been used, the deck is reshuffled:
// we pick from the full allowed pool again (avoiding an immediate repeat of the
// current event when possible). Returns { event, cycled } — cycled=true means
// the deck was exhausted and reset, so the caller can restart usedEventIds.
export function pickEvent(phaseIndex, usedEventIds = [], currentEventId = null) {
  const allowed = allowedForPhase(phaseIndex);
  if (allowed.length === 0) return null;

  const fresh = allowed.filter(e => !usedEventIds.includes(e.id));
  if (fresh.length > 0) {
    return { event: fresh[Math.floor(Math.random() * fresh.length)], cycled: false };
  }

  // Deck exhausted → reshuffle. Avoid repeating the current event if we can.
  let pool = allowed;
  if (allowed.length > 1 && currentEventId != null) {
    pool = allowed.filter(e => e.id !== currentEventId);
  }
  return { event: pool[Math.floor(Math.random() * pool.length)], cycled: true };
}
