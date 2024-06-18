import crypto from 'node:crypto';
import type {
  EndReason,
  GameSettings,
  RoundPlayerOutcome,
  RoundResult,
  RoundScenario,
  VoteChoice,
} from '../../../shared/types.js';
import { GAME_CONSTANTS } from '../../../shared/types.js';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Excludes ambiguous 0,O,1,I

export function generateRoomCode(length: number = GAME_CONSTANTS.ROOM_CODE_LENGTH): string {
  const bytes = crypto.randomBytes(length);
  let code = '';
  for (let i = 0; i < length; i++) {
    code += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
  }
  return code;
}

export function normalizeRoomCode(raw: string): string {
  return String(raw ?? '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function sanitizePlayerName(raw: string): string {
  return String(raw ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[<>"'`]/g, '')
    .slice(0, GAME_CONSTANTS.MAX_NAME_LENGTH);
}

export function validatePlayerName(name: string): string | null {
  if (!name || name.length < GAME_CONSTANTS.MIN_NAME_LENGTH) {
    return `Le pseudo doit contenir au moins ${GAME_CONSTANTS.MIN_NAME_LENGTH} caractères.`;
  }
  if (name.length > GAME_CONSTANTS.MAX_NAME_LENGTH) {
    return `Le pseudo ne peut pas dépasser ${GAME_CONSTANTS.MAX_NAME_LENGTH} caractères.`;
  }
  return null;
}

export function sanitizeSettings(input?: Partial<GameSettings>): GameSettings {
  const roundDurationSec =
    input?.roundDurationSec && GAME_CONSTANTS.ALLOWED_ROUND_DURATIONS.includes(input.roundDurationSec)
      ? input.roundDurationSec
      : GAME_CONSTANTS.DEFAULT_ROUND_DURATION_SEC;

  const maxRounds =
    input?.maxRounds !== undefined && GAME_CONSTANTS.ALLOWED_MAX_ROUNDS.includes(input.maxRounds)
      ? input.maxRounds
      : GAME_CONSTANTS.DEFAULT_MAX_ROUNDS;

  return { roundDurationSec, maxRounds };
}

export interface EvaluablePlayer {
  id: string;
  name: string;
  colorIndex: number;
  choice: VoteChoice | null;
}

/**
 * Pure server-authoritative resolver implementing the exact RED OR BLUE rules:
 *
 * Scenario 1: All voting players choose RED (redCount > 0, blueCount === 0)
 *   -> All RED players survive. (No BLUE players exist; any abstainer times out.)
 *
 * Scenario 2: Majority chooses BLUE (blueCount > redCount)
 *   -> ALL voting players survive, regardless of whether they chose RED or BLUE.
 *      Collective victory! (Abstainers who failed to make a choice are eliminated.)
 *
 * Scenario 3: Majority chooses RED (or exact tie where BLUE fails strict majority),
 *   and at least one player chose BLUE (blueCount > 0 && redCount >= blueCount)
 *   -> All RED players survive.
 *   -> All BLUE players are eliminated.
 *   -> Abstainers are eliminated.
 *
 * Edge case: Nobody voted before timer expired (redCount === 0 && blueCount === 0)
 *   -> All non-voting players are eliminated (ALL_TIMEOUT).
 */
export function evaluateRound(
  roundNumber: number,
  alivePlayers: EvaluablePlayer[],
  revealedAt: number = Date.now()
): RoundResult {
  let redCount = 0;
  let blueCount = 0;
  let abstainCount = 0;

  for (const player of alivePlayers) {
    if (player.choice === 'RED') redCount++;
    else if (player.choice === 'BLUE') blueCount++;
    else abstainCount++;
  }

  const totalAliveBefore = alivePlayers.length;
  const pct = (count: number) =>
    totalAliveBefore === 0 ? 0 : Math.round((count / totalAliveBefore) * 100);

  let scenario: RoundScenario;
  let title: string;
  let message: string;

  if (redCount === 0 && blueCount === 0) {
    scenario = 'ALL_TIMEOUT';
    title = 'SILENCE TOTAL';
    message = "Aucun joueur n'a fait son choix avant la fin du compte à rebours. L'inaction a condamné tout le monde.";
  } else if (blueCount === 0) {
    // Scenario 1: All voting players chose RED
    scenario = 'UNANIMOUS_RED';
    title = 'UNANIMITÉ ROUGE';
    message =
      abstainCount > 0
        ? "Tous les votants ont choisi le ROUGE et survivent. Les absents sont éliminés."
        : "Tous les joueurs ont choisi le ROUGE. Personne n'a pris le risque de la confiance — tous survivent.";
  } else if (blueCount > redCount) {
    // Scenario 2: Majority chose BLUE
    scenario = 'COLLECTIVE_VICTORY';
    title = 'VICTOIRE COLLECTIVE';
    message =
      abstainCount > 0
        ? "La majorité a choisi le BLEU. Tous les votants survivent, quel que soit leur choix. Les absents sont éliminés."
        : "La majorité a choisi le BLEU. La confiance l'emporte — tous les joueurs survivent, quel que soit leur choix !";
  } else {
    // Scenario 3: RED majority (or exact tie, where BLUE failed to reach majority) with >= 1 BLUE
    scenario = 'RED_MAJORITY_KILL';
    const isTie = redCount === blueCount;
    title = isTie ? 'ÉGALITÉ FATALE' : 'MAJORITÉ ROUGE';
    message = isTie
      ? `Égalité parfaite (${redCount} contre ${blueCount}) : le BLEU n'obtient pas la majorité. Tous les joueurs BLEU sont éliminés.`
      : `La majorité a choisi le ROUGE (${redCount} contre ${blueCount}). Tous les joueurs RED survivent. Tous les joueurs BLUE sont éliminés.`;
  }

  const survivors: RoundPlayerOutcome[] = [];
  const eliminated: RoundPlayerOutcome[] = [];
  const allOutcomes: RoundPlayerOutcome[] = [];

  for (const player of alivePlayers) {
    const timedOut = player.choice === null;
    let survived = false;

    if (!timedOut) {
      if (scenario === 'COLLECTIVE_VICTORY') {
        survived = true; // Everyone who voted survives, RED or BLUE
      } else if (scenario === 'UNANIMOUS_RED') {
        survived = player.choice === 'RED';
      } else if (scenario === 'RED_MAJORITY_KILL') {
        survived = player.choice === 'RED';
      }
    }

    const outcome: RoundPlayerOutcome = {
      playerId: player.id,
      name: player.name,
      choice: player.choice,
      survived,
      wasEliminatedThisRound: !survived,
      timedOut,
      colorIndex: player.colorIndex,
    };

    allOutcomes.push(outcome);
    if (survived) survivors.push(outcome);
    else eliminated.push(outcome);
  }

  // Sort deterministically: RED first then BLUE then abstainers, then alphabetically
  const choiceOrder = (c: VoteChoice | null) => (c === 'RED' ? 0 : c === 'BLUE' ? 1 : 2);
  const sortFn = (a: RoundPlayerOutcome, b: RoundPlayerOutcome) => {
    const diff = choiceOrder(a.choice) - choiceOrder(b.choice);
    return diff !== 0 ? diff : a.name.localeCompare(b.name);
  };
  survivors.sort(sortFn);
  eliminated.sort(sortFn);
  allOutcomes.sort(sortFn);

  return {
    roundNumber,
    scenario,
    redCount,
    blueCount,
    abstainCount,
    totalAliveBefore,
    totalAliveAfter: survivors.length,
    redPercent: pct(redCount),
    bluePercent: pct(blueCount),
    abstainPercent: pct(abstainCount),
    title,
    message,
    survivors,
    eliminated,
    allOutcomes,
    revealedAt,
  };
}

export function checkEndCondition(
  aliveAfter: number,
  roundNumber: number,
  maxRounds: number
): EndReason | null {
  if (aliveAfter === 0) return 'EXTINCTION';
  if (aliveAfter === 1) return 'LAST_SURVIVOR';
  if (maxRounds > 0 && roundNumber >= maxRounds) return 'MAX_ROUNDS';
  return null;
}

export function canStartGame(connectedCount: number): { ok: boolean; reason: string | null } {
  if (connectedCount < GAME_CONSTANTS.MIN_PLAYERS) {
    const missing = GAME_CONSTANTS.MIN_PLAYERS - connectedCount;
    return {
      ok: false,
      reason: `Il faut au moins ${GAME_CONSTANTS.MIN_PLAYERS} joueurs (encore ${missing}).`,
    };
  }
  if (connectedCount > GAME_CONSTANTS.MAX_PLAYERS) {
    return {
      ok: false,
      reason: `Maximum ${GAME_CONSTANTS.MAX_PLAYERS} joueurs par salle.`,
    };
  }
  return { ok: true, reason: null };
}
