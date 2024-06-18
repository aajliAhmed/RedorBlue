export type VoteChoice = 'RED' | 'BLUE';

export type GamePhase =
  | 'LOBBY'
  | 'COUNTDOWN'
  | 'VOTING'
  | 'REVEAL'
  | 'RESULTS'
  | 'ENDED';

export type RoundScenario =
  | 'UNANIMOUS_RED'       // Scenario 1: All voting players chose RED
  | 'COLLECTIVE_VICTORY'  // Scenario 2: Majority (> 50%) chose BLUE -> all voting players survive
  | 'RED_MAJORITY_KILL'   // Scenario 3: RED majority (or tie) with >= 1 BLUE -> RED survive, BLUE eliminated
  | 'ALL_TIMEOUT';        // Edge case: nobody voted in time

export type EndReason =
  | 'LAST_SURVIVOR'
  | 'EXTINCTION'
  | 'MAX_ROUNDS'
  | 'HOST_ENDED'
  | 'COLLECTIVE_WIN';

export const GAME_CONSTANTS = {
  MIN_PLAYERS: 5,
  MAX_PLAYERS: 21,
  DEFAULT_ROUND_DURATION_SEC: 30,
  ALLOWED_ROUND_DURATIONS: [15, 20, 30, 45, 60] as readonly number[],
  DEFAULT_MAX_ROUNDS: 5,
  ALLOWED_MAX_ROUNDS: [3, 5, 7, 0] as readonly number[], // 0 = unlimited until <= 1 survivor
  COUNTDOWN_DURATION_MS: 3500,
  REVEAL_ANIMATION_MS: 4200,
  EARLY_LOCK_DELAY_MS: 900,
  ROOM_CODE_LENGTH: 6,
  MIN_NAME_LENGTH: 2,
  MAX_NAME_LENGTH: 16,
  DISCONNECT_GRACE_MS: 120000, // 2 minutes grace period to reconnect
} as const;

export interface GameSettings {
  roundDurationSec: number;
  maxRounds: number; // 0 = unlimited
}

export interface PublicPlayer {
  id: string;
  name: string;
  isHost: boolean;
  isReady: boolean;
  isAlive: boolean;
  isConnected: boolean;
  hasVoted: boolean;
  eliminatedRound: number | null;
  joinedAt: number;
  colorIndex: number;
}

export interface RoundPlayerOutcome {
  playerId: string;
  name: string;
  choice: VoteChoice | null; // null = timeout / abstention
  survived: boolean;
  wasEliminatedThisRound: boolean;
  timedOut: boolean;
  colorIndex: number;
}

export interface RoundResult {
  roundNumber: number;
  scenario: RoundScenario;
  redCount: number;
  blueCount: number;
  abstainCount: number;
  totalAliveBefore: number;
  totalAliveAfter: number;
  redPercent: number;
  bluePercent: number;
  abstainPercent: number;
  title: string;
  message: string;
  survivors: RoundPlayerOutcome[];
  eliminated: RoundPlayerOutcome[];
  allOutcomes: RoundPlayerOutcome[];
  revealedAt: number;
}

export interface GameStateSnapshot {
  gameId: string;
  code: string;
  phase: GamePhase;
  settings: GameSettings;
  currentRound: number;
  phaseStartedAt: number;
  phaseEndsAt: number | null;
  serverNow: number;
  players: PublicPlayer[];
  aliveCount: number;
  connectedCount: number;
  votedCount: number;
  latestResult: RoundResult | null;
  history: RoundResult[];
  endReason: EndReason | null;
  canStart: boolean;
  startBlockReason: string | null;
  myVote: VoteChoice | null; // ONLY ever populated for the requesting player themselves
}

export interface SessionInfo {
  gameCode: string;
  playerId: string;
  sessionToken: string;
  playerName: string;
}

export interface SocketResponse<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

export interface ClientToServerEvents {
  create_room: (
    payload: { playerName: string; settings?: Partial<GameSettings> },
    cb: (res: SocketResponse<{ session: SessionInfo; state: GameStateSnapshot }>) => void
  ) => void;
  join_room: (
    payload: { code: string; playerName: string },
    cb: (res: SocketResponse<{ session: SessionInfo; state: GameStateSnapshot }>) => void
  ) => void;
  reconnect_room: (
    payload: { code: string; sessionToken: string },
    cb: (res: SocketResponse<{ session: SessionInfo; state: GameStateSnapshot }>) => void
  ) => void;
  leave_room: (cb?: (res: SocketResponse) => void) => void;
  toggle_ready: (
    payload: { isReady?: boolean },
    cb?: (res: SocketResponse) => void
  ) => void;
  update_settings: (
    payload: Partial<GameSettings>,
    cb?: (res: SocketResponse) => void
  ) => void;
  kick_player: (
    payload: { targetPlayerId: string },
    cb?: (res: SocketResponse) => void
  ) => void;
  start_game: (cb?: (res: SocketResponse) => void) => void;
  submit_vote: (
    payload: { choice: VoteChoice },
    cb?: (res: SocketResponse<{ choice: VoteChoice }>) => void
  ) => void;
  next_round: (cb?: (res: SocketResponse) => void) => void;
  end_game: (cb?: (res: SocketResponse) => void) => void;
  restart_game: (cb?: (res: SocketResponse) => void) => void;
}

export interface ServerToClientEvents {
  game_state: (state: GameStateSnapshot) => void;
  player_joined: (payload: { playerId: string; name: string }) => void;
  player_left: (payload: { playerId: string; name: string; reason: 'left' | 'kicked' | 'timeout' }) => void;
  vote_locked: (payload: { playerId: string; votedCount: number; aliveCount: number }) => void;
  kicked: (payload: { reason: string }) => void;
  game_error: (payload: { message: string }) => void;
  sync_time: (payload: { serverNow: number }) => void;
}
