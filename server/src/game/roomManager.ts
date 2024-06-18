import crypto from 'node:crypto';
import type {
  EndReason,
  GamePhase,
  GameSettings,
  GameStateSnapshot,
  RoundResult,
  VoteChoice,
} from '../../../shared/types.js';
import { GAME_CONSTANTS } from '../../../shared/types.js';
import type { GameDatabase } from '../db/database.js';
import { PlayerManager, type PlayerRecord } from './playerManager.js';
import {
  canStartGame,
  checkEndCondition,
  evaluateRound,
  generateRoomCode,
  normalizeRoomCode,
  sanitizePlayerName,
  sanitizeSettings,
  validatePlayerName,
} from './rules.js';
import { VoteManager } from './voteManager.js';

export type RoomBroadcastCallback = (room: GameRoom) => void;

export class GameRoom {
  public gameId: string;
  public readonly code: string;
  public phase: GamePhase = 'LOBBY';
  public settings: GameSettings;
  public currentRound = 0;
  public phaseStartedAt: number = Date.now();
  public phaseEndsAt: number | null = null;
  public latestResult: RoundResult | null = null;
  public history: RoundResult[] = [];
  public endReason: EndReason | null = null;
  public readonly players = new PlayerManager();
  public readonly votes = new VoteManager();

  private phaseTimer: NodeJS.Timeout | null = null;
  private earlyLockTimer: NodeJS.Timeout | null = null;
  private disconnectTimers: Map<string, NodeJS.Timeout> = new Map();
  private readonly db: GameDatabase;
  private readonly onStateChange: RoomBroadcastCallback;

  constructor(
    code: string,
    settings: GameSettings,
    db: GameDatabase,
    onStateChange: RoomBroadcastCallback
  ) {
    this.gameId = crypto.randomUUID();
    this.code = code;
    this.settings = settings;
    this.db = db;
    this.onStateChange = onStateChange;
  }

  public clearTimers(): void {
    if (this.phaseTimer) {
      clearTimeout(this.phaseTimer);
      this.phaseTimer = null;
    }
    if (this.earlyLockTimer) {
      clearTimeout(this.earlyLockTimer);
      this.earlyLockTimer = null;
    }
    for (const timer of this.disconnectTimers.values()) {
      clearTimeout(timer);
    }
    this.disconnectTimers.clear();
  }

  public clearDisconnectTimer(playerId: string): void {
    const existing = this.disconnectTimers.get(playerId);
    if (existing) {
      clearTimeout(existing);
      this.disconnectTimers.delete(playerId);
    }
  }

  public scheduleDisconnectCleanup(playerId: string, onExpire: () => void): void {
    this.clearDisconnectTimer(playerId);
    const timer = setTimeout(() => {
      this.disconnectTimers.delete(playerId);
      onExpire();
    }, GAME_CONSTANTS.DISCONNECT_GRACE_MS);
    this.disconnectTimers.set(playerId, timer);
  }

  public getSnapshotFor(viewerPlayerId: string | null): GameStateSnapshot {
    const connectedCount = this.players.getConnected().length;
    const alivePlayers = this.players.getAlive();
    const aliveCount = alivePlayers.length;
    const votedCount =
      this.phase === 'VOTING'
        ? alivePlayers.filter((p) => this.votes.hasVoted(this.currentRound, p.id)).length
        : 0;

    const startCheck = canStartGame(connectedCount);
    const viewerVote =
      viewerPlayerId && (this.phase === 'VOTING' || this.phase === 'REVEAL' || this.phase === 'RESULTS')
        ? this.votes.getPlayerVote(this.currentRound, viewerPlayerId)
        : null;

    return {
      gameId: this.gameId,
      code: this.code,
      phase: this.phase,
      settings: { ...this.settings },
      currentRound: this.currentRound,
      phaseStartedAt: this.phaseStartedAt,
      phaseEndsAt: this.phaseEndsAt,
      serverNow: Date.now(),
      players: this.players.toPublicPlayers((id) =>
        this.phase === 'VOTING' ? this.votes.hasVoted(this.currentRound, id) : false
      ),
      aliveCount,
      connectedCount,
      votedCount,
      latestResult: this.latestResult,
      history: this.history,
      endReason: this.endReason,
      canStart: this.phase === 'LOBBY' && startCheck.ok,
      startBlockReason: this.phase === 'LOBBY' ? startCheck.reason : null,
      myVote: viewerVote,
    };
  }

  public persistPlayer(player: PlayerRecord): void {
    this.db.upsertPlayer({
      id: player.id,
      gameId: this.gameId,
      sessionToken: player.sessionToken,
      name: player.name,
      colorIndex: player.colorIndex,
      isHost: player.isHost,
      isReady: player.isReady,
      isAlive: player.isAlive,
      eliminatedRound: player.eliminatedRound,
      joinedAt: player.joinedAt,
      lastSeenAt: player.lastSeenAt,
    });
  }

  public startNewRound(): void {
    this.clearPhaseTimers();
    this.currentRound += 1;
    this.latestResult = null;
    this.phase = 'COUNTDOWN';
    this.phaseStartedAt = Date.now();
    this.phaseEndsAt = this.phaseStartedAt + GAME_CONSTANTS.COUNTDOWN_DURATION_MS;
    this.votes.startRound(this.currentRound);

    this.db.updateGameState(this.gameId, {
      phase: 'COUNTDOWN',
      currentRound: this.currentRound,
      startedAt: this.currentRound === 1 ? this.phaseStartedAt : undefined,
    });

    this.onStateChange(this);

    this.phaseTimer = setTimeout(() => {
      this.enterVotingPhase();
    }, GAME_CONSTANTS.COUNTDOWN_DURATION_MS);
  }

  private enterVotingPhase(): void {
    this.clearPhaseTimers();
    this.phase = 'VOTING';
    this.phaseStartedAt = Date.now();
    this.phaseEndsAt = this.phaseStartedAt + this.settings.roundDurationSec * 1000;

    this.db.updateGameState(this.gameId, { phase: 'VOTING' });
    this.onStateChange(this);

    this.phaseTimer = setTimeout(() => {
      this.resolveAndReveal();
    }, this.settings.roundDurationSec * 1000);
  }

  public submitVote(playerId: string, choice: VoteChoice): { ok: boolean; error?: string } {
    if (this.phase !== 'VOTING') {
      return { ok: false, error: 'Le vote n’est pas ouvert actuellement.' };
    }
    if (this.phaseEndsAt && Date.now() >= this.phaseEndsAt) {
      return { ok: false, error: 'Le compte à rebours est terminé.' };
    }
    if (choice !== 'RED' && choice !== 'BLUE') {
      return { ok: false, error: 'Choix invalide.' };
    }

    const player = this.players.getById(playerId);
    if (!player) {
      return { ok: false, error: 'Joueur introuvable dans cette partie.' };
    }
    if (!player.isAlive) {
      return { ok: false, error: 'Les joueurs éliminés ne peuvent plus voter.' };
    }
    if (this.votes.hasVoted(this.currentRound, playerId)) {
      return { ok: false, error: 'Votre vote est déjà verrouillé et définitif.' };
    }

    const dbInserted = this.db.insertVote(this.gameId, this.currentRound, playerId, choice, Date.now());
    if (!dbInserted) {
      return { ok: false, error: 'Votre vote a déjà été enregistré.' };
    }

    const memRecorded = this.votes.recordVote(this.currentRound, playerId, choice);
    if (!memRecorded) {
      return { ok: false, error: 'Votre vote est déjà verrouillé.' };
    }

    // Check if all alive players have locked in their votes
    const alivePlayers = this.players.getAlive();
    const allVoted = alivePlayers.every((p) => this.votes.hasVoted(this.currentRound, p.id));
    if (allVoted && !this.earlyLockTimer) {
      if (this.phaseTimer) {
        clearTimeout(this.phaseTimer);
        this.phaseTimer = null;
      }
      this.earlyLockTimer = setTimeout(() => {
        this.earlyLockTimer = null;
        this.resolveAndReveal();
      }, GAME_CONSTANTS.EARLY_LOCK_DELAY_MS);
    }

    return { ok: true };
  }

  private resolveAndReveal(): void {
    if (this.phase !== 'VOTING') return;
    this.clearPhaseTimers();

    const alivePlayers = this.players.getAlive();
    const evaluable = alivePlayers.map((p) => ({
      id: p.id,
      name: p.name,
      colorIndex: p.colorIndex,
      choice: this.votes.getPlayerVote(this.currentRound, p.id),
    }));

    const now = Date.now();
    const result = evaluateRound(this.currentRound, evaluable, now);

    // Apply eliminations strictly server-side
    for (const outcome of result.eliminated) {
      const p = this.players.getById(outcome.playerId);
      if (p) {
        p.isAlive = false;
        p.eliminatedRound = this.currentRound;
      }
    }

    this.latestResult = result;
    this.history.push(result);
    this.phase = 'REVEAL';
    this.phaseStartedAt = now;
    this.phaseEndsAt = now + GAME_CONSTANTS.REVEAL_ANIMATION_MS;

    this.db.saveRoundResult(this.gameId, result);
    this.db.updateGameState(this.gameId, { phase: 'REVEAL' });

    this.onStateChange(this);

    this.phaseTimer = setTimeout(() => {
      this.enterResultsPhase();
    }, GAME_CONSTANTS.REVEAL_ANIMATION_MS);
  }

  private enterResultsPhase(): void {
    if (this.phase !== 'REVEAL') return;
    this.clearPhaseTimers();
    this.phase = 'RESULTS';
    this.phaseStartedAt = Date.now();
    this.phaseEndsAt = null;
    this.db.updateGameState(this.gameId, { phase: 'RESULTS' });
    this.onStateChange(this);
  }

  public advanceAfterResults(): { ok: boolean; error?: string } {
    if (this.phase !== 'RESULTS') {
      return { ok: false, error: 'Impossible de passer à la manche suivante maintenant.' };
    }

    const aliveAfter = this.players.getAlive().length;
    const endReason = checkEndCondition(aliveAfter, this.currentRound, this.settings.maxRounds);

    if (endReason) {
      this.finishGame(endReason);
      return { ok: true };
    }

    this.startNewRound();
    return { ok: true };
  }

  public finishGame(reason: EndReason): void {
    this.clearPhaseTimers();
    this.phase = 'ENDED';
    this.endReason = reason;
    this.phaseStartedAt = Date.now();
    this.phaseEndsAt = null;

    this.db.updateGameState(this.gameId, {
      phase: 'ENDED',
      endReason: reason,
      endedAt: this.phaseStartedAt,
    });
    this.onStateChange(this);
  }

  public restartToLobby(): void {
    this.clearPhaseTimers();

    // Start a fresh persisted game record under the same room code so history stays archived
    const newGameId = crypto.randomUUID();
    const now = Date.now();
    this.gameId = newGameId;
    this.phase = 'LOBBY';
    this.currentRound = 0;
    this.phaseStartedAt = now;
    this.phaseEndsAt = null;
    this.latestResult = null;
    this.history = [];
    this.endReason = null;
    this.votes.reset();

    // Remove permanently disconnected players on reset
    for (const p of this.players.getAll()) {
      if (!p.isConnected) {
        this.players.removePlayer(p.id);
      } else {
        p.gameId = newGameId;
        p.isReady = false;
        p.isAlive = true;
        p.eliminatedRound = null;
      }
    }

    this.players.transferHostIfNeeded();
    const host = this.players.getHost();
    this.db.createGame(newGameId, this.code, host?.id ?? '', this.settings, now);
    for (const p of this.players.getAll()) {
      this.persistPlayer(p);
    }

    this.onStateChange(this);
  }

  private clearPhaseTimers(): void {
    if (this.phaseTimer) {
      clearTimeout(this.phaseTimer);
      this.phaseTimer = null;
    }
    if (this.earlyLockTimer) {
      clearTimeout(this.earlyLockTimer);
      this.earlyLockTimer = null;
    }
  }
}

export class RoomManager {
  private rooms: Map<string, GameRoom> = new Map();
  private socketToRoom: Map<string, { code: string; playerId: string }> = new Map();
  private readonly db: GameDatabase;
  private readonly onRoomStateChange: RoomBroadcastCallback;

  constructor(db: GameDatabase, onRoomStateChange: RoomBroadcastCallback) {
    this.db = db;
    this.onRoomStateChange = onRoomStateChange;
  }

  private generateUniqueCode(): string {
    for (let i = 0; i < 20; i++) {
      const code = generateRoomCode();
      if (!this.rooms.has(code)) return code;
    }
    return generateRoomCode(8);
  }

  public getRoom(code: string): GameRoom | undefined {
    return this.rooms.get(normalizeRoomCode(code));
  }

  public getBinding(socketId: string): { room: GameRoom; player: PlayerRecord } | null {
    const bind = this.socketToRoom.get(socketId);
    if (!bind) return null;
    const room = this.rooms.get(bind.code);
    if (!room) {
      this.socketToRoom.delete(socketId);
      return null;
    }
    const player = room.players.getById(bind.playerId);
    if (!player) {
      this.socketToRoom.delete(socketId);
      return null;
    }
    return { room, player };
  }

  public createRoom(
    socketId: string,
    rawName: string,
    rawSettings?: Partial<GameSettings>
  ): { ok: true; room: GameRoom; player: PlayerRecord } | { ok: false; error: string } {
    const name = sanitizePlayerName(rawName);
    const nameErr = validatePlayerName(name);
    if (nameErr) return { ok: false, error: nameErr };

    // Clean up any existing binding for this socket
    this.leaveCurrentRoom(socketId);

    const code = this.generateUniqueCode();
    const settings = sanitizeSettings(rawSettings);
    const room = new GameRoom(code, settings, this.db, this.onRoomStateChange);

    const player = room.players.addPlayer({
      gameId: room.gameId,
      name,
      socketId,
      isHost: true,
    });

    this.db.createGame(room.gameId, room.code, player.id, settings, Date.now());
    room.persistPlayer(player);

    this.rooms.set(code, room);
    this.socketToRoom.set(socketId, { code, playerId: player.id });
    return { ok: true, room, player };
  }

  public joinRoom(
    socketId: string,
    rawCode: string,
    rawName: string
  ): { ok: true; room: GameRoom; player: PlayerRecord } | { ok: false; error: string } {
    const code = normalizeRoomCode(rawCode);
    if (!code) return { ok: false, error: 'Code de salle invalide.' };

    const name = sanitizePlayerName(rawName);
    const nameErr = validatePlayerName(name);
    if (nameErr) return { ok: false, error: nameErr };

    const room = this.rooms.get(code);
    if (!room) return { ok: false, error: `Aucune salle active avec le code ${code}.` };
    if (room.phase !== 'LOBBY') {
      return { ok: false, error: 'Cette partie a déjà commencé.' };
    }
    if (room.players.size() >= GAME_CONSTANTS.MAX_PLAYERS) {
      return { ok: false, error: `La salle est complète (${GAME_CONSTANTS.MAX_PLAYERS}/${GAME_CONSTANTS.MAX_PLAYERS}).` };
    }
    if (room.players.isNameTaken(name)) {
      return { ok: false, error: `Le pseudo "${name}" est déjà utilisé dans cette salle.` };
    }

    this.leaveCurrentRoom(socketId);

    const player = room.players.addPlayer({
      gameId: room.gameId,
      name,
      socketId,
      isHost: false,
    });
    room.persistPlayer(player);
    this.socketToRoom.set(socketId, { code, playerId: player.id });

    return { ok: true, room, player };
  }

  public reconnectRoom(
    socketId: string,
    rawCode: string,
    sessionToken: string
  ): { ok: true; room: GameRoom; player: PlayerRecord } | { ok: false; error: string } {
    const code = normalizeRoomCode(rawCode);
    const room = this.rooms.get(code);
    if (!room) return { ok: false, error: 'La salle n’existe plus.' };

    const player = room.players.getBySessionToken(sessionToken);
    if (!player) return { ok: false, error: 'Session expirée ou introuvable.' };

    // Detach previous socket binding if still present
    if (player.socketId && player.socketId !== socketId) {
      this.socketToRoom.delete(player.socketId);
    }

    room.clearDisconnectTimer(player.id);
    room.players.markReconnected(player.id, socketId);
    room.persistPlayer(player);
    this.socketToRoom.set(socketId, { code, playerId: player.id });

    return { ok: true, room, player };
  }

  public leaveCurrentRoom(socketId: string): { room: GameRoom; player: PlayerRecord } | null {
    const binding = this.getBinding(socketId);
    if (!binding) return null;

    const { room, player } = binding;
    this.socketToRoom.delete(socketId);
    room.clearDisconnectTimer(player.id);

    if (room.phase === 'LOBBY') {
      room.players.removePlayer(player.id);
      this.db.removePlayer(player.id);
    } else {
      room.players.markDisconnected(player.id);
      room.persistPlayer(player);
    }

    const newHost = room.players.transferHostIfNeeded(player.id);
    if (newHost) {
      room.persistPlayer(newHost);
      this.db.updateGameState(room.gameId, { hostPlayerId: newHost.id });
    }

    if (room.players.getConnected().length === 0) {
      if (room.phase === 'LOBBY') {
        room.clearTimers();
        this.rooms.delete(room.code);
      } else {
        // Schedule room cleanup if everyone stays disconnected
        room.scheduleDisconnectCleanup('__room__', () => {
          if (room.players.getConnected().length === 0) {
            room.clearTimers();
            this.rooms.delete(room.code);
          }
        });
      }
    } else {
      this.onRoomStateChange(room);
    }

    return { room, player };
  }

  public handleDisconnect(socketId: string): { room: GameRoom; player: PlayerRecord } | null {
    const binding = this.getBinding(socketId);
    if (!binding) return null;

    const { room, player } = binding;
    this.socketToRoom.delete(socketId);
    room.players.markDisconnected(player.id);
    room.persistPlayer(player);

    // If host drops, assign a connected host after short grace in-game or immediately in lobby
    if (room.phase === 'LOBBY') {
      const nextHost = room.players.transferHostIfNeeded(player.id);
      if (nextHost) {
        room.persistPlayer(nextHost);
        this.db.updateGameState(room.gameId, { hostPlayerId: nextHost.id });
      }
    }

    room.scheduleDisconnectCleanup(player.id, () => {
      const p = room.players.getById(player.id);
      if (!p || p.isConnected) return;

      if (room.phase === 'LOBBY') {
        room.players.removePlayer(player.id);
        this.db.removePlayer(player.id);
      }

      const nextHost = room.players.transferHostIfNeeded(player.id);
      if (nextHost) {
        room.persistPlayer(nextHost);
        this.db.updateGameState(room.gameId, { hostPlayerId: nextHost.id });
      }

      if (room.players.getConnected().length === 0) {
        room.clearTimers();
        this.rooms.delete(room.code);
      } else {
        this.onRoomStateChange(room);
      }
    });

    this.onRoomStateChange(room);
    return { room, player };
  }

  public kickPlayer(
    hostSocketId: string,
    targetPlayerId: string
  ): { ok: true; room: GameRoom; target: PlayerRecord } | { ok: false; error: string } {
    const binding = this.getBinding(hostSocketId);
    if (!binding) return { ok: false, error: 'Vous n’êtes dans aucune salle.' };
    const { room, player } = binding;
    if (!player.isHost) return { ok: false, error: 'Seul l’hôte peut exclure un joueur.' };
    if (room.phase !== 'LOBBY') {
      return { ok: false, error: 'Impossible d’exclure un joueur une fois la partie lancée.' };
    }
    if (player.id === targetPlayerId) {
      return { ok: false, error: 'Vous ne pouvez pas vous exclure vous-même.' };
    }

    const target = room.players.getById(targetPlayerId);
    if (!target) return { ok: false, error: 'Joueur introuvable.' };

    room.clearDisconnectTimer(target.id);
    if (target.socketId) {
      this.socketToRoom.delete(target.socketId);
    }
    room.players.removePlayer(target.id);
    this.db.removePlayer(target.id);

    this.onRoomStateChange(room);
    return { ok: true, room, target };
  }

  public getActiveRoomCount(): number {
    return this.rooms.size;
  }

  public getActivePlayerCount(): number {
    let total = 0;
    for (const room of this.rooms.values()) {
      total += room.players.getConnected().length;
    }
    return total;
  }

  public shutdown(): void {
    for (const room of this.rooms.values()) {
      room.clearTimers();
    }
    this.rooms.clear();
    this.socketToRoom.clear();
  }
}
