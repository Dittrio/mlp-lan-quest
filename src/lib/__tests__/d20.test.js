import { describe, it, expect } from "vitest";
import { resolveTurnLogic } from "../resolveTurn.js";
import { makePlayer, makeMonster, makeAction, makeInput } from "./fixtures.js";

const D20 = { mechanic: "d20" };

// Player action shape as sent from the phone, plus a d20 roll.
function d20Action(o = {}) {
  return { playerId: 1, attackMonsterId: null, itemIds: [], itemMonsterIds: {}, amstram: false, d20: null, ...o };
}

describe("Mais joue — d20 multiplier tiers", () => {
  it("roll 1 → 0 damage", () => {
    const r = resolveTurnLogic(makeInput({
      currentEvent: D20,
      players: [makePlayer({ id: 1 })],
      monsters: [makeMonster({ id: "m1", hp: 30 })],
      actionQueue: [d20Action({ playerId: 1, attackMonsterId: "m1", d20: 1 })],
    }));
    expect(r.monsters[0].hp).toBe(30); // no damage
  });

  it("roll 2-6 → half damage, rounded UP (3 → 2)", () => {
    const r = resolveTurnLogic(makeInput({
      currentEvent: D20,
      players: [makePlayer({ id: 1 })],
      monsters: [makeMonster({ id: "m1", hp: 30 })],
      actionQueue: [d20Action({ playerId: 1, attackMonsterId: "m1", d20: 4 })],
    }));
    // base 3 × 0.5 = 1.5 → ceil = 2
    expect(r.monsters[0].hp).toBe(28);
  });

  it("roll 7-15 → normal damage (3)", () => {
    const r = resolveTurnLogic(makeInput({
      currentEvent: D20,
      players: [makePlayer({ id: 1 })],
      monsters: [makeMonster({ id: "m1", hp: 30 })],
      actionQueue: [d20Action({ playerId: 1, attackMonsterId: "m1", d20: 10 })],
    }));
    expect(r.monsters[0].hp).toBe(27);
  });

  it("roll 16-19 → 1.5× rounded UP (3 → 5)", () => {
    const r = resolveTurnLogic(makeInput({
      currentEvent: D20,
      players: [makePlayer({ id: 1 })],
      monsters: [makeMonster({ id: "m1", hp: 30 })],
      actionQueue: [d20Action({ playerId: 1, attackMonsterId: "m1", d20: 17 })],
    }));
    // base 3 × 1.5 = 4.5 → ceil = 5
    expect(r.monsters[0].hp).toBe(25);
  });

  it("roll 20 → double damage (3 → 6)", () => {
    const r = resolveTurnLogic(makeInput({
      currentEvent: D20,
      players: [makePlayer({ id: 1 })],
      monsters: [makeMonster({ id: "m1", hp: 30 })],
      actionQueue: [d20Action({ playerId: 1, attackMonsterId: "m1", d20: 20 })],
    }));
    expect(r.monsters[0].hp).toBe(24);
  });
});

describe("Mais joue — all-or-nothing with items (Dague included in multiplier)", () => {
  it("Dague + roll 20 → (3+3)×2 = 12", () => {
    const r = resolveTurnLogic(makeInput({
      currentEvent: D20,
      players: [makePlayer({ id: 1, itemsOwned: ["Dague"] })],
      monsters: [makeMonster({ id: "m1", hp: 30 })],
      actionQueue: [d20Action({ playerId: 1, attackMonsterId: "m1", itemIds: ["Dague"], d20: 20 })],
    }));
    expect(r.monsters[0].hp).toBe(18); // 30 - 12
  });

  it("Dague + roll 1 → 0 damage despite the dagger", () => {
    const r = resolveTurnLogic(makeInput({
      currentEvent: D20,
      players: [makePlayer({ id: 1, itemsOwned: ["Dague"] })],
      monsters: [makeMonster({ id: "m1", hp: 30 })],
      actionQueue: [d20Action({ playerId: 1, attackMonsterId: "m1", itemIds: ["Dague"], d20: 1 })],
    }));
    expect(r.monsters[0].hp).toBe(30);
  });

  it("Coup de Maître (9 base) + roll 16-19 → 9×1.5 = 14 (ceil of 13.5)", () => {
    const r = resolveTurnLogic(makeInput({
      currentEvent: D20,
      players: [makePlayer({ id: 1, itemsOwned: ["Dague", "Ciblage prioritaire"] })],
      monsters: [makeMonster({ id: "m1", hp: 30 })],
      actionQueue: [d20Action({ playerId: 1, attackMonsterId: "m1", itemIds: ["Dague", "Ciblage prioritaire"], d20: 18 })],
    }));
    // base 9 × 1.5 = 13.5 → ceil = 14
    expect(r.monsters[0].hp).toBe(16);
  });
});

describe("Mais joue — roll of 1 malus (next player by glory)", () => {
  it("next player (glory ≤) loses 3", () => {
    const r = resolveTurnLogic(makeInput({
      currentEvent: D20,
      players: [
        makePlayer({ id: 1, name: "High", glory: 20 }),
        makePlayer({ id: 2, name: "Mid", glory: 10 }),
      ],
      monsters: [makeMonster({ id: "m1", hp: 30 })],
      actionQueue: [d20Action({ playerId: 1, attackMonsterId: "m1", d20: 1 })],
    }));
    expect(r.players.find(p => p.id === 2).glory).toBe(7); // 10 - 3
    expect(r.players.find(p => p.id === 1).glory).toBe(20); // roller untouched
  });

  it("last player rolls 1 → everyone loses 3", () => {
    const r = resolveTurnLogic(makeInput({
      currentEvent: D20,
      players: [
        makePlayer({ id: 1, name: "High", glory: 20 }),
        makePlayer({ id: 2, name: "Low", glory: 5 }),
      ],
      monsters: [makeMonster({ id: "m1", hp: 30 })],
      actionQueue: [d20Action({ playerId: 2, attackMonsterId: "m1", d20: 1 })],
    }));
    // Low is last by glory → everyone -3
    expect(r.players.find(p => p.id === 1).glory).toBe(17);
    expect(r.players.find(p => p.id === 2).glory).toBe(2);
  });

  it("glory never goes below 0 from the malus", () => {
    const r = resolveTurnLogic(makeInput({
      currentEvent: D20,
      players: [
        makePlayer({ id: 1, name: "High", glory: 20 }),
        makePlayer({ id: 2, name: "Broke", glory: 2 }),
      ],
      monsters: [makeMonster({ id: "m1", hp: 30 })],
      actionQueue: [d20Action({ playerId: 1, attackMonsterId: "m1", d20: 1 })],
    }));
    expect(r.players.find(p => p.id === 2).glory).toBe(0);
  });
});

describe("Mais joue — roll of 20 loot bonus", () => {
  it("marks a lootBonus reward for the roller", () => {
    const r = resolveTurnLogic(makeInput({
      currentEvent: D20,
      players: [makePlayer({ id: 1, name: "Lucky" })],
      monsters: [makeMonster({ id: "m1", hp: 30 })],
      actionQueue: [d20Action({ playerId: 1, attackMonsterId: "m1", d20: 20 })],
    }));
    const loot = r.rewards.find(x => x.lootBonus);
    expect(loot).toBeDefined();
    expect(loot.player.name).toBe("Lucky");
  });

  it("lootBonus is NOT counted as a kill in the summary", () => {
    const r = resolveTurnLogic(makeInput({
      currentEvent: D20,
      players: [makePlayer({ id: 1 })],
      monsters: [makeMonster({ id: "m1", hp: 30 })],
      actionQueue: [d20Action({ playerId: 1, attackMonsterId: "m1", d20: 20 })],
    }));
    expect(r.summary.kills.length).toBe(0); // monster survived, and loot isn't a kill
  });
});

describe("Mais joue — a killing blow with d20 still works", () => {
  it("roll 20 doubling can finish a monster and reward the kill", () => {
    const r = resolveTurnLogic(makeInput({
      currentEvent: D20,
      players: [makePlayer({ id: 1, name: "Finisher" })],
      monsters: [makeMonster({ id: "m1", hp: 6 })],
      actionQueue: [d20Action({ playerId: 1, attackMonsterId: "m1", d20: 20 })],
    }));
    expect(r.monsters[0].hp).toBe(0);
    // one kill reward + one loot bonus
    expect(r.rewards.some(x => x.lootBonus)).toBe(true);
    expect(r.rewards.some(x => !x.lootBonus && x.monster.id === "m1")).toBe(true);
    expect(r.summary.kills.length).toBe(1);
  });
});
