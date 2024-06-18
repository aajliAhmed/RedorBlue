import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { EndReason, GamePhase, GameSettings, RoundResult, VoteChoice } from '../../../shared/types.js';
import { CONFIG } from '../config.js';

export interface StoredGameSummary {
  id: string;
  code: string;
  phase: GamePhase;
  currentRound: number;
  maxRounds: number;
  playerCount: number;
  survivorCount: number;
  createdAt: number;
  endedAt: number | null;
  endReason: EndReason | null;
}

export class GameDatabase {
  private db: DatabaseSync;

  constructor(dbPath: string = CONFIG.DB_PATH) {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.migrate();
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS games (
        id TEXT PRIMARY KEY,
        code TEXT NOT NULL,
        phase TEXT NOT NULL,
        host_player_id TEXT,
        round_duration_sec INTEGER NOT NULL,
        max_rounds INTEGER NOT NULL,
        current_round INTEGER NOT NULL DEFAULT 0,
        end_reason TEXT,
        created_at INTEGER NOT NULL,
        started_at INTEGER,
        ended_at INTEGER
      );

      CREATE INDEX IF NOT EXISTS idx_games_code ON games(code);

      CREATE TABLE IF NOT EXISTS players (
        id TEXT PRIMARY KEY,
        game_id TEXT NOT NULL,
        session_token TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        color_index INTEGER NOT NULL DEFAULT 0,
        is_host INTEGER NOT NULL DEFAULT 0,
        is_ready INTEGER NOT NULL DEFAULT 0,
        is_alive INTEGER NOT NULL DEFAULT 1,
        eliminated_round INTEGER,
        joined_at INTEGER NOT NULL,
        last_seen_at INTEGER NOT NULL,
        FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_players_game_id ON players(game_id);

      CREATE TABLE IF NOT EXISTS rounds (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        game_id TEXT NOT NULL,
        round_number INTEGER NOT NULL,
        scenario TEXT NOT NULL,
        red_count INTEGER NOT NULL,
        blue_count INTEGER NOT NULL,
        abstain_count INTEGER NOT NULL,
        alive_before INTEGER NOT NULL,
        alive_after INTEGER NOT NULL,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        revealed_at INTEGER NOT NULL,
        UNIQUE(game_id, round_number),
        FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS votes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        game_id TEXT NOT NULL,
        round_number INTEGER NOT NULL,
        player_id TEXT NOT NULL,
        choice TEXT,
        survived INTEGER,
        submitted_at INTEGER NOT NULL,
        UNIQUE(game_id, round_number, player_id),
        FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
        FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE
      );
    `);
  }

  public createGame(
    id: string,
    code: string,
    hostPlayerId: string,
    settings: GameSettings,
    createdAt: number
  ): void {
    const stmt = this.db.prepare(`
      INSERT INTO games (id, code, phase, host_player_id, round_duration_sec, max_rounds, current_round, created_at)
      VALUES (?, ?, 'LOBBY', ?, ?, ?, 0, ?)
    `);
    stmt.run(id, code, hostPlayerId, settings.roundDurationSec, settings.maxRounds, createdAt);
  }

  public updateGameState(
    gameId: string,
    fields: {
      phase?: GamePhase;
      hostPlayerId?: string;
      roundDurationSec?: number;
      maxRounds?: number;
      currentRound?: number;
      endReason?: EndReason | null;
      startedAt?: number | null;
      endedAt?: number | null;
    }
  ): void {
    const updates: string[] = [];
    const values: Array<string | number | null> = [];

    if (fields.phase !== undefined) {
      updates.push('phase = ?');
      values.push(fields.phase);
    }
    if (fields.hostPlayerId !== undefined) {
      updates.push('host_player_id = ?');
      values.push(fields.hostPlayerId);
    }
    if (fields.roundDurationSec !== undefined) {
      updates.push('round_duration_sec = ?');
      values.push(fields.roundDurationSec);
    }
    if (fields.maxRounds !== undefined) {
      updates.push('max_rounds = ?');
      values.push(fields.maxRounds);
    }
    if (fields.currentRound !== undefined) {
      updates.push('current_round = ?');
      values.push(fields.currentRound);
    }
    if (fields.endReason !== undefined) {
      updates.push('end_reason = ?');
      values.push(fields.endReason);
    }
    if (fields.startedAt !== undefined) {
      updates.push('started_at = ?');
      values.push(fields.startedAt);
    }
    if (fields.endedAt !== undefined) {
      updates.push('ended_at = ?');
      values.push(fields.endedAt);
    }

    if (updates.length === 0) return;
    values.push(gameId);
    const stmt = this.db.prepare(`UPDATE games SET ${updates.join(', ')} WHERE id = ?`);
    stmt.run(...values);
  }

  public upsertPlayer(player: {
    id: string;
    gameId: string;
    sessionToken: string;
    name: string;
    colorIndex: number;
    isHost: boolean;
    isReady: boolean;
    isAlive: boolean;
    eliminatedRound: number | null;
    joinedAt: number;
    lastSeenAt: number;
  }): void {
    const stmt = this.db.prepare(`
      INSERT INTO players (
        id, game_id, session_token, name, color_index, is_host, is_ready, is_alive, eliminated_round, joined_at, last_seen_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        is_host = excluded.is_host,
        is_ready = excluded.is_ready,
        is_alive = excluded.is_alive,
        eliminated_round = excluded.eliminated_round,
        last_seen_at = excluded.last_seen_at
    `);
    stmt.run(
      player.id,
      player.gameId,
      player.sessionToken,
      player.name,
      player.colorIndex,
      player.isHost ? 1 : 0,
      player.isReady ? 1 : 0,
      player.isAlive ? 1 : 0,
      player.eliminatedRound,
      player.joinedAt,
      player.lastSeenAt
    );
  }

  public removePlayer(playerId: string): void {
    const stmt = this.db.prepare('DELETE FROM players WHERE id = ?');
    stmt.run(playerId);
  }

  public insertVote(
    gameId: string,
    roundNumber: number,
    playerId: string,
    choice: VoteChoice,
    submittedAt: number
  ): boolean {
    try {
      const stmt = this.db.prepare(`
        INSERT INTO votes (game_id, round_number, player_id, choice, submitted_at)
        VALUES (?, ?, ?, ?, ?)
      `);
      stmt.run(gameId, roundNumber, playerId, choice, submittedAt);
      return true;
    } catch {
      // UNIQUE constraint prevents duplicate votes at DB level too
      return false;
    }
  }

  public saveRoundResult(gameId: string, result: RoundResult): void {
    const roundStmt = this.db.prepare(`
      INSERT OR REPLACE INTO rounds (
        game_id, round_number, scenario, red_count, blue_count, abstain_count,
        alive_before, alive_after, title, message, revealed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    roundStmt.run(
      gameId,
      result.roundNumber,
      result.scenario,
      result.redCount,
      result.blueCount,
      result.abstainCount,
      result.totalAliveBefore,
      result.totalAliveAfter,
      result.title,
      result.message,
      result.revealedAt
    );

    const voteUpdate = this.db.prepare(`
      INSERT INTO votes (game_id, round_number, player_id, choice, survived, submitted_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(game_id, round_number, player_id) DO UPDATE SET
        survived = excluded.survived
    `);

    const playerElimUpdate = this.db.prepare(`
      UPDATE players SET is_alive = ?, eliminated_round = ? WHERE id = ?
    `);

    for (const outcome of result.allOutcomes) {
      voteUpdate.run(
        gameId,
        result.roundNumber,
        outcome.playerId,
        outcome.choice,
        outcome.survived ? 1 : 0,
        result.revealedAt
      );
      if (!outcome.survived) {
        playerElimUpdate.run(0, result.roundNumber, outcome.playerId);
      }
    }
  }

  public resetPlayersForNewGame(gameId: string): void {
    const stmt = this.db.prepare(`
      UPDATE players SET is_ready = 0, is_alive = 1, eliminated_round = NULL WHERE game_id = ?
    `);
    stmt.run(gameId);
  }

  public getRecentGames(limit: number = 15): StoredGameSummary[] {
    const stmt = this.db.prepare(`
      SELECT
        g.id,
        g.code,
        g.phase,
        g.current_round AS currentRound,
        g.max_rounds AS maxRounds,
        g.end_reason AS endReason,
        g.created_at AS createdAt,
        g.ended_at AS endedAt,
        (SELECT COUNT(*) FROM players p WHERE p.game_id = g.id) AS playerCount,
        (SELECT COUNT(*) FROM players p WHERE p.game_id = g.id AND p.is_alive = 1) AS survivorCount
      FROM games g
      ORDER BY g.created_at DESC
      LIMIT ?
    `);
    return stmt.all(limit) as unknown as StoredGameSummary[];
  }

  public getStats(): { totalGames: number; totalPlayers: number; totalRounds: number } {
    const g = this.db.prepare('SELECT COUNT(*) AS c FROM games').get() as { c: number };
    const p = this.db.prepare('SELECT COUNT(*) AS c FROM players').get() as { c: number };
    const r = this.db.prepare('SELECT COUNT(*) AS c FROM rounds').get() as { c: number };
    return {
      totalGames: g.c,
      totalPlayers: p.c,
      totalRounds: r.c,
    };
  }

  public close(): void {
    this.db.close();
  }
}
