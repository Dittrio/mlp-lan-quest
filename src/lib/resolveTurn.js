// Turn resolution — pure functions

import { PHASES } from "../data/phases.js";

function getItemIds(action) {
  if (Array.isArray(action.itemIds)) return action.itemIds.filter(Boolean);
  if (action.itemId) return [action.itemId];
  return [];
}

function getItemTarget(action, itemName) {
  if (action.itemMonsterIds && action.itemMonsterIds[itemName] !== undefined) {
    return action.itemMonsterIds[itemName];
  }
  return action.itemMonsterId;
}

// ── "Mais joue !" d20 multiplier ─────────────────────────────────────────────
// Returns a multiplier for the given d20 roll (1-20).
//   1     → 0    (and triggers the malus, handled separately)
//   2-6   → 0.5
//   7-15  → 1
//   16-19 → 1.5
//   20    → 2   (and grants a loot bonus, handled separately)
function d20Multiplier(roll) {
  if (roll == null) return 1;
  if (roll === 1) return 0;
  if (roll <= 6) return 0.5;
  if (roll <= 15) return 1;
  if (roll <= 19) return 1.5;
  return 2;
}

function sortActions(actionQueue, players, currentEvent) {
  const reversed = currentEvent?.mechanic === "reverse_order";
  return [...actionQueue].sort((a, b) => {
    const pa = players.find(p => p.id === a.playerId);
    const pb = players.find(p => p.id === b.playerId);
    if (!pa || !pb) return 0;
    // Ciblage prioritaire always acts first, regardless of the event.
    const aPrio = getItemIds(a).includes("Ciblage prioritaire") ? 1 : 0;
    const bPrio = getItemIds(b).includes("Ciblage prioritaire") ? 1 : 0;
    if (bPrio !== aPrio) return bPrio - aPrio;
    // "Les petits d'abord": the least glorious act first (glory ascending),
    // then initiative. Otherwise: most glorious first (glory descending).
    const gloryOrder = reversed ? (pa.glory - pb.glory) : (pb.glory - pa.glory);
    return gloryOrder || (pa.initiative - pb.initiative);
  });
}

function applyItem(action, ctx) {
  const { player, players, monsters, effects, logs, rewards } = ctx;
  const itemIds = getItemIds(action);
  if (itemIds.length === 0) return ctx;

  let currentItems = [...player.itemsOwned];
  let newEffects = [...effects];
  let newLogs = [...logs];
  let newMonsters = monsters;
  let newRewards = rewards;
  let killedByItem = false;

  for (const itemId of itemIds) {
    const itemIdx = currentItems.indexOf(itemId);
    if (itemIdx < 0) continue;
    currentItems.splice(itemIdx, 1);

    if (itemId === "Bombe") {
      const target = getItemTarget(action, "Bombe");
      if (target) {
        newEffects.push({ type:"bombe", monsterId: target, ownerId: player.id, turnsLeft: 2, dmg: 10 });
        const m = monsters.find(x => x.id === target);
        newLogs.push(`[mj-only] 💣 ${player.name} pose une Bombe sur ${m?.name}`);
      }
    } else if (itemId === "Glaçon") {
      const target = getItemTarget(action, "Glaçon");
      if (target) {
        const m = newMonsters.find(x => x.id === target);
        if (m && m.id === "e_feu" && (m.hp === null || m.hp > 0)) {
          newMonsters = newMonsters.map(x => x.id === target ? { ...x, hp: 0 } : x);
          newRewards = [...newRewards, { monster: { ...m, hp: 0 }, player, killedWithItem: true }];
          killedByItem = true;
          newLogs.push(`❄️🔥 ${player.name} éteint l'${m.name} avec un Glaçon — MORT INSTANTANÉE !`);
        } else if (m) {
          newEffects.push({ type:"glacon", monsterId: target, ownerId: player.id, turnsLeft: 1 });
          newLogs.push(`❄️ ${player.name} gèle ${m.name}`);
        }
      }
    } else if (itemId === "Potion de Rage") {
      const target = getItemTarget(action, "Potion de Rage");
      const targetPlayer = players.find(p => p.id === Number(target));
      if (targetPlayer) {
        const alive = monsters.filter(m => m.hp === null || m.hp > 0);
        if (alive.length > 0) {
          const randomMon = alive[Math.floor(Math.random() * alive.length)];
          newEffects.push({ type:"rage", ownerId: targetPlayer.id, forcedMonsterId: randomMon.id });
          newLogs.push(`🧪 ${player.name} asperge ${targetPlayer.name} d'une Potion de Rage ! [mj: il devra frapper ${randomMon.name}]`);
        }
      }
    } else if (itemId === "Ciblage prioritaire") {
      newLogs.push(`🎯 ${player.name} utilise Ciblage prioritaire`);
    }
  }

  const newPlayers = players.map(p => {
    if (p.id !== player.id) return p;
    return {
      ...p,
      itemsOwned: currentItems,
      kills: p.kills + (killedByItem ? 1 : 0),
      coupDeGrace: p.coupDeGrace + (killedByItem ? 1 : 0),
    };
  });
  return { ...ctx, players: newPlayers, monsters: newMonsters, effects: newEffects, logs: newLogs, rewards: newRewards };
}

function applyAttack(action, ctx, options) {
  const { player, players, monsters, effects, logs, rewards } = ctx;
  const { currentEvent, bountyMonsterId, sortedActions } = options;

  if (!action.attackMonsterId) return ctx;

  let effectiveTargetId = action.attackMonsterId;
  let newEffects = effects;
  let newLogs = [...logs];

  const rageEff = effects.find(e => e.type === "rage" && e.ownerId === player.id);
  if (rageEff) {
    effectiveTargetId = rageEff.forcedMonsterId;
    newEffects = effects.filter(e => !(e.type === "rage" && e.ownerId === player.id));
    const orig = monsters.find(m => m.id === action.attackMonsterId);
    const forced = monsters.find(m => m.id === effectiveTargetId);
    newLogs.push(`🧪 ${player.name} est sous Potion de Rage — frappe ${forced?.name || "?"} ! [mj: au lieu de ${orig?.name || "?"}]`);
  }

  const monster = monsters.find(m => m.id === effectiveTargetId);

  if (!monster || (monster.hp !== null && monster.hp <= 0)) {
    newLogs.push(`⚠️ ${player.name} → attaque dans le vide (monstre déjà mort)`);
    const newPlayers = players.map(p => p.id === player.id ? { ...p, hasAttackedThisPhase: true, voidCount: p.voidCount + 1 } : p);
    return { ...ctx, players: newPlayers, effects: newEffects, logs: newLogs };
  }

  const frozen = newEffects.some(e => e.type === "glacon" && e.monsterId === effectiveTargetId);
  if (frozen) {
    newLogs.push(`❄️ ${player.name} → ${monster.name} est gelé — attaque impossible`);
    const newPlayers = players.map(p => p.id === player.id ? { ...p, hasAttackedThisPhase: true } : p);
    return { ...ctx, players: newPlayers, effects: newEffects, logs: newLogs };
  }

  if (currentEvent?.mechanic === "protect_weakest") {
    const aliveMonsters = monsters.filter(m => m.hp !== null && m.hp > 0);
    if (aliveMonsters.length > 0) {
      const minHp = Math.min(...aliveMonsters.map(m => m.hp));
      const weakestId = aliveMonsters.find(m => m.hp === minHp)?.id;
      if (weakestId === effectiveTargetId) {
        newLogs.push(`😩 ${player.name} → ${monster.name} est protégé (Pourquoi c'est toujours moi) — attaque dans le vide`);
        const newPlayers = players.map(p => p.id === player.id ? { ...p, hasAttackedThisPhase: true, voidCount: p.voidCount + 1 } : p);
        return { ...ctx, players: newPlayers, effects: newEffects, logs: newLogs };
      }
    }
  }

  const itemIds = getItemIds(action);
  const hasDague = itemIds.includes("Dague");
  const hasPrio  = itemIds.includes("Ciblage prioritaire");
  const amstramActive = action.amstram && currentEvent?.mechanic === "amstram";

  let feverBonus = 0;
  if (currentEvent?.mechanic === "fever") {
    feverBonus = sortedActions.slice(0, sortedActions.indexOf(action))
      .filter(a2 => a2.attackMonsterId === effectiveTargetId).length;
  }

  // Base damage (before "Mais joue !" multiplier)
  let baseDmg;
  let comboLog = null;
  if (hasDague && hasPrio) {
    baseDmg = 9 + feverBonus;
    comboLog = `⚔️🎯 COUP DE MAÎTRE ! ${player.name} combine Dague + Ciblage — ${baseDmg} dégâts (avant dé) !`;
  } else if (amstramActive) {
    baseDmg = 6 + feverBonus;
  } else {
    baseDmg = 3 + (hasDague ? 3 : 0) + feverBonus;
  }

  // "Mais joue !" — apply the d20 multiplier to the whole damage (all-or-nothing).
  let dmg = baseDmg;
  const d20Active = currentEvent?.mechanic === "d20";
  if (d20Active && action.d20 != null) {
    const mult = d20Multiplier(action.d20);
    dmg = Math.ceil(baseDmg * mult); // round up (player-friendly)
    if (action.d20 === 20) newLogs.push(`🎲 ${player.name} fait 20 ! Dégâts DOUBLÉS (${dmg}) + butin bonus !`);
    else if (action.d20 === 1) newLogs.push(`🎲 ${player.name} fait 1… coup dans le vide (0 dégât) !`);
    else newLogs.push(`🎲 ${player.name} fait ${action.d20} → dégâts ×${mult} = ${dmg}`);
  }

  if (comboLog) newLogs.push(comboLog);
  else if (amstramActive) newLogs.push(`✌️ Am Stram Gram ! ${player.name} frappe à ${baseDmg} dégâts !`);
  if (feverBonus > 0 && !comboLog) newLogs.push(`🔥 Fièvre des batailles ! +${feverBonus} sur ${monster.name}`);

  const alreadyAttackedByOther = sortedActions.slice(0, sortedActions.indexOf(action))
    .some(a2 => a2.attackMonsterId === effectiveTargetId);

  const prevHp = monster.hp ?? 0;
  const newHp = Math.max(0, prevHp - dmg);
  const killed = newHp === 0;

  const newMonsters = monsters.map(m => m.id === effectiveTargetId ? { ...m, hp: newHp } : m);
  let newPlayers = players.map(p => {
    if (p.id !== player.id) return p;
    return {
      ...p,
      hasAttackedThisPhase: true,
      kills: p.kills + (killed ? 1 : 0),
      coupDeGrace: p.coupDeGrace + (killed ? 1 : 0),
      ksCount: p.ksCount + (killed && alreadyAttackedByOther ? 1 : 0),
    };
  });

  newLogs.push(`⚔ ${player.name} → ${monster.name} : −${dmg} PV (${newHp} restants)${killed ? " 💀 VAINCU !" : ""}`);

  const newRewards = [...rewards];
  if (killed) {
    if (currentEvent?.mechanic === "bounty" && bountyMonsterId && effectiveTargetId === bountyMonsterId) {
      newPlayers = newPlayers.map(p => p.id === player.id ? { ...p, glory: p.glory + 3 } : p);
      newLogs.push(`💰 Contrat accompli ! ${player.name} +3 gloire !`);
    }
    if (currentEvent?.mechanic === "steal_kill" && alreadyAttackedByOther) {
      const attackerTeamIds = sortedActions
        .filter(a2 => a2.attackMonsterId === effectiveTargetId && a2.playerId !== player.id)
        .map(a2 => newPlayers.find(p => p.id === a2.playerId)?.teamId)
        .filter(Boolean);
      const stolenFromOtherTeam = attackerTeamIds.some(tid => tid !== player.teamId);
      if (stolenFromOtherTeam) {
        newPlayers = newPlayers.map(p => p.id === player.id ? { ...p, glory: p.glory + 2 } : p);
        newLogs.push(`🗡️ À moi ! ${player.name} +2 gloire !`);
      }
    }
    const combatItems = ["Dague","Ciblage prioritaire","Bombe","Glaçon","Potion de Rage"];
    const usedCombatItem = itemIds.some(i => combatItems.includes(i));
    newRewards.push({
      monster: newMonsters.find(m => m.id === effectiveTargetId) || monster,
      player: newPlayers.find(p => p.id === player.id) || player,
      killedWithItem: usedCombatItem,
    });
  }

  return { ...ctx, players: newPlayers, monsters: newMonsters, effects: newEffects, logs: newLogs, rewards: newRewards };
}

function processEffects(ctx) {
  let { effects, monsters, players, logs, rewards } = ctx;
  effects = effects.map(e => ({ ...e, turnsLeft: (e.turnsLeft ?? 0) - 1 }));

  const ready = effects.filter(e => e.type === "bombe" && e.turnsLeft <= 0);
  for (const e of ready) {
    const m = monsters.find(x => x.id === e.monsterId);
    if (m && (m.hp === null || m.hp > 0)) {
      const isFrozen = effects.some(ef => ef.type === "glacon" && ef.monsterId === e.monsterId);
      const critical = isFrozen;
      const dmg = critical ? e.dmg + 10 : e.dmg;
      const newHp = Math.max(0, (m.hp || 0) - dmg);
      monsters = monsters.map(x => x.id === e.monsterId ? { ...x, hp: newHp } : x);
      const p = players.find(x => x.id === e.ownerId);
      const critTag = critical ? " ❄️ CRITIQUE (×2 sur cible gelée !)" : "";
      logs = [...logs, `💥 BOOM ! Bombe de ${p?.name} explose sur ${m.name} — ${dmg} dégâts !${critTag} (${newHp} PV restants)`];
      if (newHp === 0) {
        rewards = [...rewards, { monster: { ...m, hp: 0 }, player: p || players[0], killedWithItem: true }];
        logs = [...logs, `💀 ${m.name} détruit par la bombe !`];
      }
    }
  }
  effects = effects.filter(e => !(e.type === "bombe" && e.turnsLeft <= 0));
  effects = effects.filter(e => !(e.type === "glacon" && e.turnsLeft <= 0));

  return { ...ctx, effects, monsters, players, logs, rewards };
}

function checkBossSpawn(ctx, phase, bossAlreadySpawned) {
  let { monsters, logs } = ctx;
  const phaseData = PHASES[phase];
  if (!phaseData?.bossOnClear || bossAlreadySpawned) return { ...ctx, bossSpawned: bossAlreadySpawned };

  // Only THIS phase's monsters need to be cleared for the boss to appear —
  // survivors carried over from previous phases don't block the spawn.
  const phaseMonsterIds = new Set((phaseData.monsters || []).map(m => m.id));
  const phaseMonsters = monsters.filter(m => phaseMonsterIds.has(m.id) && !m.isBoss);
  const allDead = phaseMonsters.length > 0 && phaseMonsters.every(m => m.hp !== null && m.hp <= 0);
  if (allDead) {
    monsters = [...monsters, { ...phaseData.bossOnClear }];
    logs = [...logs, `💀 ${phaseData.bossOnClear.name} fait son apparition !`];
    return { ...ctx, monsters, logs, bossSpawned: true };
  }
  return { ...ctx, bossSpawned: bossAlreadySpawned };
}

// "Mais joue !" — apply the d20 side-effects that aren't per-attack:
//  - a roll of 1 makes the NEXT player (glory ≤) lose 3 glory,
//    or if there is no next player, EVERYONE loses 3 glory.
//  - a roll of 20 marks the player as owed a loot bonus (MJ hands it out).
function applyD20SideEffects(ctx, sortedActions, currentEvent) {
  if (currentEvent?.mechanic !== "d20") return ctx;
  let { players, logs, rewards } = ctx;

  // Order players by glory desc (resolution order) to find "the next player".
  const orderedByGlory = [...players].sort((a, b) => b.glory - a.glory || a.initiative - b.initiative);

  for (const action of sortedActions) {
    if (action.d20 == null) continue;
    const roller = players.find(p => p.id === action.playerId);
    if (!roller) continue;

    if (action.d20 === 1) {
      const idx = orderedByGlory.findIndex(p => p.id === roller.id);
      const next = idx >= 0 && idx < orderedByGlory.length - 1 ? orderedByGlory[idx + 1] : null;
      if (next) {
        players = players.map(p => p.id === next.id ? { ...p, glory: Math.max(0, p.glory - 3) } : p);
        logs = [...logs, `😖 Le 1 de ${roller.name} retombe sur ${next.name} : −3 gloire !`];
      } else {
        // No next player → everyone loses 3 (chaotic fun).
        players = players.map(p => ({ ...p, glory: Math.max(0, p.glory - 3) }));
        logs = [...logs, `💥 ${roller.name} fait 1 en bout de classement : TOUT LE MONDE perd 3 gloire !`];
      }
    }

    if (action.d20 === 20) {
      // Mark a loot bonus for the MJ to hand out (player will choose their item).
      rewards = [...rewards, { lootBonus: true, player: roller, monster: { name: "Butin du 20 🎲", glory: 0, hp: 0 } }];
    }
  }

  return { ...ctx, players, logs, rewards };
}

function buildSummary(sortedActions, rewards, logs) {
  const kills = rewards.filter(r => !r.lootBonus).map(r => ({
    monsterName: r.monster.name,
    isBoss: !!(r.monster.isBoss || r.monster.isFugitive),
    killerName: r.player.name,
    teamId: r.player.teamId,
  }));
  return {
    kills,
    voidAttacks: logs.filter(l => l.includes("vide")).length,
    frozenBlocks: logs.filter(l => l.includes("gelé")).length,
    bombs: logs.filter(l => l.includes("BOOM")).length,
    actionsCount: sortedActions.length,
  };
}

export function resolveTurnLogic({
  actionQueue,
  players, monsters, effects,
  currentEvent, bountyMonsterId,
  phase, bossSpawned,
}) {
  if (actionQueue.length === 0) {
    return { players, monsters, effects, logs: [], rewards: [], summary: null, bossSpawned };
  }

  const sortedActions = sortActions(actionQueue, players, currentEvent);
  let ctx = { players, monsters, effects, logs: [], rewards: [] };

  for (const action of sortedActions) {
    const player = ctx.players.find(p => p.id === action.playerId);
    if (!player) continue;
    const aCtx = { ...ctx, player };
    const afterItem = applyItem(action, aCtx);
    const afterAttack = applyAttack(action, { ...afterItem, player: afterItem.players.find(p => p.id === player.id) }, {
      currentEvent, bountyMonsterId, sortedActions,
    });
    ctx = { players: afterAttack.players, monsters: afterAttack.monsters, effects: afterAttack.effects, logs: afterAttack.logs, rewards: afterAttack.rewards };
  }

  // Apply d20 side-effects (malus of 1, loot of 20) after all attacks.
  ctx = applyD20SideEffects(ctx, sortedActions, currentEvent);

  ctx = processEffects(ctx);
  const afterBoss = checkBossSpawn(ctx, phase, bossSpawned);
  ctx = { ...afterBoss };

  const summary = buildSummary(sortedActions, ctx.rewards, ctx.logs);

  return {
    players: ctx.players, monsters: ctx.monsters, effects: ctx.effects,
    logs: ctx.logs, rewards: ctx.rewards, summary, bossSpawned: ctx.bossSpawned,
  };
}
