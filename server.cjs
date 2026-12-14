const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const os = require('os');
const fs = require('fs');

const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, { cors: { origin: '*' } });

app.use(express.static(path.join(__dirname, 'dist')));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'dist', 'index.html')));

const SAVE_FILE = path.join(__dirname, 'game-state.json');
const BACKUP_FILE = path.join(__dirname, 'game-state.bak.json');

let shared = { game: null, lobby: {}, actions: [], votes: {} };

function loadState() {
  for (const file of [SAVE_FILE, BACKUP_FILE]) {
    try {
      if (fs.existsSync(file)) {
        const parsed = JSON.parse(fs.readFileSync(file, 'utf-8'));
        console.log('\u2713 \u00c9tat restaur\u00e9 depuis ' + path.basename(file));
        return parsed;
      }
    } catch (err) { console.warn('\u26a0\ufe0f  Lecture \u00e9chou\u00e9e ' + path.basename(file) + ': ' + err.message); }
  }
  console.log('\u2139\ufe0f  Aucune sauvegarde \u2014 nouvelle partie.');
  return { game: null, lobby: {}, actions: [], votes: {} };
}

let saveTimer = null;
function scheduleSave() { if (saveTimer) clearTimeout(saveTimer); saveTimer = setTimeout(writeStateToDisk, 400); }
function writeStateToDisk() {
  saveTimer = null;
  try {
    if (fs.existsSync(SAVE_FILE)) fs.copyFileSync(SAVE_FILE, BACKUP_FILE);
    const tmp = SAVE_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(shared), 'utf-8');
    fs.renameSync(tmp, SAVE_FILE);
  } catch (err) { console.error('\u26a0\ufe0f  \u00c9chec sauvegarde:', err.message); }
}

shared = loadState();
if (!shared.votes) shared.votes = {};
// On startup nobody is actually connected yet: mark every restored lobby slot
// offline so names aren't wrongly shown as "déjà connecté" after a restart.
// Each player's socket flips its own slot back online when it reconnects.
for (const e of Object.values(shared.lobby || {})) { if (e) e.online = false; }

function stateForMJ() { return shared; }
function stateForPlayers() {
  // Players see the game (which carries the vote question), plus the live tally
  // so they can see results, but only their own ballot is echoed per-player via game.
  return { game: shared.game, lobby: shared.lobby, actions: (shared.actions || []).map(a => ({ playerId: a.playerId })), votes: shared.votes };
}
const mjSockets = new Set();
function broadcast() {
  const pp = stateForPlayers(), mp = stateForMJ();
  for (const [id, sock] of io.sockets.sockets) sock.emit('state:full', mjSockets.has(id) ? mp : pp);
  scheduleSave();
}

io.on('connection', (socket) => {
  console.log('Client connect\u00e9:', socket.id);
  socket.emit('state:full', stateForPlayers());

  socket.on('role:mj', () => { mjSockets.add(socket.id); socket.data.role = 'mj'; console.log('  \u2192 \ud83c\udfb2 MJ connect\u00e9 (' + socket.id + ')'); socket.emit('state:full', stateForMJ()); });
  socket.on('role:tv', () => { socket.data.role = 'tv'; console.log('  \u2192 \ud83d\udcfa T\u00e9l\u00e9 (vue publique) connect\u00e9e (' + socket.id + ')'); });
  socket.on('game:update', (game) => { shared.game = game; broadcast(); });

  socket.on('lobby:join', (payload) => {
    if (!payload || !payload.token) return;
    socket.data.playerToken = payload.token;
    socket.data.role = 'player';
    // Drop any other slot holding the same name (e.g. an offline slot reclaimed
    // from a new browser or after a cleared cache) so a name maps to one token.
    for (const [tok, e] of Object.entries(shared.lobby)) {
      if (tok !== payload.token && e && e.playerName === payload.playerName) delete shared.lobby[tok];
    }
    shared.lobby[payload.token] = { playerName: payload.playerName, teamId: payload.teamId, classeId: payload.classeId, connectedAt: Date.now(), online: true };
    console.log('  \u2192 \u2694\ufe0f  Joueur connect\u00e9 : ' + payload.playerName);
    broadcast();
  });
  socket.on('lobby:leave', (token) => { if (token && shared.lobby[token]) { delete shared.lobby[token]; broadcast(); } });

  socket.on('action:submit', (action) => {
    if (!action) return;
    shared.actions = shared.actions.filter(a => a.playerId !== action.playerId);
    shared.actions.push(action);
    broadcast();
  });
  socket.on('action:retract', (playerId) => { shared.actions = shared.actions.filter(a => a.playerId !== playerId); broadcast(); });
  socket.on('actions:clear', () => { shared.actions = []; broadcast(); });

  // Voting: players cast a ballot (playerId → optionId); MJ clears when done.
  socket.on('vote:cast', ({ playerId, optionId }) => {
    if (playerId == null) return;
    shared.votes[playerId] = optionId;
    broadcast();
  });
  socket.on('vote:clear', () => { shared.votes = {}; broadcast(); });

  socket.on('state:reset', () => {
    shared = { game: null, lobby: {}, actions: [], votes: {} };
    try { if (fs.existsSync(SAVE_FILE)) fs.unlinkSync(SAVE_FILE); if (fs.existsSync(BACKUP_FILE)) fs.unlinkSync(BACKUP_FILE); } catch {}
    broadcast();
    console.log('\ud83d\udd04 Partie r\u00e9initialis\u00e9e.');
  });

  socket.on('disconnect', () => {
    mjSockets.delete(socket.id);
    const role = socket.data.role;
    const token = socket.data.playerToken;
    if (token && shared.lobby[token]) { shared.lobby[token].online = false; broadcast(); }
    const roleLabel = role === 'mj' ? '\ud83c\udfb2 MJ' : role === 'tv' ? '\ud83d\udcfa T\u00e9l\u00e9' : role === 'player' ? '\u2694\ufe0f  Joueur' : 'Client';
    console.log(roleLabel + ' d\u00e9connect\u00e9 (' + socket.id + ')');
  });
});

process.on('SIGINT', () => { console.log('\nArr\u00eat \u2014 sauvegarde finale\u2026'); if (saveTimer) clearTimeout(saveTimer); writeStateToDisk(); process.exit(0); });

const PORT = 3000;
httpServer.listen(PORT, '0.0.0.0', () => {
  const ifaces = os.networkInterfaces();
  let ip = 'localhost';
  for (const name of Object.keys(ifaces)) for (const i of ifaces[name]) if (i.family === 'IPv4' && !i.internal) { ip = i.address; break; }
  console.log('');
  console.log('\u2550'.repeat(40));
  console.log('  LAN Quest \u2014 Serveur d\u00e9marr\u00e9');
  console.log('\u2550'.repeat(40));
  console.log('  Joueurs:  http://' + ip + ':' + PORT);
  console.log('  MJ:       http://' + ip + ':' + PORT + '/mj');
  console.log('  T\u00e9l\u00e9:     http://' + ip + ':' + PORT + '/tv');
  console.log('\u2550'.repeat(40));
  console.log('');
});
