import { Router } from 'express';
import { GAME_CONSTANTS } from '../../../shared/types.js';
import type { GameDatabase } from '../db/database.js';
import type { RoomManager } from '../game/roomManager.js';

export function createApiRouter(roomManager: RoomManager, db: GameDatabase): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      activeRooms: roomManager.getActiveRoomCount(),
      activePlayers: roomManager.getActivePlayerCount(),
      stats: db.getStats(),
      timestamp: Date.now(),
    });
  });

  router.get('/rooms/:code', (req, res) => {
    const room = roomManager.getRoom(req.params.code);
    if (!room) {
      res.status(404).json({ exists: false, error: 'Salle introuvable.' });
      return;
    }
    res.json({
      exists: true,
      code: room.code,
      phase: room.phase,
      playerCount: room.players.size(),
      maxPlayers: GAME_CONSTANTS.MAX_PLAYERS,
      joinable: room.phase === 'LOBBY' && room.players.size() < GAME_CONSTANTS.MAX_PLAYERS,
    });
  });

  router.get('/history', (_req, res) => {
    res.json({
      games: db.getRecentGames(15),
      stats: db.getStats(),
    });
  });

  return router;
}
