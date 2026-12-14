// Game configuration

export const MJ_PASSWORD = "GorilleMLP";

export const TEAMS_RAW = [
  { id:"ganja",      name:"G.A.N.J.A",       color:"#4caf50", players:["Chaiprout","Zeyzeyy","Craby"] },
  { id:"shadow",     name:"Shadow of Grey",   color:"#7090c0", players:["GreyGooseOo","Thib","Schwifty"] },
  { id:"viosinges",  name:"Les Viosinges",    color:"#8b5cf6", players:["Dittrio","Mordrake","Leikesi"] },
  { id:"evilapes",   name:"Evil Apes",        color:"#e05050", players:["TwixxX","Tito","Spowny"] },
  { id:"turboniglo", name:"Turbo Niglo",      color:"#38bdf8", players:["Johnny Niglo","Yuza","MegaBoomas"] },
  { id:"stony",      name:"Stony Moongoose",  color:"#fbbf24", players:["Helldritz","Vegazz","Minogame"] },
];

export const CLASSES = [
  { id:"rodeur",         name:"Petit-Pas",                 descriptive:"Rôdeur",             initiative:1  },
  { id:"archer_faucon",  name:"Œil-de-Faucon",              descriptive:"Archer Faucon",      initiative:2  },
  { id:"fusilier",       name:"Shérif des Frontières",      descriptive:"Fusilier Shérif",    initiative:3  },
  { id:"nain_fusilier",  name:"Bardin Canon-Court",         descriptive:"Nain Fusilier",      initiative:4  },
  { id:"barde",          name:"Daëron, le Barde",            descriptive:"Barde",              initiative:5  },
  { id:"lezard",         name:"Sauryen Lame-Vive",          descriptive:"Lézard Épéiste",     initiative:6  },
  { id:"amazone",        name:"Artémis, l'Amazone",          descriptive:"Amazone",            initiative:7  },
  { id:"demon",          name:"Faucheur Infernal",          descriptive:"Démon Épéiste",      initiative:8  },
  { id:"guerrier_faucon",name:"Plume de Guerre",            descriptive:"Guerrier Faucon",    initiative:9  },
  { id:"guerriere_elfe", name:"Nerwa, la Guerrière Elfe",   descriptive:"Guerrière Elfe",     initiative:10 },
  { id:"mage_feu",       name:"Mage Écarlate",              descriptive:"Mage de Feu",        initiative:11 },
  { id:"mage_noir",      name:"L'Ombre du Mont",            descriptive:"Mage Noir",          initiative:12 },
  { id:"nain_mage",      name:"Rune-Barbe",                 descriptive:"Nain Mage",          initiative:13 },
  { id:"guando",         name:"Maître du Guando",           descriptive:"Homme au Guando",    initiative:14 },
  { id:"tribu",          name:"Sirocco, Nomade des Dunes",  descriptive:"Tribu Désert",       initiative:15 },
  { id:"guerrier_orque", name:"Azog, le Chef Orque",         descriptive:"Guerrier Orque",     initiative:16 },
  { id:"sentinelle",     name:"La Sentinelle",              descriptive:"Sentinelle",         initiative:17 },
  { id:"nain_bouclier",  name:"Rempart de Pierre",          descriptive:"Nain Bouclier-Hache",initiative:18 },
  { id:"guerisseur",     name:"Mage Blanc du Roi",           descriptive:"Guérisseur",         initiative:19 },
  { id:"druide",         name:"Druide Sylvain",             descriptive:"Druide",             initiative:20 },
  { id:"clerc",          name:"Inquisiteur",                descriptive:"Clerc Marteau",      initiative:21 },
  { id:"paladin",        name:"Le Maillet Sacré",            descriptive:"Paladin à la Masse", initiative:22 },
];

export const ITEMS = [
  { id:"dague",   name:"Dague",              desc:"+3 dégâts supplémentaires sur la prochaine attaque", icon:"🗡️",  color:"#712B13", bg:"#FAECE7" },
  { id:"prio",    name:"Ciblage prioritaire", desc:"Passe en premier dans l'ordre d'attaque ce tour", icon:"🎯", color:"#27500A", bg:"#EAF3DE" },
  { id:"bombe",   name:"Bombe",              desc:"10 dégâts différés — explose au prochain tour", icon:"💣", color:"#791F1F", bg:"#FCEBEB" },
  { id:"glacon",  name:"Glaçon",             desc:"Monstre ciblé invulnérable pendant 1 cycle", icon:"❄️",  color:"#0C447C", bg:"#E6F1FB" },
  { id:"potion",  name:"Potion de Rage",      desc:"Asperge un joueur ennemi : son attaque frappe un monstre aléatoire.", icon:"🧪",  color:"#3C3489", bg:"#EEEDFE" },
];
export const ITEMS_LIST = ITEMS.map(i => i.name);

export const SECRET_RULE = {
  condition:"Un joueur peut frapper un autre joueur plutôt qu'un monstre.",
  effect:"Victime : −3 gloire. L'attaquant ne gagne rien.",
  hint:"Cliquer sur un nom du classement le cible secrètement.",
};
