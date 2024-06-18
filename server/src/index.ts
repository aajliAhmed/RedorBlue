import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '../../shared/types.js';
import { CONFIG } from './config.js';
import { GameDatabase } from './db/database.js';
import { RoomManager } from './game/roomManager.js';
import { createApiRouter } from './routes/api.js';
import { broadcastRoomState, registerSocketHandlers } from './socket/handlers.js';

const app = express();
app.use(cors({ origin: CONFIG.CORS_ORIGIN, credentials: true }));
app.use(express.json());

const httpServer = http.createServer(app);
const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: {
    origin: CONFIG.CORS_ORIGIN,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingInterval: 10000,
  pingTimeout: 5000,
});

const db = new GameDatabase(CONFIG.DB_PATH);
const roomManager = new RoomManager(db, (room) => {
  broadcastRoomState(io, room);
});

app.use('/api', createApiRouter(roomManager, db));

// Serve production frontend build when present
if (fs.existsSync(CONFIG.CLIENT_DIST_PATH)) {
  app.use(express.static(CONFIG.CLIENT_DIST_PATH));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      next();
      return;
    }
    res.sendFile(path.join(CONFIG.CLIENT_DIST_PATH, 'index.html'));
  });
}

registerSocketHandlers(io, roomManager, db);

httpServer.listen(CONFIG.PORT, CONFIG.HOST, () => {
  console.log(`[RED OR BLUE] Server running on http://${CONFIG.HOST}:${CONFIG.PORT}`);
  console.log(`[RED OR BLUE] SQLite DB ready at ${CONFIG.DB_PATH}`);
});

const gracefulShutdown = () => {
  roomManager.shutdown();
  db.close();
  io.close(() => {
    httpServer.close(() => process.exit(0));
  });
};

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);
