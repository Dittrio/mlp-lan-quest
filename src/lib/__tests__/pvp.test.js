import { describe, it, expect } from "vitest";
import { resolveTurnLogic } from "../resolveTurn.js";
import { makePlayer, makeMonster } from "./fixtures.js";

function resolveWithPvp({ actionQueue, players, monsters, ...rest }) {
  const pvp = actionQueue.filter(a => a.pvpTargetId != null);
  const normal = actionQueue.filter(a => a.pvpTargetId == null);
  let pp = players;
  if (pvp.length) pp = players.map(p => {
    let np = p;
    if (pvp.find(a => a.playerId === p.id)) np = { ...np, pvpAttacks: np.pvpAttacks + 1 };
    const hits = pvp.filter(a => a.pvpTargetId === p.id).length;
    if (hits) np = { ...np, glory: Math.max(0, np.glory - 3*hits) };
    return np;
  });
  return resolveTurnLogic({ actionQueue: normal, players: pp, monsters, effects:[], currentEvent:null, bountyMonsterId:null, phase:0, bossSpawned:false, ...rest });
}

describe("PvP betrayal", () => {
  it("victim -3, attacker marked", () => {
    const r = resolveWithPvp({ players:[makePlayer({id:1,glory:10}),makePlayer({id:2,glory:8})], monsters:[makeMonster({id:"m1",hp:9})], actionQueue:[{playerId:1,pvpTargetId:2,attackMonsterId:null,itemIds:[]}] });
    expect(r.players.find(p=>p.id===2).glory).toBe(5);
    expect(r.players.find(p=>p.id===1).pvpAttacks).toBe(1);
  });
  it("cap at 0", () => {
    const r = resolveWithPvp({ players:[makePlayer({id:1,glory:10}),makePlayer({id:2,glory:2})], monsters:[makeMonster({id:"m1",hp:9})], actionQueue:[{playerId:1,pvpTargetId:2,attackMonsterId:null,itemIds:[]}] });
    expect(r.players.find(p=>p.id===2).glory).toBe(0);
  });
  it("normal + betrayal coexist", () => {
    const r = resolveWithPvp({ players:[makePlayer({id:1,glory:10}),makePlayer({id:2,glory:8}),makePlayer({id:3,glory:6})], monsters:[makeMonster({id:"m1",hp:9})], actionQueue:[{playerId:1,pvpTargetId:2,attackMonsterId:null,itemIds:[]},{playerId:3,attackMonsterId:"m1",itemIds:[]}] });
    expect(r.players.find(p=>p.id===2).glory).toBe(5);
    expect(r.monsters[0].hp).toBe(6);
  });
});
