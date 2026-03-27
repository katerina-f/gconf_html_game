import { LEVELS } from "./levels.js";

export { LEVELS } from "./levels.js";

const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]];

/** Максимум поворотов на пути (0 = только прямая линия, 1 = одна «ломаная»). */
export const MAX_PATH_TURNS = 1;

export function oppDir(d) {
  return (d + 2) % 4;
}

/**
 * Путь между двумя тайлами одного типа по пустым клеткам, внутри поля, ≤ MAX_PATH_TURNS поворотов.
 * @returns {Array<[number, number]>|null}
 */
export function findPath(grid, r1, c1, r2, c2) {
  const R = grid.length;
  const C = grid[0].length;
  const t = grid[r1][c1];
  if (t == null || grid[r2][c2] !== t) return null;
  if (r1 === r2 && c1 === c2) return null;

  const dr0 = Math.abs(r1 - r2) + Math.abs(c1 - c2);
  if (dr0 === 1) return [[r1, c1], [r2, c2]];

  const inB = (r, c) => r >= 0 && r < R && c >= 0 && c < C;

  const key = (r, c, ld) => `${r},${c},${ld}`;
  const best = new Map();
  const queue = [];

  for (let d = 0; d < 4; d++) {
    const nr = r1 + DIRS[d][0];
    const nc = c1 + DIRS[d][1];
    if (!inB(nr, nc)) continue;
    if (nr === r2 && nc === c2) return [[r1, c1], [r2, c2]];
    if (grid[nr][nc] != null) continue;
    best.set(key(nr, nc, d), 0);
    queue.push({
      r: nr,
      c: nc,
      lastD: d,
      turns: 0,
      path: [[r1, c1], [nr, nc]],
    });
  }

  while (queue.length) {
    const cur = queue.shift();
    const { r, c, lastD, turns, path } = cur;

    for (let nd = 0; nd < 4; nd++) {
      if (nd === oppDir(lastD)) continue;

      const nr = r + DIRS[nd][0];
      const nc = c + DIRS[nd][1];
      if (!inB(nr, nc)) continue;

      const newTurns = nd === lastD ? turns : turns + 1;
      if (newTurns > MAX_PATH_TURNS) continue;

      if (nr === r2 && nc === c2) {
        return [...path, [r2, c2]];
      }

      if (grid[nr][nc] != null) continue;

      const k = key(nr, nc, nd);
      const prev = best.get(k);
      if (prev !== undefined && prev <= newTurns) continue;
      best.set(k, newTurns);

      queue.push({
        r: nr,
        c: nc,
        lastD: nd,
        turns: newTurns,
        path: [...path, [nr, nc]],
      });
    }
  }

  return null;
}

export function canConnect(grid, r1, c1, r2, c2) {
  return findPath(grid, r1, c1, r2, c2) != null;
}

export function countPairsInGrid(g) {
  let n = 0;
  for (const row of g) for (const x of row) if (x != null) n++;
  return n / 2;
}

export function moveBudgetForLevel(pairs, levelIndex) {
  const base = pairs * 2;
  const slack = Math.max(2, Math.ceil(pairs * 0.28));
  const tutorial = levelIndex === 0 ? 2 : 0;
  return base + slack + tutorial;
}

/**
 * Секунды на уровень: первый уровень ровно 30 с, дальше +5 с за индекс и бонус за «тяжёлые» поля (много пар).
 */
export function timeLimitSecondsForLevel(levelIndex, pairs) {
  return 30 + levelIndex * 5 + Math.max(0, pairs - 4) * 3;
}

export const STORAGE_KEY = "memoryChains.progress.v1";

/**
 * @param {object|null} data — распарсенный JSON из localStorage
 * @param {number} lastLevelIndex — LEVELS.length - 1
 */
export function normalizeProgress(data, lastLevelIndex) {
  const maxI = lastLevelIndex;
  let maxUnlocked = 0;
  let lastPlayed = 0;
  if (data && data.v === 1) {
    maxUnlocked = Number(data.maxUnlocked);
    lastPlayed = Number(data.lastPlayed);
    if (!Number.isFinite(maxUnlocked)) maxUnlocked = 0;
    if (!Number.isFinite(lastPlayed)) lastPlayed = 0;
  }
  maxUnlocked = Math.max(0, Math.min(maxUnlocked, maxI));
  lastPlayed = Math.max(0, Math.min(lastPlayed, maxI));
  lastPlayed = Math.min(lastPlayed, maxUnlocked);
  return { maxUnlocked, lastPlayed };
}

export function lastLevelIndex() {
  return LEVELS.length - 1;
}
