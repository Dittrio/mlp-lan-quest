import { describe, it, expect } from "vitest";
import { resolveTurnLogic } from "../resolveTurn.js";
import { makePlayer, makeMonster, makeInput } from "./fixtures.js";

describe("Potion de Rage — ciblage joueur via itemMonsterIds", () => {
  it("détourne l'attaque de la victime vers un monstre", () => {
    const r = resolveTurnLogic(makeInput({
      players: [
        makePlayer({ id:1, name:"Craby", itemsOwned:["Potion de Rage"] }),
        makePlayer({ id:2, name:"Thib" }),
      ],
      monsters: [ makeMonster({ id:"troll", name:"Troll", hp:36, maxHp:36 }) ],
      actionQueue: [
        // Craby asperge Thib (id 2) — cible dans itemMonsterIds
        { playerId:1, attackMonsterId:null, itemIds:["Potion de Rage"], itemMonsterIds:{ "Potion de Rage": 2 } },
        // Thib voulait ne rien faire mais sera forcé de frapper
        { playerId:2, attackMonsterId:"troll", itemIds:[], itemMonsterIds:{} },
      ],
    }));
    const applied = r.logs.some(l => l.includes("asperge") && l.includes("Thib"));
    expect(applied).toBe(true);
  });
});
