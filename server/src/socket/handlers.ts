import type { Server, Socket } from 'socket.io';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from '../../../shared/types.js';
import type { GameDatabase } from '../db/database.js';
import type { GameRoom, RoomManager } from '../game/roomManager.js';
import { canStartGame, sanitizeSettings } from '../game/rules.js';

type TypedIO = Server<ClientToServerEvents, ServerToClientEvents>;
type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

export function broadcastRoomState(io: TypedIO, room: GameRoom): void {
  // Emit a personalized snapshot per connected player so myVote is strictly private
  for (const player of room.players.getAll()) {
    if (player.isConnected && player.socketId) {
      io.to(player.socketId).emit('game_state', room.getSnapshotFor(player.id));
    }
  }
}

export function registerSocketHandlers(
  io: TypedIO,
  roomManager: RoomManager,
  db: GameDatabase
): void {
  io.on('connection', (socket: TypedSocket) => {
    socket.emit('sync_time', { serverNow: Date.now() });

    socket.on('create_room', (payload, cb) => {
      const result = roomManager.createRoom(socket.id, payload?.playerName ?? '', payload?.settings);
      if (!result.ok) {
        cb?.({ ok: false, error: result.error });
        return;
      }
      const { room, player } = result;
      socket.join(room.code);
      const snapshot = room.getSnapshotFor(player.id);
      cb?.({
        ok: true,
        data: {
          session: {
            gameCode: room.code,
            playerId: player.id,
            sessionToken: player.sessionToken,
            playerName: player.name,
          },
          state: snapshot,
        },
      });
    });

    socket.on('join_room', (payload, cb) => {
      const result = roomManager.joinRoom(socket.id, payload?.code ?? '', payload?.playerName ?? '');
      if (!result.ok) {
        cb?.({ ok: false, error: result.error });
        return;
      }
      const { room, player } = result;
      socket.join(room.code);
      socket.to(room.code).emit('player_joined', { playerId: player.id, name: player.name });
      broadcastRoomState(io, room);

      cb?.({
        ok: true,
        data: {
          session: {
            gameCode: room.code,
            playerId: player.id,
            sessionToken: player.sessionToken,
            playerName: player.name,
          },
          state: room.getSnapshotFor(player.id),
        },
      });
    });

    socket.on('reconnect_room', (payload, cb) => {
      const result = roomManager.reconnectRoom(
        socket.id,
        payload?.code ?? '',
        payload?.sessionToken ?? ''
      );
      if (!result.ok) {
        cb?.({ ok: false, error: result.error });
        return;
      }
      const { room, player } = result;
      socket.join(room.code);
      broadcastRoomState(io, room);

      cb?.({
        ok: true,
        data: {
          session: {
            gameCode: room.code,
            playerId: player.id,
            sessionToken: player.sessionToken,
            playerName: player.name,
          },
          state: room.getSnapshotFor(player.id),
        },
      });
    });

    socket.on('leave_room', (cb) => {
      const left = roomManager.leaveCurrentRoom(socket.id);
      if (left) {
        socket.leave(left.room.code);
        io.to(left.room.code).emit('player_left', {
          playerId: left.player.id,
          name: left.player.name,
          reason: 'left',
        });
      }
      cb?.({ ok: true });
    });

    socket.on('toggle_ready', (payload, cb) => {
      const binding = roomManager.getBinding(socket.id);
      if (!binding) {
        cb?.({ ok: false, error: 'Non connecté à une salle.' });
        return;
      }
      const { room, player } = binding;
      if (room.phase !== 'LOBBY') {
        cb?.({ ok: false, error: 'La partie a déjà commencé.' });
        return;
      }
      player.isReady =
        typeof payload?.isReady === 'boolean' ? payload.isReady : !player.isReady;
      player.lastSeenAt = Date.now();
      room.persistPlayer(player);
      broadcastRoomState(io, room);
      cb?.({ ok: true });
    });

    socket.on('update_settings', (payload, cb) => {
      const binding = roomManager.getBinding(socket.id);
      if (!binding) {
        cb?.({ ok: false, error: 'Non connecté à une salle.' });
        return;
      }
      const { room, player } = binding;
      if (!player.isHost) {
        cb?.({ ok: false, error: 'Seul l’hôte peut modifier les paramètres.' });
        return;
      }
      if (room.phase !== 'LOBBY') {
        cb?.({ ok: false, error: 'Les paramètres sont verrouillés pendant la partie.' });
        return;
      }
      room.settings = sanitizeSettings({
        roundDurationSec: payload?.roundDurationSec ?? room.settings.roundDurationSec,
        maxRounds: payload?.maxRounds ?? room.settings.maxRounds,
      });
      db.updateGameState(room.gameId, {
        roundDurationSec: room.settings.roundDurationSec,
        maxRounds: room.settings.maxRounds,
      });
      broadcastRoomState(io, room);
      cb?.({ ok: true });
    });

    socket.on('kick_player', (payload, cb) => {
      const res = roomManager.kickPlayer(socket.id, payload?.targetPlayerId ?? '');
      if (!res.ok) {
        cb?.({ ok: false, error: res.error });
        return;
      }
      const { room, target } = res;
      if (target.socketId) {
        const targetSocket = io.sockets.sockets.get(target.socketId);
        if (targetSocket) {
          targetSocket.emit('kicked', { reason: "L'hôte vous a exclu de la salle." });
          targetSocket.leave(room.code);
        }
      }
      io.to(room.code).emit('player_left', {
        playerId: target.id,
        name: target.name,
        reason: 'kicked',
      });
      cb?.({ ok: true });
    });

    socket.on('start_game', (cb) => {
      const binding = roomManager.getBinding(socket.id);
      if (!binding) {
        cb?.({ ok: false, error: 'Non connecté à une salle.' });
        return;
      }
      const { room, player } = binding;
      if (!player.isHost) {
        cb?.({ ok: false, error: 'Seul l’hôte peut démarrer la partie.' });
        return;
      }
      if (room.phase !== 'LOBBY') {
        cb?.({ ok: false, error: 'La partie est déjà en cours.' });
        return;
      }
      const connectedPlayers = room.players.getConnected();
      const check = canStartGame(connectedPlayers.length);
      if (!check.ok) {
        cb?.({ ok: false, error: check.reason ?? 'Impossible de démarrer la partie.' });
        return;
      }
      // Remove any disconnected ghost players before starting
      for (const p of room.players.getAll()) {
        if (!p.isConnected) {
          room.players.removePlayer(p.id);
          db.removePlayer(p.id);
        }
      }
      room.startNewRound();
      cb?.({ ok: true });
    });

    socket.on('submit_vote', (payload, cb) => {
      const binding = roomManager.getBinding(socket.id);
      if (!binding) {
        cb?.({ ok: false, error: 'Non connecté à une salle.' });
        return;
      }
      const { room, player } = binding;
      const choice = payload?.choice;
      const res = room.submitVote(player.id, choice);
      if (!res.ok) {
        cb?.({ ok: false, error: res.error });
        return;
      }

      const alivePlayers = room.players.getAlive();
      const votedCount = alivePlayers.filter((p) =>
        room.votes.hasVoted(room.currentRound, p.id)
      ).length;

      // Broadcast only that player voted — NEVER reveal the choice!
      io.to(room.code).emit('vote_locked', {
        playerId: player.id,
        votedCount,
        aliveCount: alivePlayers.length,
      });

      broadcastRoomState(io, room);
      cb?.({ ok: true, data: { choice } });
    });

    socket.on('next_round', (cb) => {
      const binding = roomManager.getBinding(socket.id);
      if (!binding) {
        cb?.({ ok: false, error: 'Non connecté à une salle.' });
        return;
      }
      const { room, player } = binding;
      if (!player.isHost) {
        cb?.({ ok: false, error: 'Seul l’hôte peut lancer la manche suivante.' });
        return;
      }
      const res = room.advanceAfterResults();
      cb?.(res);
    });

    socket.on('end_game', (cb) => {
      const binding = roomManager.getBinding(socket.id);
      if (!binding) {
        cb?.({ ok: false, error: 'Non connecté à une salle.' });
        return;
      }
      const { room, player } = binding;
      if (!player.isHost) {
        cb?.({ ok: false, error: 'Seul l’hôte peut terminer la partie.' });
        return;
      }
      if (room.phase === 'LOBBY' || room.phase === 'ENDED') {
        cb?.({ ok: false, error: 'Action invalide dans cette phase.' });
        return;
      }
      room.finishGame('HOST_ENDED');
      cb?.({ ok: true });
    });

    socket.on('restart_game', (cb) => {
      const binding = roomManager.getBinding(socket.id);
      if (!binding) {
        cb?.({ ok: false, error: 'Non connecté à une salle.' });
        return;
      }
      const { room, player } = binding;
      if (!player.isHost) {
        cb?.({ ok: false, error: 'Seul l’hôte peut relancer une partie.' });
        return;
      }
      if (room.phase !== 'ENDED') {
        cb?.({ ok: false, error: 'La partie n’est pas encore terminée.' });
        return;
      }
      room.restartToLobby();
      cb?.({ ok: true });
    });

    socket.on('disconnect', () => {
      roomManager.handleDisconnect(socket.id);
    });
  });
}
