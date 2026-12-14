export const DEATH_RP = {
  sanglier:  { title:"Dernier souffle du Sanglier", text:"Dans un grognement rageur, le sanglier charge une dernière fois. Les deux joueurs adjacents au tueur dans le classement perdent 2 gloires chacun." },
  gobelin1:  { title:"Fuite du Gobelin au Trésor", text:"Acculé, le gobelin balance sa camelote et disparaît. L'équipe tueuse empoche un objet bonus et 2 gloires." },
  gobelin2:  { title:"Fuite du Gobelin au Trésor", text:"Encore lui ! Il s'enfuit en semant ses trésors. L'équipe qui l'a rattrapé empoche un objet bonus et 2 gloires." },
  necro:     { title:"Malédiction du Nécromancien", text:"Vous m'avez libéré ! Toutes les équipes perdent 3 gloires. Seule l'équipe tueuse est épargnée et gagne 2 gloires." },
  b_tetra:   { title:"Dernier mot du Bandit Tétraplégique", text:"Dans un dernier souffle, il déclenche une bombe posée sur le prochain monstre de la file." },
  troll:     { title:"Chute du Troll", text:"Le troll s'effondre. Les équipes au fond du classement gagnent 2 gloires de consolation." },
};

export const PHASES = [
  { id:1, name:"Animaux de ferme", color:"#5a8a2e", monsters:[
    { id:"poulet1",  name:"Poulet",         hp:6,  maxHp:6,  reward:"",       glory:1,  hidden:false },
    { id:"poulet2",  name:"Poulet",         hp:6,  maxHp:6,  reward:"",       glory:1,  hidden:false },
    { id:"poulet3",  name:"Poulet",         hp:6,  maxHp:6,  reward:"",       glory:1,  hidden:false },
    { id:"poulet4",  name:"Poulet",         hp:6,  maxHp:6,  reward:"",       glory:2,  hidden:false },
    { id:"sanglier", name:"Sanglier",       hp:21, maxHp:21, reward:"Glaçon", glory:5,  hidden:false, isBoss:true },
  ]},
  { id:2, name:"Bonshommes en mousse", color:"#b07020", monsters:[
    { id:"bm_soldat",name:"Bonhomme Soldat",hp:12, maxHp:12, reward:"Dague",  glory:2,  hidden:false },
    { id:"bm_archer",name:"Bonhomme Archer",hp:12, maxHp:12, reward:"",       glory:2,  hidden:false },
    { id:"bm_mage",  name:"Bonhomme Mage",  hp:12, maxHp:12, reward:"Potion de Rage", glory:2,  hidden:false },
    { id:"gobelin1", name:"Gobelin au Trésor",hp:null,maxHp:null,reward:"Dague",glory:4,hidden:true,isBoss:true,isFugitive:true,bonusGlory:2,hiddenHpOptions:[9,12] },
  ]},
  { id:3, name:"Squelettes", color:"#7a7870", monsters:[
    { id:"sq_soldat",name:"Squelette Soldat",hp:15,maxHp:15,reward:"Dague",  glory:2, hidden:false },
    { id:"sq_haches",name:"Squelette Haches",hp:15,maxHp:15,reward:"—",      glory:2, hidden:false },
    { id:"sq_arc",   name:"Squelette Arc",   hp:15,maxHp:15,reward:"Ciblage prioritaire", glory:3, hidden:false },
    { id:"sq_mage",  name:"Squelette Mage",  hp:18,maxHp:18,reward:"Potion de Rage", glory:5, hidden:false },
  ], bossOnClear:{ id:"necro",name:"Nécromancien",hp:35,maxHp:35,reward:"Bombe ×2",glory:8,hidden:false,isBoss:true }},
  { id:4, name:"Bandits", color:"#c05030", monsters:[
    { id:"b_sabre",  name:"Bandit Double Sabre", hp:15,maxHp:15,reward:"Dague",glory:3,hidden:false },
    { id:"b_dagues", name:"Bandit Double Dagues",hp:15,maxHp:15,reward:"Dague",glory:3,hidden:false },
    { id:"b_epee2",  name:"Bandit Double Épée",  hp:15,maxHp:15,reward:"—",    glory:3,hidden:false },
    { id:"b_epee1",  name:"Bandit Simple Épée",  hp:15,maxHp:15,reward:"Glaçon",glory:3,hidden:false },
    { id:"b_tetra",  name:"Bandit Tétraplégique",hp:22,maxHp:22,reward:"Bombe",glory:5,hidden:false,isBoss:true },
  ]},
  { id:5, name:"Gobelins", color:"#3a7a30", monsters:[
    { id:"g_bebe",   name:"Bébé Gobelin",  hp:9, maxHp:9, reward:"Ciblage prioritaire",glory:-5,hidden:false,isTrap:true },
    { id:"g_soldat", name:"Gobelin Soldat",hp:15,maxHp:15,reward:"Bombe",     glory:3, hidden:false },
    { id:"g_mage",   name:"Gobelin Mage",  hp:15,maxHp:15,reward:"Glaçon",    glory:3, hidden:false },
    { id:"g_aztec",  name:"Gobelin Aztec", hp:18,maxHp:18,reward:"Potion de Rage",    glory:3, hidden:false },
    { id:"troll",    name:"Troll",         hp:36,maxHp:36,reward:"—",         glory:10,hidden:false,isBoss:true },
  ]},
  { id:6, name:"Élémentaires", color:"#6060c0", monsters:[
    { id:"e_air",    name:"Élémentaire Air",   hp:18,maxHp:18,reward:"Ciblage prioritaire",glory:3,hidden:false },
    { id:"e_feu",    name:"Élémentaire Feu",   hp:18,maxHp:18,reward:"Bombe", glory:3,hidden:false },
    { id:"e_eau",    name:"Élémentaire Eau",   hp:18,maxHp:18,reward:"Glaçon",glory:3,hidden:false },
    { id:"e_roche",  name:"Élémentaire Roche", hp:21,maxHp:21,reward:"Dague", glory:3,hidden:false },
    { id:"gobelin2", name:"Gobelin au Trésor", hp:null,maxHp:null,reward:"Potion de Rage",glory:4,hidden:true,isBoss:true,isFugitive:true,bonusGlory:2,hiddenHpOptions:[9,12] },
  ]},
  { id:7, name:"Tiamat", color:"#c02020", monsters:[
    { id:"t_rouge",   name:"Tête Rouge (Feu)",    hp:30,maxHp:30,reward:"Bombe", glory:10,hidden:false,isBoss:true },
    { id:"t_blanche", name:"Tête Blanche (Glace)",hp:30,maxHp:30,reward:"Glaçon",glory:10,hidden:false,isBoss:true },
    { id:"t_verte",   name:"Tête Verte (Poison)", hp:30,maxHp:30,reward:"Potion de Rage",glory:10,hidden:false,isBoss:true },
    { id:"t_bleue",   name:"Tête Bleue (Foudre)", hp:30,maxHp:30,reward:"Dague", glory:10,hidden:false,isBoss:true },
    { id:"t_noire",   name:"Tête Noire (Mort)",   hp:35,maxHp:35,reward:"Ciblage prioritaire",glory:10,hidden:false,isBoss:true },
    { id:"bebe_dragon",name:"Bébé Dragon",         hp:15,maxHp:15,reward:"Potion de Rage", glory:5,hidden:false },
  ]},
];
