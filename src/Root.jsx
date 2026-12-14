import { useEffect } from "react";
import MJApp from "./App.jsx";
import { PlayerApp } from "./components/PlayerApp.jsx";
import { PublicView } from "./components/PublicView.jsx";
export default function Root() {
  const path = window.location.pathname.replace(/\/+$/, "");
  const isMJ = path === "/mj";
  const isTV = path === "/tv";
  useEffect(() => { document.title = isMJ ? "LAN Quest — MJ" : isTV ? "LAN Quest — TV" : "LAN Quest"; }, [isMJ, isTV]);
  if (isMJ) return <MJApp />;
  if (isTV) return <PublicView />;
  return <PlayerApp />;
}
