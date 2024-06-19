import { io, type Socket } from 'socket.io-client';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  SessionInfo,
} from '../types';

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const SESSION_KEY = 'redorblue_session_v1';

// In production on Vercel, set VITE_SERVER_URL to the deployed Socket.IO backend URL
// (e.g. https://redorblue-server.onrender.com). When unset (local dev/prod), connects to same origin.
const RAW_SERVER_URL = import.meta.env.VITE_SERVER_URL?.trim();
export const SERVER_URL = RAW_SERVER_URL ? RAW_SERVER_URL.replace(/\/+$/, '') : undefined;

let socketInstance: GameSocket | null = null;

export function getSocket(): GameSocket {
  if (!socketInstance) {
    socketInstance = io(SERVER_URL, {
      autoConnect: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 20,
      reconnectionDelay: 600,
    });
  }
  return socketInstance;
}

export function loadSavedSession(): SessionInfo | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionInfo;
    if (parsed?.gameCode && parsed?.sessionToken && parsed?.playerId) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSession(session: SessionInfo): void {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSession(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}
