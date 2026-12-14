export const EVENTS = [
  { id:1,  name:"Brouillard de Guerre",      icon:"🌫️", desc:"Les PV des monstres sont masqués pour tous ce tour.", mechanic:"fog" },
  { id:2,  name:"Pourquoi c'est toujours moi",icon:"😩", desc:"Aucune attaque sur le monstre ayant le moins de PV restants.", mechanic:"protect_weakest" },
  { id:3,  name:"Fièvre des Batailles",       icon:"🔥", desc:"+1 dégât par attaque consécutive sur le même monstre.", mechanic:"fever" },
  { id:4,  name:"Carapace bleue sur le premier", icon:"🐢", desc:"Le joueur avec le plus de gloire en perd 2.", mechanic:"curse_top" },
  { id:5,  name:"Aubaine du Destin",          icon:"🎁", desc:"L'équipe la plus basse en gloire reçoit un objet gratuit.", mechanic:"gift_bottom" },
  { id:6,  name:"Mais joue !",                icon:"🎲", desc:"Chaque joueur lance un d20 avant d'attaquer : 1=0 dégât (malus) | 2-6=×0,5 | 7-15=normal | 16-19=×1,5 | 20=×2 + butin. Arrondi au supérieur, cumul objets tout-ou-rien.", mechanic:"d20" },
  { id:7,  name:"À moi !",                   icon:"🗡️", desc:"Une équipe volant un kill de monstre remporte +2 gloire.", mechanic:"steal_kill" },
  { id:8,  name:"Les petits d'abord",         icon:"🔄", desc:"L'ordre d'attaque est inversé : les moins glorieux commencent.", mechanic:"reverse_order" },
  { id:9,  name:"Chasseur de prime",          icon:"💰", desc:"Tuer le monstre désigné rapporte +3 gloire bonus.", mechanic:"bounty" },
  { id:10, name:"Am Stram Gram",              icon:"✌️", desc:"Choisir : Am Stram Gram (6 dégâts) ou normal (3). Le MJ tranche selon un dé.", mechanic:"amstram" },
  { id:11, name:"Hou Hou Hou",               icon:"🎭", desc:"Le MJ réserve une surprise selon le RP des équipes.", mechanic:"rp_mj" },
];
