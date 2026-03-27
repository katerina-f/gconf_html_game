import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  findPath,
  canConnect,
  countPairsInGrid,
  moveBudgetForLevel,
  timeLimitSecondsForLevel,
  normalizeProgress,
  oppDir,
  MAX_PATH_TURNS,
  LEVELS,
  lastLevelIndex,
} from "../src/game-logic.js";

function positionsByType(grid) {
  const m = new Map();
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[0].length; c++) {
      const t = grid[r][c];
      if (t == null) continue;
      if (!m.has(t)) m.set(t, []);
      m.get(t).push([r, c]);
    }
  }
  return m;
}

describe("oppDir", () => {
  it("противоположное направление", () => {
    assert.equal(oppDir(0), 2);
    assert.equal(oppDir(1), 3);
    assert.equal(oppDir(2), 0);
    assert.equal(oppDir(3), 1);
  });
});

describe("findPath", () => {
  it("соседние одинаковые тайлы — путь из двух клеток", () => {
    const g = [
      [1, 1],
      [null, null],
    ];
    const p = findPath(g, 0, 0, 0, 1);
    assert.ok(p);
    assert.deepEqual(p, [
      [0, 0],
      [0, 1],
    ]);
  });

  it("прямая линия через пустые клетки", () => {
    const g = [
      [1, null, null, 1],
    ];
    const p = findPath(g, 0, 0, 0, 3);
    assert.ok(p);
    assert.equal(p.length, 4);
    assert.deepEqual(p[0], [0, 0]);
    assert.deepEqual(p[p.length - 1], [0, 3]);
  });

  it("L-образный путь с одним поворотом", () => {
    const g = [
      [1, null, null],
      [null, null, null],
      [null, null, 1],
    ];
    assert.ok(canConnect(g, 0, 0, 2, 2));
  });

  it("разные типы — null", () => {
    const g = [
      [1, null, 2],
    ];
    assert.equal(findPath(g, 0, 0, 0, 2), null);
  });

  it("путь с двумя поворотами при MAX_PATH_TURNS=1 — null", () => {
    const g = [
      [1, 2, 1],
      [null, null, null],
    ];
    assert.equal(MAX_PATH_TURNS, 1);
    assert.equal(findPath(g, 0, 0, 0, 2), null);
  });

  it("одна и та же клетка — null", () => {
    const g = [[1]];
    assert.equal(findPath(g, 0, 0, 0, 0), null);
  });
});

describe("countPairsInGrid", () => {
  it("считает пары по числу тайлов", () => {
    assert.equal(countPairsInGrid([[1, 1]]), 1);
    assert.equal(countPairsInGrid([[1, null], [2, null], [1, 2]]), 2);
  });
});

describe("timeLimitSecondsForLevel", () => {
  it("первый уровень с 4 парами — 30 с", () => {
    assert.equal(timeLimitSecondsForLevel(0, 4), 30);
  });

  it("рост по номеру уровня и числу пар", () => {
    assert.equal(timeLimitSecondsForLevel(1, 5), 30 + 5 + 3);
    assert.equal(timeLimitSecondsForLevel(14, 8), 30 + 14 * 5 + (8 - 4) * 3);
  });
});

describe("moveBudgetForLevel", () => {
  it("первый уровень получает бонус +2", () => {
    assert.equal(moveBudgetForLevel(4, 0), 12);
    assert.equal(moveBudgetForLevel(4, 1), 10);
  });

  it("рост с числом пар", () => {
    assert.equal(moveBudgetForLevel(6, 3), 14);
    assert.equal(moveBudgetForLevel(7, 5), 16);
  });
});

describe("normalizeProgress", () => {
  const last = lastLevelIndex();

  it("пустые данные — только первый уровень", () => {
    const r = normalizeProgress(null, last);
    assert.deepEqual(r, { maxUnlocked: 0, lastPlayed: 0 });
  });

  it("ограничение по числу уровней", () => {
    const r = normalizeProgress({ v: 1, maxUnlocked: 100, lastPlayed: 100 }, last);
    assert.equal(r.maxUnlocked, last);
    assert.equal(r.lastPlayed, last);
  });

  it("lastPlayed не выше maxUnlocked", () => {
    const r = normalizeProgress({ v: 1, maxUnlocked: 1, lastPlayed: 5 }, last);
    assert.equal(r.maxUnlocked, 1);
    assert.equal(r.lastPlayed, 1);
  });
});

describe("LEVELS — целостность раскладок", () => {
  it("есть хотя бы один уровень", () => {
    assert.ok(LEVELS.length > 0);
    assert.equal(lastLevelIndex(), LEVELS.length - 1);
  });

  for (let i = 0; i < LEVELS.length; i++) {
    const L = LEVELS[i];
    it(`уровень ${i + 1} «${L.name}»: у каждого типа ровно два тайла`, () => {
      const grid = L.grid;
      const byType = positionsByType(grid);
      for (const [, cells] of byType) {
        assert.equal(
          cells.length,
          2,
          `тип должен встречаться ровно дважды`
        );
      }
      assert.equal(
        Number.isInteger(countPairsInGrid(grid)),
        true,
        "число тайлов должно быть чётным"
      );
    });
  }
});
