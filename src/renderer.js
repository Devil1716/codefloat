const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

const storageKey = "codefloat-state-v1";

const state = {
  mode: "stopwatch",
  running: false,
  startedAt: 0,
  elapsed: 0,
  countdownMs: 25 * 60 * 1000,
  selectedMinutes: 25,
  problem: "",
  solved: 0,
  attempts: 0,
  laps: [],
  compact: false,
  pinned: true
};

const els = {
  shell: $(".shell"),
  clockText: $("#clockText"),
  dateText: $("#dateText"),
  mainTime: $("#mainTime"),
  startPause: $("#startPauseButton"),
  lap: $("#lapButton"),
  reset: $("#resetButton"),
  lapCount: $("#lapCount"),
  lapsList: $("#lapsList"),
  problemInput: $("#problemInput"),
  problemName: $("#problemName"),
  solvedCount: $("#solvedCount"),
  attemptCount: $("#attemptCount"),
  scoreText: $("#scoreText"),
  targetLabel: $("#targetLabel"),
  paceText: $("#paceText"),
  compactButton: $("#compactButton"),
  pinButton: $("#pinButton")
};

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && typeof saved === "object") {
      Object.assign(state, saved, { running: false, startedAt: 0 });
    }
  } catch {
    localStorage.removeItem(storageKey);
  }
}

function saveState() {
  const snapshot = { ...state, running: false, startedAt: 0 };
  localStorage.setItem(storageKey, JSON.stringify(snapshot));
}

function currentElapsed() {
  if (!state.running) return state.elapsed;
  return state.elapsed + (Date.now() - state.startedAt);
}

function visibleMs() {
  const elapsed = currentElapsed();
  if (state.mode === "countdown" || state.mode === "sprint") {
    return Math.max(0, state.countdownMs - elapsed);
  }
  return elapsed;
}

function formatDuration(ms, showTenths = true) {
  const safeMs = Math.max(0, ms);
  const totalSeconds = Math.floor(safeMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const tenths = Math.floor((safeMs % 1000) / 100);

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  const base = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  return showTenths ? `${base}.${tenths}` : base;
}

function updateClock() {
  const now = new Date();
  els.clockText.textContent = new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit"
  }).format(now);
  els.dateText.textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric"
  }).format(now);
}

function setMode(mode) {
  if (state.mode === mode) return;
  state.elapsed = 0;
  state.running = false;
  state.startedAt = 0;
  state.mode = mode;
  state.laps = [];
  render();
  saveState();
}

function startPause() {
  if (state.running) {
    state.elapsed = currentElapsed();
    state.running = false;
  } else {
    state.startedAt = Date.now();
    state.running = true;
  }
  render();
  saveState();
}

function resetTimer() {
  state.elapsed = 0;
  state.startedAt = 0;
  state.running = false;
  state.laps = [];
  render();
  saveState();
}

function addLap() {
  const label = state.mode === "stopwatch" ? "Lap" : "Mark";
  state.laps.unshift({
    label: `${label} ${state.laps.length + 1}`,
    value: formatDuration(visibleMs())
  });
  state.laps = state.laps.slice(0, 10);
  render();
  saveState();
}

function setTarget(minutes) {
  state.selectedMinutes = minutes;
  state.countdownMs = minutes * 60 * 1000;
  state.elapsed = 0;
  state.startedAt = 0;
  state.running = false;
  render();
  saveState();
}

function setProblem() {
  state.problem = els.problemInput.value.trim();
  els.problemInput.value = "";
  render();
  saveState();
}

function updateStats(deltaSolved, deltaAttempts) {
  state.solved = Math.max(0, state.solved + deltaSolved);
  state.attempts = Math.max(state.solved, state.attempts + deltaAttempts);
  render();
  saveState();
}

function clearSession() {
  state.problem = "";
  state.solved = 0;
  state.attempts = 0;
  state.laps = [];
  render();
  saveState();
}

async function setCompact() {
  state.compact = !state.compact;
  await window.codefloat.setCompact(state.compact);
  render();
  saveState();
}

async function setPinned() {
  state.pinned = !state.pinned;
  state.pinned = await window.codefloat.setPinned(state.pinned);
  render();
  saveState();
}

function render() {
  const remaining = visibleMs();
  els.mainTime.textContent = formatDuration(remaining);
  els.startPause.textContent = state.running ? "Pause" : "Start";
  els.startPause.classList.toggle("running", state.running);
  els.lap.disabled = !state.running && state.elapsed === 0;

  $$("[data-mode-button]").forEach((button) => {
    button.classList.toggle("active", button.dataset.modeButton === state.mode);
  });

  $$("[data-minutes]").forEach((button) => {
    button.classList.toggle("selected", Number(button.dataset.minutes) === state.selectedMinutes);
  });

  els.targetLabel.textContent = `${state.selectedMinutes} min`;
  els.paceText.textContent = state.mode === "sprint" ? "Contest sprint" : `Target ${state.selectedMinutes}m`;
  els.problemName.textContent = state.problem || "No active problem";
  els.solvedCount.textContent = String(state.solved);
  els.attemptCount.textContent = String(state.attempts);
  els.scoreText.textContent = state.attempts > 0 ? `${Math.round((state.solved / state.attempts) * 100)}%` : "0%";
  els.lapCount.textContent = String(state.laps.length);
  els.shell.dataset.mode = state.mode;
  els.shell.classList.toggle("compact", state.compact);
  els.compactButton.classList.toggle("active", state.compact);
  els.pinButton.classList.toggle("active", state.pinned);

  els.lapsList.replaceChildren(
    ...state.laps.map((lap) => {
      const item = document.createElement("li");
      const name = document.createElement("span");
      const value = document.createElement("strong");
      name.textContent = lap.label;
      value.textContent = lap.value;
      item.append(name, value);
      return item;
    })
  );

  if (state.running && (state.mode === "countdown" || state.mode === "sprint") && remaining <= 0) {
    state.running = false;
    state.elapsed = state.countdownMs;
    document.body.animate(
      [
        { filter: "brightness(1)" },
        { filter: "brightness(1.8)" },
        { filter: "brightness(1)" }
      ],
      { duration: 700, iterations: 2 }
    );
  }
}

function bindEvents() {
  els.startPause.addEventListener("click", startPause);
  els.reset.addEventListener("click", resetTimer);
  els.lap.addEventListener("click", addLap);
  $("#saveProblemButton").addEventListener("click", setProblem);
  els.problemInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") setProblem();
  });
  $("#solvedButton").addEventListener("click", () => updateStats(1, 1));
  $("#attemptButton").addEventListener("click", () => updateStats(0, 1));
  $("#sessionResetButton").addEventListener("click", clearSession);
  $("#closeButton").addEventListener("click", () => window.codefloat.close());
  $("#minimizeButton").addEventListener("click", () => window.codefloat.minimize());
  els.compactButton.addEventListener("click", setCompact);
  els.pinButton.addEventListener("click", setPinned);

  $$("[data-mode-button]").forEach((button) => {
    button.addEventListener("click", () => setMode(button.dataset.modeButton));
  });

  $$("[data-minutes]").forEach((button) => {
    button.addEventListener("click", () => setTarget(Number(button.dataset.minutes)));
  });
}

loadState();
bindEvents();
updateClock();
render();

setInterval(() => {
  updateClock();
  render();
}, 100);
