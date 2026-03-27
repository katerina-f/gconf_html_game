import {
  LEVELS,
  findPath,
  countPairsInGrid,
  moveBudgetForLevel,
  timeLimitSecondsForLevel,
  normalizeProgress,
  STORAGE_KEY,
  lastLevelIndex,
} from "./game-logic.js";

const SYMBOLS = ["", "◆", "●", "▲", "■", "★", "✦", "◇", "○", "⬡", "⬢", "⊕", "⊗", "◎"];

const maxI = lastLevelIndex();

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return normalizeProgress(null, maxI);
    return normalizeProgress(JSON.parse(raw), maxI);
  } catch {
    return normalizeProgress(null, maxI);
  }
}

function saveProgress(progress) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        v: 1,
        maxUnlocked: progress.maxUnlocked,
        lastPlayed: progress.lastPlayed,
      })
    );
  } catch (_) {}
}

let progress = loadProgress();

let levelIndex = 0;
let grid = [];
let movesLeft = 0;
let timeLeftSec = 0;
let selected = null;
let ended = false;
let timerId = null;

const boardEl = document.getElementById("board");
const movesEl = document.getElementById("movesLeft");
const timeLeftEl = document.getElementById("timeLeft");
const timerWrap = document.getElementById("timerWrap");
const levelIdxEl = document.getElementById("levelIdx");
const levelTotalEl = document.getElementById("levelTotal");
const unlockCountEl = document.getElementById("unlockCount");
const btnPrev = document.getElementById("btnPrev");
const btnNext = document.getElementById("btnNext");
const btnRestart = document.getElementById("btnRestart");
const btnResetProgress = document.getElementById("btnResetProgress");
const overlay = document.getElementById("overlay");
const modalTitle = document.getElementById("modalTitle");
const modalText = document.getElementById("modalText");
const modalPrimary = document.getElementById("modalPrimary");

function cloneGrid(g) {
  return g.map((row) => row.slice());
}

function countTiles(g) {
  let n = 0;
  for (const row of g) for (const x of row) if (x != null) n++;
  return n;
}

function updateNav() {
  btnPrev.disabled = levelIndex <= 0;
  btnNext.disabled = levelIndex >= progress.maxUnlocked;
  unlockCountEl.textContent = String(progress.maxUnlocked + 1);
}

function stopTimer() {
  if (timerId != null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function updateTimerDisplay() {
  const t = Math.max(0, timeLeftSec);
  timeLeftEl.textContent = String(t);
  timerWrap.classList.toggle("timer-warn", t <= 10 && t > 0);
  timerWrap.classList.toggle("timer-critical", t <= 5 && t > 0);
}

function startTimer() {
  stopTimer();
  updateTimerDisplay();
  timerId = setInterval(() => {
    if (ended) return;
    timeLeftSec -= 1;
    updateTimerDisplay();
    if (timeLeftSec <= 0) {
      stopTimer();
      onTimeUp();
    }
  }, 1000);
}

function onTimeUp() {
  if (ended) return;
  if (countTiles(grid) === 0) return;
  ended = true;
  showModal(
    "Время вышло",
    "Попробуй быстрее или нажми «Заново».",
    "Заново",
    () => {
      hideModal();
      startLevel(levelIndex);
    }
  );
}

function startLevel(i) {
  if (i < 0 || i >= LEVELS.length) return;
  if (i > progress.maxUnlocked) return;
  stopTimer();
  levelIndex = i;
  progress.lastPlayed = i;
  saveProgress(progress);
  const L = LEVELS[i];
  grid = cloneGrid(L.grid);
  const pairs = countPairsInGrid(grid);
  movesLeft = moveBudgetForLevel(pairs, i);
  timeLeftSec = timeLimitSecondsForLevel(i, pairs);
  selected = null;
  ended = false;
  levelIdxEl.textContent = String(i + 1);
  levelTotalEl.textContent = String(LEVELS.length);
  updateNav();
  render();
  startTimer();
}

function tileColor(type) {
  const hues = [0, 210, 145, 280, 35, 330, 180, 265, 120, 300, 55, 240, 15, 195];
  const h = hues[(type - 1) % hues.length];
  return `hsl(${h} 55% 62%)`;
}

function render() {
  movesEl.textContent = String(movesLeft);
  updateTimerDisplay();
  const R = grid.length;
  const C = grid[0].length;
  boardEl.style.gridTemplateColumns = `repeat(${C}, var(--cell))`;
  boardEl.innerHTML = "";

  for (let r = 0; r < R; r++) {
    for (let c = 0; c < C; c++) {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "cell " + (grid[r][c] == null ? "empty" : "tile");
      cell.dataset.r = r;
      cell.dataset.c = c;

      if (grid[r][c] != null) {
        const t = grid[r][c];
        cell.textContent = SYMBOLS[t] || String(t);
        cell.style.color = tileColor(t);
        if (selected && selected.r === r && selected.c === c) {
          cell.classList.add("selected");
        }
      } else {
        cell.disabled = true;
        cell.setAttribute("aria-label", "Пусто");
      }

      if (grid[r][c] != null) {
        cell.setAttribute("aria-label", `Тайл ${grid[r][c]}`);
        cell.addEventListener("click", () => onCellClick(r, c));
      }
      boardEl.appendChild(cell);
    }
  }
}

function flashPath(pathCells) {
  if (!pathCells || pathCells.length < 2) return;
  const set = new Set(pathCells.map(([r, c]) => `${r},${c}`));
  const buttons = boardEl.querySelectorAll(".cell.tile, .cell.empty");
  buttons.forEach((btn) => {
    const r = +btn.dataset.r;
    const c = +btn.dataset.c;
    if (set.has(`${r},${c}`)) btn.classList.add("path");
  });
  setTimeout(() => {
    boardEl.querySelectorAll(".path").forEach((el) => el.classList.remove("path"));
  }, 420);
}

function shakeTiles(r1, c1, r2, c2) {
  boardEl.querySelectorAll(".cell.tile").forEach((btn) => {
    const r = +btn.dataset.r;
    const c = +btn.dataset.c;
    if ((r === r1 && c === c1) || (r === r2 && c === c2)) {
      btn.classList.add("shake");
      setTimeout(() => btn.classList.remove("shake"), 400);
    }
  });
}

function onCellClick(r, c) {
  if (ended || grid[r][c] == null) return;

  if (!selected) {
    selected = { r, c };
    render();
    return;
  }

  if (selected.r === r && selected.c === c) {
    selected = null;
    render();
    return;
  }

  const r1 = selected.r;
  const c1 = selected.c;
  selected = null;

  const t1 = grid[r1][c1];
  const t2 = grid[r][c];
  movesLeft -= 1;

  if (t1 !== t2) {
    shakeTiles(r1, c1, r, c);
    render();
    checkEnd();
    return;
  }

  const path = findPath(grid, r1, c1, r, c);
  if (!path) {
    shakeTiles(r1, c1, r, c);
    render();
    checkEnd();
    return;
  }

  flashPath(path);
  grid[r1][c1] = null;
  grid[r][c] = null;
  render();
  checkEnd();
}

function checkEnd() {
  const tiles = countTiles(grid);
  if (tiles === 0) {
    stopTimer();
    ended = true;
    const L = LEVELS[levelIndex];
    const bonus = movesLeft;
    progress.maxUnlocked = Math.min(
      Math.max(progress.maxUnlocked, levelIndex + 1),
      maxI
    );
    if (levelIndex < maxI) progress.lastPlayed = levelIndex + 1;
    else progress.lastPlayed = 0;
    saveProgress(progress);
    updateNav();
    showModal(
      "Победа!",
      `Уровень «${L.name}» пройден. Осталось ходов: ${bonus}, секунд: ${timeLeftSec}.`,
      levelIndex < LEVELS.length - 1 ? "Следующий уровень" : "С первого уровня",
      () => {
        hideModal();
        if (levelIndex < LEVELS.length - 1) startLevel(levelIndex + 1);
        else startLevel(0);
      }
    );
    return;
  }
  if (movesLeft <= 0) {
    stopTimer();
    ended = true;
    showModal(
      "Ходы кончились",
      "Попробуй другой порядок пар или нажми «Заново».",
      "Заново",
      () => {
        hideModal();
        startLevel(levelIndex);
      }
    );
  }
}

function showModal(title, text, primaryLabel, onPrimary) {
  modalTitle.textContent = title;
  modalText.textContent = text;
  modalPrimary.textContent = primaryLabel;
  overlay.classList.add("open");
  const handler = () => {
    modalPrimary.removeEventListener("click", handler);
    onPrimary();
  };
  modalPrimary.addEventListener("click", handler);
}

function hideModal() {
  overlay.classList.remove("open");
}

btnRestart.addEventListener("click", () => startLevel(levelIndex));

btnPrev.addEventListener("click", () => startLevel(levelIndex - 1));

btnNext.addEventListener("click", () => {
  if (levelIndex < progress.maxUnlocked) startLevel(levelIndex + 1);
});

btnResetProgress.addEventListener("click", () => {
  if (!confirm("Сбросить весь прогресс и начать с первого уровня?")) return;
  progress = { maxUnlocked: 0, lastPlayed: 0 };
  saveProgress(progress);
  startLevel(0);
});

overlay.addEventListener("click", (e) => {
  if (e.target === overlay && ended) hideModal();
});

startLevel(Math.min(progress.lastPlayed, progress.maxUnlocked));
