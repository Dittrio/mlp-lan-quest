import { describe, it, expect } from "vitest";
import { pickEvent } from "../eventPicker.js";

describe("pickEvent — recyclage du paquet", () => {
  it("ne renvoie jamais null tant qu'il existe des événements autorisés", () => {
    let used = [];
    for (let i = 0; i < 30; i++) {
      const res = pickEvent(2, used, null);
      expect(res).not.toBeNull();
      used = res.cycled ? [res.event.id] : [...used, res.event.id];
    }
  });

  it("signale cycled=true quand le paquet est épuisé puis relancé", () => {
    // On simule un paquet déjà entièrement utilisé (phase 2, 11 events)
    const allIds = [1,2,3,4,5,6,7,8,9,10,11];
    const res = pickEvent(2, allIds, 1);
    expect(res.cycled).toBe(true);
    expect(res.event).toBeDefined();
    expect(res.event.id).not.toBe(1); // évite de répéter l'événement courant
  });

  it("respecte les exclusions de phase même après recyclage", () => {
    // Phase 0 exclut 4,7,8,9 → autorisés: 1,2,3,5,6,10,11. Paquet épuisé → recycle.
    const usedAll = [1,2,3,5,6,10,11];
    const res = pickEvent(0, usedAll, null);
    expect(res.cycled).toBe(true);
    expect([4,7,8,9]).not.toContain(res.event.id);
  });

  it("ne propose jamais un événement exclu de la phase (tirage normal)", () => {
    for (let i = 0; i < 20; i++) {
      const res = pickEvent(0, [], null);
      expect([4,7,8,9]).not.toContain(res.event.id);
    }
  });
});
