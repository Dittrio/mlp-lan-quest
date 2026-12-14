import { describe, it, expect } from "vitest";
import { resolveTurnLogic } from "../resolveTurn.js";
import { makePlayer, makeMonster, makeAction, makeInput } from "./fixtures.js";

describe("basic attacks", () => {
  it("3 damage normally", () => {
    const r = resolveTurnLogic(makeInput({ players:[makePlayer({id:1})], monsters:[makeMonster({id:"m1",hp:9})], actionQueue:[makeAction({playerId:1,attackMonsterId:"m1"})] }));
    expect(r.monsters[0].hp).toBe(6);
  });
  it("kill and reward", () => {
    const r = resolveTurnLogic(makeInput({ players:[makePlayer({id:1})], monsters:[makeMonster({id:"m1",hp:3})], actionQueue:[makeAction({playerId:1,attackMonsterId:"m1"})] }));
    expect(r.monsters[0].hp).toBe(0); expect(r.rewards).toHaveLength(1); expect(r.players[0].kills).toBe(1);
  });
  it("void on dead monster", () => {
    const r = resolveTurnLogic(makeInput({ players:[makePlayer({id:1})], monsters:[makeMonster({id:"m1",hp:0})], actionQueue:[makeAction({playerId:1,attackMonsterId:"m1"})] }));
    expect(r.players[0].voidCount).toBe(1);
  });
  it("empty queue unchanged", () => {
    const players=[makePlayer({id:1})];
    const r = resolveTurnLogic(makeInput({ players }));
    expect(r.players).toBe(players); expect(r.summary).toBeNull();
  });
});

describe("items & combos", () => {
  it("Dague +3", () => {
    const r = resolveTurnLogic(makeInput({ players:[makePlayer({id:1,itemsOwned:["Dague"]})], monsters:[makeMonster({id:"m1",hp:9})], actionQueue:[makeAction({playerId:1,attackMonsterId:"m1",itemIds:["Dague"]})] }));
    expect(r.monsters[0].hp).toBe(3);
  });
  it("Glaçon blocks", () => {
    const r = resolveTurnLogic(makeInput({ players:[makePlayer({id:1,itemsOwned:["Glaçon"]}),makePlayer({id:2,glory:1})], monsters:[makeMonster({id:"m1",hp:9})], actionQueue:[makeAction({playerId:1,itemIds:["Glaçon"],itemMonsterIds:{"Glaçon":"m1"}}),makeAction({playerId:2,attackMonsterId:"m1"})] }));
    expect(r.monsters[0].hp).toBe(9);
  });
  it("Dague+Ciblage = 9 (Coup de Maître)", () => {
    const r = resolveTurnLogic(makeInput({ players:[makePlayer({id:1,itemsOwned:["Dague","Ciblage prioritaire"]})], monsters:[makeMonster({id:"m1",hp:12})], actionQueue:[makeAction({playerId:1,attackMonsterId:"m1",itemIds:["Dague","Ciblage prioritaire"]})] }));
    expect(r.monsters[0].hp).toBe(3);
    expect(r.logs.some(l=>l.includes("COUP DE MAÎTRE"))).toBe(true);
  });
  it("Bombe+Glaçon = 20 critique", () => {
    const r = resolveTurnLogic(makeInput({ players:[makePlayer({id:1})], monsters:[makeMonster({id:"m1",hp:25}),makeMonster({id:"m2",hp:9})], effects:[{type:"bombe",monsterId:"m1",ownerId:1,turnsLeft:1,dmg:10},{type:"glacon",monsterId:"m1",ownerId:1,turnsLeft:1}], actionQueue:[makeAction({playerId:1,attackMonsterId:"m2"})] }));
    expect(r.monsters[0].hp).toBe(5);
    expect(r.logs.some(l=>l.includes("CRITIQUE"))).toBe(true);
  });
  it("Glaçon on Élémentaire Feu = instant kill", () => {
    const r = resolveTurnLogic(makeInput({ players:[makePlayer({id:1,itemsOwned:["Glaçon"]})], monsters:[makeMonster({id:"e_feu",name:"Élémentaire Feu",hp:18})], actionQueue:[makeAction({playerId:1,itemIds:["Glaçon"],itemMonsterIds:{"Glaçon":"e_feu"}})] }));
    expect(r.monsters[0].hp).toBe(0); expect(r.players[0].kills).toBe(1);
  });
});

describe("events", () => {
  it("bounty +3", () => {
    const r = resolveTurnLogic(makeInput({ players:[makePlayer({id:1,glory:5})], monsters:[makeMonster({id:"m1",hp:3})], currentEvent:{mechanic:"bounty"}, bountyMonsterId:"m1", actionQueue:[makeAction({playerId:1,attackMonsterId:"m1"})] }));
    expect(r.players[0].glory).toBe(8);
  });
  it("fever cumulative", () => {
    const r = resolveTurnLogic(makeInput({ players:[makePlayer({id:1,glory:30}),makePlayer({id:2,glory:20}),makePlayer({id:3,glory:10})], monsters:[makeMonster({id:"m1",hp:20})], currentEvent:{mechanic:"fever"}, actionQueue:[makeAction({playerId:1,attackMonsterId:"m1"}),makeAction({playerId:2,attackMonsterId:"m1"}),makeAction({playerId:3,attackMonsterId:"m1"})] }));
    expect(r.monsters[0].hp).toBe(8);
  });
  it("boss spawns on clear (phase 3)", () => {
    const r = resolveTurnLogic(makeInput({ phase:2, players:[makePlayer({id:1})], monsters:[makeMonster({id:"sq_soldat",hp:0}),makeMonster({id:"sq_haches",hp:0}),makeMonster({id:"sq_arc",hp:3}),makeMonster({id:"sq_mage",hp:0})], actionQueue:[makeAction({playerId:1,attackMonsterId:"sq_arc"})] }));
    expect(r.monsters.find(m=>m.id==="necro")).toBeDefined();
    expect(r.bossSpawned).toBe(true);
  });
});

describe("boss spawn scoped to phase monsters", () => {
  it("necro spawns when all SKELETONS are dead, even if a survivor from another phase remains", () => {
    // phase 3 (index 2). All skeletons dead, but a leftover Poulet (phase 1) is alive.
    const r = resolveTurnLogic(makeInput({
      phase:2,
      players:[makePlayer({id:1})],
      monsters:[
        makeMonster({id:"poulet1", name:"Poulet", hp:6}), // survivor from phase 1, still alive
        makeMonster({id:"sq_soldat", hp:0}),
        makeMonster({id:"sq_haches", hp:0}),
        makeMonster({id:"sq_arc", hp:3}),
        makeMonster({id:"sq_mage", hp:0}),
      ],
      actionQueue:[makeAction({playerId:1, attackMonsterId:"sq_arc"})], // kill last skeleton
    }));
    expect(r.monsters.find(m => m.id === "necro")).toBeDefined(); // necro appears
    expect(r.bossSpawned).toBe(true);
    expect(r.monsters.find(m => m.id === "poulet1").hp).toBe(6); // survivor untouched
  });

  it("necro does NOT spawn while a skeleton is still alive", () => {
    const r = resolveTurnLogic(makeInput({
      phase:2,
      players:[makePlayer({id:1})],
      monsters:[
        makeMonster({id:"sq_soldat", hp:5}),
        makeMonster({id:"sq_arc", hp:3}),
      ],
      actionQueue:[makeAction({playerId:1, attackMonsterId:"sq_arc"})], // sq_soldat still alive after
    }));
    expect(r.monsters.find(m => m.id === "necro")).toBeUndefined();
    expect(r.bossSpawned).toBe(false);
  });
});
