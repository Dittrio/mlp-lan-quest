import { io } from "socket.io-client";
const TOKEN_KEY = "lq_playerToken";
export function getPlayerToken() {
  let token = null;
  try {
    token = localStorage.getItem(TOKEN_KEY);
    if (!token) { token = "p_" + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem(TOKEN_KEY, token); }
  } catch { token = "p_" + Math.random().toString(36).slice(2) + Date.now().toString(36); }
  return token;
}
export function clearPlayerToken() { try { localStorage.removeItem(TOKEN_KEY); } catch {} }
export function connectSocket() {
  return io(window.location.origin, { reconnection: true, reconnectionDelay: 500, reconnectionDelayMax: 3000 });
}
