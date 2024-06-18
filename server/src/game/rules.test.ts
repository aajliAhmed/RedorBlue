import assert from 'node:assert/strict';
import { evaluateRound, checkEndCondition, canStartGame } from './rules.js';

const mk = (choices: Array<'RED' | 'BLUE' | null>) =>
  choices.map((choice, i) => ({
    id: `p${i + 1}`,
    name: `Joueur ${i + 1}`,
    colorIndex: i,
    choice,
  }));

// Scenario 1: All players choose RED
{
  const res = evaluateRound(1, mk(['RED', 'RED', 'RED', 'RED', 'RED']));
  assert.equal(res.scenario, 'UNANIMOUS_RED');
  assert.equal(res.redCount, 5);
  assert.equal(res.blueCount, 0);
  assert.equal(res.redPercent, 100);
  assert.equal(res.bluePercent, 0);
  assert.equal(res.survivors.length, 5);
  assert.equal(res.eliminated.length, 0);
  console.log('PASS Scenario 1: Unanimous RED');
}

// Scenario 2: Majority chooses BLUE -> ALL survive (including RED voters!)
{
  const res = evaluateRound(2, mk(['BLUE', 'BLUE', 'BLUE', 'RED', 'RED']));
  assert.equal(res.scenario, 'COLLECTIVE_VICTORY');
  assert.equal(res.redCount, 2);
  assert.equal(res.blueCount, 3);
  assert.equal(res.redPercent, 40);
  assert.equal(res.bluePercent, 60);
  assert.equal(res.survivors.length, 5);
  assert.equal(res.eliminated.length, 0);
  console.log('PASS Scenario 2: Majority BLUE saves everyone');
}

// Scenario 3: Majority chooses RED, >= 1 chooses BLUE -> RED survive, BLUE die
{
  const res = evaluateRound(3, mk(['RED', 'RED', 'RED', 'RED', 'BLUE']));
  assert.equal(res.scenario, 'RED_MAJORITY_KILL');
  assert.equal(res.redCount, 4);
  assert.equal(res.blueCount, 1);
  assert.equal(res.survivors.length, 4);
  assert.equal(res.eliminated.length, 1);
  assert.equal(res.eliminated[0].choice, 'BLUE');
  assert.ok(res.survivors.every((s) => s.choice === 'RED'));
  console.log('PASS Scenario 3: Majority RED eliminates BLUE');
}

// Tie edge case: BLUE does not have majority -> BLUE eliminated
{
  const res = evaluateRound(4, mk(['RED', 'RED', 'RED', 'BLUE', 'BLUE', 'BLUE']));
  assert.equal(res.scenario, 'RED_MAJORITY_KILL');
  assert.equal(res.survivors.length, 3);
  assert.equal(res.eliminated.length, 3);
  assert.ok(res.eliminated.every((e) => e.choice === 'BLUE'));
  console.log('PASS Tie case: BLUE fails majority, BLUE eliminated');
}

// Abstention / Timeout edge case
{
  const res = evaluateRound(5, mk(['BLUE', 'BLUE', 'BLUE', 'RED', null]));
  assert.equal(res.scenario, 'COLLECTIVE_VICTORY');
  assert.equal(res.abstainCount, 1);
  assert.equal(res.survivors.length, 4);
  assert.equal(res.eliminated.length, 1);
  assert.equal(res.eliminated[0].timedOut, true);
  console.log('PASS Timeout case: abstainer eliminated even on collective victory');
}

// All timeout
{
  const res = evaluateRound(6, mk([null, null, null, null, null]));
  assert.equal(res.scenario, 'ALL_TIMEOUT');
  assert.equal(res.survivors.length, 0);
  assert.equal(res.eliminated.length, 5);
  console.log('PASS All timeout case');
}

// Start validation (min 5, max 21)
assert.equal(canStartGame(4).ok, false);
assert.equal(canStartGame(5).ok, true);
assert.equal(canStartGame(21).ok, true);
assert.equal(canStartGame(22).ok, false);
console.log('PASS Start player count guards (5..21)');

// End condition checks
assert.equal(checkEndCondition(0, 2, 5), 'EXTINCTION');
assert.equal(checkEndCondition(1, 2, 5), 'LAST_SURVIVOR');
assert.equal(checkEndCondition(3, 5, 5), 'MAX_ROUNDS');
assert.equal(checkEndCondition(3, 5, 0), null);
assert.equal(checkEndCondition(4, 2, 5), null);
console.log('PASS End condition checks');

console.log('ALL GAME RULE TESTS PASSED!');
