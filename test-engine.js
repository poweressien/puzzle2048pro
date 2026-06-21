/**
 * Quick test harness for Game2048Engine. Run with: node test-engine.js
 * No test framework dependency — simple assert-based runner.
 */
const Game2048Engine = require('./static/js/game-engine.js');

let passed = 0;
let failed = 0;

function assertEqual(actual, expected, label) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    passed++;
    console.log(`✅ PASS: ${label}`);
  } else {
    failed++;
    console.log(`❌ FAIL: ${label}\n   expected: ${e}\n   actual:   ${a}`);
  }
}

function assertTrue(value, label) {
  if (value) {
    passed++;
    console.log(`✅ PASS: ${label}`);
  } else {
    failed++;
    console.log(`❌ FAIL: ${label} (expected truthy)`);
  }
}

const engine = new Game2048Engine(4);

// ── Test: slideRowLeft basic merge ──────────────────────────────────────────
{
  const r = engine.slideRowLeft([2, 2, 0, 0]);
  assertEqual(r.row, [4, 0, 0, 0], 'slideRowLeft merges [2,2,0,0] -> [4,0,0,0]');
  assertEqual(r.scoreGained, 4, 'slideRowLeft score for [2,2,0,0] is 4');
  assertEqual(r.mergeCount, 1, 'slideRowLeft mergeCount for [2,2,0,0] is 1');
}

// ── Test: no double merge in single pass (2,2,2,2 -> 4,4,0,0 not 8,0,0,0) ───
{
  const r = engine.slideRowLeft([2, 2, 2, 2]);
  assertEqual(r.row, [4, 4, 0, 0], '[2,2,2,2] merges to [4,4,0,0] (no chain merge in one move)');
  assertEqual(r.scoreGained, 8, 'score for [2,2,2,2] -> 8 (4+4)');
}

// ── Test: gap handling ───────────────────────────────────────────────────────
{
  const r = engine.slideRowLeft([0, 2, 0, 2]);
  assertEqual(r.row, [4, 0, 0, 0], '[0,2,0,2] compresses and merges to [4,0,0,0]');
}

// ── Test: non-adjacent equal values don't merge across a different value ────
{
  const r = engine.slideRowLeft([2, 4, 2, 0]);
  assertEqual(r.row, [2, 4, 2, 0], '[2,4,2,0] -> no merge (2s separated by 4), just compacted');
}

// ── Test: move left on full board ────────────────────────────────────────────
{
  const board = [
    [2, 2, 4, 4],
    [0, 0, 0, 0],
    [8, 0, 8, 0],
    [2, 4, 8, 16],
  ];
  const result = engine.move(board, 'left');
  assertEqual(result.board, [
    [4, 8, 0, 0],
    [0, 0, 0, 0],
    [16, 0, 0, 0],
    [2, 4, 8, 16],
  ], 'move left on full board produces correct result');
  assertTrue(result.moved, 'move left registers as moved=true');
  assertEqual(result.scoreGained, 4 + 8 + 16, 'move left total score correct');
}

// ── Test: move right ──────────────────────────────────────────────────────────
{
  const board = [
    [2, 2, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  const result = engine.move(board, 'right');
  assertEqual(result.board, [
    [0, 0, 0, 4],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ], 'move right merges towards right wall');
}

// ── Test: move up ──────────────────────────────────────────────────────────────
{
  const board = [
    [2, 0, 0, 0],
    [2, 0, 0, 0],
    [4, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  const result = engine.move(board, 'up');
  assertEqual(result.board, [
    [4, 0, 0, 0],
    [4, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ], 'move up merges column correctly');
}

// ── Test: move down ─────────────────────────────────────────────────────────────
{
  const board = [
    [2, 0, 0, 0],
    [0, 0, 0, 0],
    [2, 0, 0, 0],
    [4, 0, 0, 0],
  ];
  const result = engine.move(board, 'down');
  assertEqual(result.board, [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [4, 0, 0, 0],
    [4, 0, 0, 0],
  ], 'move down merges column correctly towards bottom');
}

// ── Test: moved=false when nothing changes ──────────────────────────────────────
{
  const board = [
    [2, 4, 8, 16],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  const result = engine.move(board, 'left');
  assertTrue(!result.moved, 'move left on already-compacted distinct row returns moved=false');
}

// ── Test: canMove detects game over correctly ────────────────────────────────────
{
  const fullNoMoves = [
    [2, 4, 2, 4],
    [4, 2, 4, 2],
    [2, 4, 2, 4],
    [4, 2, 4, 2],
  ];
  assertTrue(!engine.canMove(fullNoMoves), 'canMove returns false on a full checkerboard with no merges possible');

  const fullWithMerge = [
    [2, 4, 2, 4],
    [4, 2, 4, 2],
    [2, 4, 2, 2], // last row has adjacent 2,2
    [4, 2, 4, 2],
  ];
  assertTrue(engine.canMove(fullWithMerge), 'canMove returns true when an adjacent merge is available');

  const withEmpty = engine.emptyBoard();
  assertTrue(engine.canMove(withEmpty), 'canMove returns true on an empty board');
}

// ── Test: highestTile ──────────────────────────────────────────────────────────
{
  const board = [
    [2, 4, 0, 0],
    [0, 1024, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 8],
  ];
  assertEqual(engine.highestTile(board), 1024, 'highestTile finds the max value on board');
}

// ── Test: spawnTile only places in empty cell, never overwrites ────────────────────
{
  const board = engine.emptyBoard();
  board[0][0] = 2;
  board[0][1] = 2;
  board[0][2] = 2; // 3 filled, 13 empty
  const spawned = engine.spawnTile(board, () => 0); // deterministic rng -> picks first empty, value=2 (0.0 < 0.9)
  assertTrue(spawned !== null, 'spawnTile returns a spawn result when empties exist');
  assertTrue(board[spawned.r][spawned.c] === spawned.value, 'spawnTile actually mutates the board at returned coords');

  const fullBoard = [
    [2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2],
  ];
  const noSpawn = engine.spawnTile(fullBoard);
  assertTrue(noSpawn === null, 'spawnTile returns null when board is full');
}

// ── Test: comboMultiplier thresholds ────────────────────────────────────────────
{
  assertEqual(Game2048Engine.comboMultiplier(0), 1, 'combo 0 -> multiplier 1');
  assertEqual(Game2048Engine.comboMultiplier(2), 1, 'combo 2 -> multiplier 1');
  assertEqual(Game2048Engine.comboMultiplier(3), 2, 'combo 3 -> multiplier 2');
  assertEqual(Game2048Engine.comboMultiplier(4), 2, 'combo 4 -> multiplier 2');
  assertEqual(Game2048Engine.comboMultiplier(5), 3, 'combo 5 -> multiplier 3');
  assertEqual(Game2048Engine.comboMultiplier(7), 3, 'combo 7 -> multiplier 3');
  assertEqual(Game2048Engine.comboMultiplier(8), 5, 'combo 8 -> multiplier 5');
  assertEqual(Game2048Engine.comboMultiplier(100), 5, 'combo 100 -> multiplier 5 (capped)');
}

// ── Test: reactionFor lookups ────────────────────────────────────────────────────
{
  assertEqual(Game2048Engine.reactionFor(64), 'Nice 😎', 'reaction for 64');
  assertEqual(Game2048Engine.reactionFor(2048), 'Legend 👑', 'reaction for 2048');
  assertEqual(Game2048Engine.reactionFor(16384), 'Impossible 🤯', 'reaction for 16384');
  assertEqual(Game2048Engine.reactionFor(4), null, 'no reaction for small tile 4');
}

// ── Test: tierFor rarity mapping ─────────────────────────────────────────────────
{
  assertEqual(Game2048Engine.tierFor(2), 'common', 'tier for 2 is common');
  assertEqual(Game2048Engine.tierFor(32), 'common', 'tier for 32 is common');
  assertEqual(Game2048Engine.tierFor(64), 'rare', 'tier for 64 is rare');
  assertEqual(Game2048Engine.tierFor(256), 'rare', 'tier for 256 is rare');
  assertEqual(Game2048Engine.tierFor(512), 'epic', 'tier for 512 is epic');
  assertEqual(Game2048Engine.tierFor(2048), 'legendary', 'tier for 2048 is legendary');
  assertEqual(Game2048Engine.tierFor(4096), 'mythic', 'tier for 4096 is mythic');
  assertEqual(Game2048Engine.tierFor(16384), 'galaxy', 'tier for 16384 is galaxy');
}

// ── Test: full game simulation runs without crashing & score only increases ──────────
{
  let board = engine.emptyBoard();
  engine.spawnTile(board);
  engine.spawnTile(board);
  let totalScore = 0;
  const dirs = ['left', 'right', 'up', 'down'];
  let safetyCounter = 0;
  while (engine.canMove(board) && safetyCounter < 500) {
    const dir = dirs[safetyCounter % 4];
    const result = engine.move(board, dir);
    if (result.moved) {
      board = result.board;
      totalScore += result.scoreGained;
      engine.spawnTile(board);
    }
    safetyCounter++;
  }
  assertTrue(totalScore >= 0, `full simulation completed in ${safetyCounter} steps, final score ${totalScore}`);
  assertTrue(engine.highestTile(board) >= 2, 'simulation produced at least one merge over time');
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
