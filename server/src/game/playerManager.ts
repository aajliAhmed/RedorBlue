import crypto from 'node:crypto';
import type { PublicPlayer } from '../../../shared/types.js';

export interface PlayerRecord {
  id: string;
  gameId: string;
  sessionToken: string;
  socketId: string | null;
  name: string;
  isHost: boolean;
  isReady: boolean;
  isAlive: boolean;
  isConnected: boolean;
  eliminatedRound: number | null;
  joinedAt: number;
  lastSeenAt: number;
  disconnectedAt: number | null;
  colorIndex: number;
}

export class PlayerManager {
  private players: Map<string, PlayerRecord> = new Map();
  private tokenIndex: Map<string, string> = new Map(); // sessionToken -> playerId
  private nextColorIndex = 0;

  public addPlayer(params: {
    gameId: string;
    name: string;
    socketId: string;
    isHost: boolean;
  }): PlayerRecord {
    const now = Date.now();
    const record: PlayerRecord = {
      id: crypto.randomUUID(),
      gameId: params.gameId,
      sessionToken: crypto.randomUUID(),
      socketId: params.socketId,
      name: params.name,
      isHost: params.isHost,
      isReady: false,
      isAlive: true,
      isConnected: true,
      eliminatedRound: null,
      joinedAt: now,
      lastSeenAt: now,
      disconnectedAt: null,
      colorIndex: this.nextColorIndex++,
    };
    this.players.set(record.id, record);
    this.tokenIndex.set(record.sessionToken, record.id);
    return record;
  }

  public getById(playerId: string): PlayerRecord | undefined {
    return this.players.get(playerId);
  }

  public getBySessionToken(token: string): PlayerRecord | undefined {
    const id = this.tokenIndex.get(token);
    return id ? this.players.get(id) : undefined;
  }

  public getBySocketId(socketId: string): PlayerRecord | undefined {
    for (const p of this.players.values()) {
      if (p.socketId === socketId) return p;
    }
    return undefined;
  }

  public isNameTaken(name: string, excludePlayerId?: string): boolean {
    const lower = name.toLowerCase();
    for (const p of this.players.values()) {
      if (p.id !== excludePlayerId && p.name.toLowerCase() === lower) {
        return true;
      }
    }
    return false;
  }

  public removePlayer(playerId: string): PlayerRecord | null {
    const p = this.players.get(playerId);
    if (!p) return null;
    this.players.delete(playerId);
    this.tokenIndex.delete(p.sessionToken);
    return p;
  }

  public markDisconnected(playerId: string): PlayerRecord | null {
    const p = this.players.get(playerId);
    if (!p) return null;
    const now = Date.now();
    p.isConnected = false;
    p.socketId = null;
    p.disconnectedAt = now;
    p.lastSeenAt = now;
    return p;
  }

  public markReconnected(playerId: string, socketId: string): PlayerRecord | null {
    const p = this.players.get(playerId);
    if (!p) return null;
    p.isConnected = true;
    p.socketId = socketId;
    p.disconnectedAt = null;
    p.lastSeenAt = Date.now();
    return p;
  }

  public transferHostIfNeeded(departedPlayerId?: string): PlayerRecord | null {
    const currentHost = this.getHost();
    if (currentHost && currentHost.isConnected && currentHost.id !== departedPlayerId) {
      return currentHost;
    }

    // Prefer connected players ordered by join time
    const candidates = this.getAll()
      .filter((p) => p.id !== departedPlayerId && p.isConnected)
      .sort((a, b) => a.joinedAt - b.joinedAt);

    if (candidates.length === 0) return null;

    if (currentHost) currentHost.isHost = false;
    const nextHost = candidates[0];
    nextHost.isHost = true;
    return nextHost;
  }

  public getHost(): PlayerRecord | undefined {
    for (const p of this.players.values()) {
      if (p.isHost) return p;
    }
    return undefined;
  }

  public getAll(): PlayerRecord[] {
    return Array.from(this.players.values()).sort((a, b) => a.joinedAt - b.joinedAt);
  }

  public getConnected(): PlayerRecord[] {
    return this.getAll().filter((p) => p.isConnected);
  }

  public getAlive(): PlayerRecord[] {
    return this.getAll().filter((p) => p.isAlive);
  }

  public size(): number {
    return this.players.size;
  }

  public resetForNewGame(): void {
    for (const p of this.players.values()) {
      p.isReady = false;
      p.isAlive = true;
      p.eliminatedRound = null;
    }
  }

  public toPublicPlayers(hasVotedFn: (playerId: string) => boolean): PublicPlayer[] {
    return this.getAll().map((p) => ({
      id: p.id,
      name: p.name,
      isHost: p.isHost,
      isReady: p.isReady,
      isAlive: p.isAlive,
      isConnected: p.isConnected,
      hasVoted: hasVotedFn(p.id),
      eliminatedRound: p.eliminatedRound,
      joinedAt: p.joinedAt,
      colorIndex: p.colorIndex,
    }));
  }
}
