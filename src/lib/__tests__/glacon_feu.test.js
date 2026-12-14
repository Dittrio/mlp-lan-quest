import { describe, it, expect } from "vitest";
import { resolveTurnLogic } from "../resolveTurn.js";
import { makePlayer, makeMonster, makeInput } from "./fixtures.js";

// Simulates the action shape the player now builds: a monster-targeting item
// (Glaçon) gets itemMonsterIds auto-filled with the selected monster.
describe("Glaçon sur Élémentaire de Feu — mort instantanée", () => {
  it("kills e_feu instantly when Glaçon targets it", () => {
    const r = resolveTurnLogic(makeInput({
      players: [makePlayer({ id:1, itemsOwned:["Glaçon"] })],
      monsters: [makeMonster({ id:"e_feu", name:"Élémentaire Feu", hp:18, maxHp:18 })],
      actionQueue: [{
        playerId:1,
        attackMonsterId:"e_feu",       // player selected the fire elemental
        itemIds:["Glaçon"],
        itemMonsterIds:{ "Glaçon":"e_feu" }, // auto-assigned to the selected monster
      }],
    }));
    expect(r.monsters[0].hp).toBe(0);
    expect(r.players[0].kills).toBe(1);
    expect(r.logs.some(l => l.includes("MORT INSTANTANÉE"))).toBe(true);
  });

  it("Glaçon on a normal monster just freezes it (no instant kill)", () => {
    const r = resolveTurnLogic(makeInput({
      players: [makePlayer({ id:1, itemsOwned:["Glaçon"] })],
      monsters: [makeMonster({ id:"sanglier", name:"Sanglier", hp:21, maxHp:21 })],
      actionQueue: [{
        playerId:1,
        attackMonsterId:"sanglier",
        itemIds:["Glaçon"],
        itemMonsterIds:{ "Glaçon":"sanglier" },
      }],
    }));
    expect(r.monsters[0].hp).toBe(21); // frozen, not killed
    // The freeze was applied this turn (logged), then the effect expires at end of turn.
    expect(r.logs.some(l => l.includes("gèle") || l.includes("gelé"))).toBe(true);
    expect(r.players[0].kills).toBe(0); // no instant kill on a normal monster
  });
});
