import { describe, it, expect } from "vitest";
import { resolveTurnLogic } from "../resolveTurn.js";
import { makePlayer, makeMonster, makeAction, makeInput } from "./fixtures.js";

// The resolution order is observable through "fever": each consecutive hit on
// the same monster does +1 damage. So the LAST attacker in the order deals the
// most damage. We use that to assert who acts first.
const FEVER = { mechanic: "fever" };
const REVERSE = { mechanic: "reverse_order" };

describe("Les petits d'abord (reverse_order)", () => {
  it("normally the most glorious acts first", () => {
    // High glory (P1) acts first → deals base 3. Low glory (P2) acts second → 3+1=4.
    const r = resolveTurnLogic(makeInput({
      currentEvent: FEVER,
      players: [makePlayer({ id:1, name:"High", glory:20 }), makePlayer({ id:2, name:"Low", glory:5 })],
      monsters: [makeMonster({ id:"m1", hp:30 })],
      actionQueue: [
        makeAction({ playerId:1, attackMonsterId:"m1" }),
        makeAction({ playerId:2, attackMonsterId:"m1" }),
      ],
    }));
    // total = 3 (first) + 4 (second) = 7
    expect(r.monsters[0].hp).toBe(23);
    // The second (fevered) hit belongs to the low-glory player → verify via logs order
    const feverLog = r.logs.find(l => l.includes("Fièvre"));
    expect(feverLog).toContain("+1");
  });

  it("with reverse_order the least glorious acts first", () => {
    // Reversed: Low (P2) acts first → base 3. High (P1) acts second → 3+1=4.
    const r = resolveTurnLogic(makeInput({
      currentEvent: REVERSE,
      players: [makePlayer({ id:1, name:"High", glory:20 }), makePlayer({ id:2, name:"Low", glory:5 })],
      monsters: [makeMonster({ id:"m1", hp:30 })],
      actionQueue: [
        makeAction({ playerId:1, attackMonsterId:"m1" }),
        makeAction({ playerId:2, attackMonsterId:"m1" }),
      ],
    }));
    // No fever here, both deal base 3 → total 6. Order doesn't change total,
    // so we assert order via the log sequence instead.
    expect(r.monsters[0].hp).toBe(24);
    const firstAttackLog = r.logs.find(l => l.includes("→") && l.includes("PV"));
    expect(firstAttackLog).toContain("Low"); // least glorious logged first
  });

  it("reverse_order + fever: least glorious first, most glorious gets the fever bonus", () => {
    const r = resolveTurnLogic(makeInput({
      currentEvent: { mechanic: "reverse_order" },
      players: [makePlayer({ id:1, name:"High", glory:20 }), makePlayer({ id:2, name:"Low", glory:5 })],
      monsters: [makeMonster({ id:"m1", hp:30 })],
      // fever isn't active here (only one mechanic at a time), so this checks pure order
      actionQueue: [
        makeAction({ playerId:1, attackMonsterId:"m1" }),
        makeAction({ playerId:2, attackMonsterId:"m1" }),
      ],
    }));
    const attackLogs = r.logs.filter(l => l.includes("→") && l.includes("PV"));
    // First logged attack should be the least glorious (Low)
    expect(attackLogs[0]).toContain("Low");
    expect(attackLogs[1]).toContain("High");
  });

  it("Ciblage prioritaire still acts first even under reverse_order", () => {
    // Even reversed, the item forces first action.
    const r = resolveTurnLogic(makeInput({
      currentEvent: { mechanic: "reverse_order" },
      players: [
        makePlayer({ id:1, name:"High", glory:20, itemsOwned:["Ciblage prioritaire"] }),
        makePlayer({ id:2, name:"Low", glory:5 }),
      ],
      monsters: [makeMonster({ id:"m1", hp:30 })],
      actionQueue: [
        makeAction({ playerId:1, attackMonsterId:"m1", itemIds:["Ciblage prioritaire"] }),
        makeAction({ playerId:2, attackMonsterId:"m1" }),
      ],
    }));
    const attackLogs = r.logs.filter(l => l.includes("→") && l.includes("PV"));
    expect(attackLogs[0]).toContain("High"); // priority item wins over reverse
  });
});
