export function makePlayer(o = {}) {
  return { id:1, name:"P1", teamId:"ganja", glory:5, classeId:null, initiative:10, hasAttackedThisPhase:false, kills:0, itemsOwned:[], pvpAttacks:0, zeroReturns:0, wasZero:false, lastKill:null, ksCount:0, voidCount:0, coupDeGrace:0, ...o };
}
export function makeMonster(o = {}) {
  return { id:"m1", name:"Test Monster", hp:30, maxHp:30, reward:"", glory:1, hidden:false, ...o };
}
export function makeAction(o = {}) {
  return { playerId:1, attackMonsterId:null, itemId:null, itemMonsterId:null, amstram:false, ...o };
}
export function makeInput(o = {}) {
  return { actionQueue:[], players:[], monsters:[], effects:[], currentEvent:null, bountyMonsterId:null, phase:0, bossSpawned:false, ...o };
}
