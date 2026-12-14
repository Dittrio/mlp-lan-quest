const ITEM_TYPES = ["Dague", "Ciblage prioritaire", "Bombe", "Glaçon", "Potion de Rage"];
export function questProgress(quest, teamPlayers) {
  if (!quest) return null;
  switch (quest.id) {
    case "chasseur": {
      const kills = teamPlayers.reduce((n, p) => n + (p.kills || 0), 0);
      return { current: Math.min(kills, 5), target: 5, label: "monstres tués" };
    }
    case "collecteur": {
      const owned = new Set();
      teamPlayers.forEach(p => (p.itemsOwned || []).forEach(it => { if (ITEM_TYPES.includes(it)) owned.add(it); }));
      return { current: Math.min(owned.size, 4), target: 4, label: "objets distincts" };
    }
    default: return null;
  }
}
