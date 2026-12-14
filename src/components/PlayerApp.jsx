import { useState, useEffect, useRef } from "react";
import { PlayerJoin } from "./PlayerJoin.jsx";
import { PlayerView } from "./PlayerView.jsx";
import { connectSocket, getPlayerToken, clearPlayerToken } from "../lib/network.js";

export function PlayerApp() {
  const [shared, setShared] = useState(null);
  const [connected, setConnected] = useState(false);
  const [myJoin, setMyJoin] = useState(null);
  const socketRef = useRef(null);
  const token = useRef(getPlayerToken()).current;
  const myJoinRef = useRef(null);
  useEffect(() => { myJoinRef.current = myJoin; }, [myJoin]);

  useEffect(() => {
    const socket = connectSocket();
    socketRef.current = socket;
    socket.on("connect", () => {
      setConnected(true);
      // On (re)connect, if we already have an identity, re-assert it so the
      // server restores our lobby slot after a restart or a dropped socket.
      const mj = myJoinRef.current;
      if (mj) socket.emit("lobby:join", { token, ...mj });
    });
    socket.on("disconnect", () => setConnected(false));
    socket.on("state:full", (s) => {
      setShared(s);
      if (s?.lobby && s.lobby[token]) {
        setMyJoin({ playerName: s.lobby[token].playerName, teamId: s.lobby[token].teamId, classeId: s.lobby[token].classeId });
      }
    });
    return () => socket.close();
  }, [token]);

  const handleJoin = ({ playerName, teamId, classeId }) => {
    setMyJoin({ playerName, teamId, classeId });
    socketRef.current?.emit("lobby:join", { token, playerName, teamId, classeId });
  };
  const submitAction = (action) => { socketRef.current?.emit("action:submit", action); };
  const retractAction = () => {
    const g = shared?.game;
    const mine = g?.players?.find(p => p.name === myJoin?.playerName);
    if (mine) socketRef.current?.emit("action:retract", mine.id);
  };
  const castVote = (playerId, optionId) => { socketRef.current?.emit("vote:cast", { playerId, optionId }); };

  if (!connected || !shared) {
    return (
      <div style={{ minHeight:"100vh", background:"#0d0d14", color:"#888", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", fontFamily:"Georgia, serif" }}>
        <div style={{ fontSize:32, marginBottom:12 }}>⚔️</div>
        <div style={{ fontSize:14 }}>Connexion au royaume…</div>
        <div style={{ fontSize:12, color:"#555", marginTop:6 }}>{connected ? "En attente du Maître du Jeu…" : "Recherche du serveur…"}</div>
      </div>
    );
  }

  const game = shared.game;
  const lobby = shared.lobby || {};
  // A name/class is "taken" only if it belongs to ANOTHER token — never mine.
  // Excluding by token (not by name) lets a player always reclaim their own
  // slot after a refresh or reconnection, even before myJoin is restored.
  const otherEntries = Object.entries(lobby).filter(([tok]) => tok !== token).map(([, e]) => e);
  const lobbyEntries = Object.values(lobby);
  // Only players currently ONLINE (from another token) block a name/class.
  // An offline slot can be reclaimed — covers a cleared cache or a new browser.
  const takenPlayerNames = otherEntries.filter(e => e.online).map(e => e.playerName);
  const takenClassIds = otherEntries.filter(e => e.online).map(e => e.classeId).filter(Boolean);

  if (!myJoin) return <PlayerJoin onJoin={handleJoin} takenClassIds={takenClassIds} takenPlayerNames={takenPlayerNames} />;

  if (!game) {
    return (
      <div style={{ minHeight:"100vh", background:"#0d0d14", color:"#e0e0ff", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", fontFamily:"Georgia, serif", padding:20, textAlign:"center" }}>
        <div style={{ fontSize:32, marginBottom:12 }}>🛡️</div>
        <div style={{ fontSize:16, fontWeight:700, color:"#c9a227" }}>{myJoin.playerName}</div>
        <div style={{ fontSize:13, color:"#999", marginTop:4 }}>Tu as prêté serment.</div>
        <div style={{ fontSize:13, color:"#888", marginTop:16 }}>En attente que le Maître du Jeu ouvre les portes…</div>
        <div style={{ marginTop:24, fontSize:11, color:"#555" }}>{lobbyEntries.length} combattant{lobbyEntries.length > 1 ? "s" : ""} déjà présent{lobbyEntries.length > 1 ? "s" : ""}</div>
      </div>
    );
  }

  const myPlayer = game.players.find(p => p.name === myJoin.playerName);
  if (!myPlayer) {
    return (
      <div style={{ minHeight:"100vh", background:"#0d0d14", color:"#888", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"Georgia, serif", padding:20, textAlign:"center" }}>
        <div>
          <div style={{ fontSize:14, marginBottom:8 }}>Le Maître du Jeu prépare ton personnage…</div>
          <button onClick={() => { clearPlayerToken(); setMyJoin(null); }} style={{ marginTop:10, background:"none", border:"1px solid #444", color:"#777", borderRadius:8, padding:"6px 16px", fontSize:12, cursor:"pointer" }}>Recommencer</button>
        </div>
      </div>
    );
  }

  const myAction = (shared.actions || []).find(a => a.playerId === myPlayer.id) || null;
  const myBallot = (shared.votes || {})[myPlayer.id] || null;
  return <PlayerView game={game} me={myPlayer} myAction={myAction} actions={shared.actions || []}
    onSubmit={submitAction} onRetract={retractAction}
    vote={game.vote} myBallot={myBallot} onVote={(optId) => castVote(myPlayer.id, optId)} />;
}
