const STORAGE_KEY = "budget_widget_v1";

function yen(n) {
  const v = Math.max(0, Math.floor(Number(n) || 0));
  return "¥" + v.toLocaleString("ja-JP");
}

function ymKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function resetForNewMonth(state) {
  const now = ymKey();
  if (state.month !== now) {
    state.month = now;
    state.spentTotal = 0;
    state.lastSpent = 0;
    saveState(state);
  }
  return state;
}

function askBudget(initial = "") {
  const v = prompt("今月の予算（円・数字のみ）を入力してください", initial);
  if (v === null) return null;
  return Math.floor(Number(String(v).replace(/[^\d]/g, "")) || 0);
}

// ---- UI elements ----
const elRemaining = document.getElementById("remaining");
const elMeta = document.getElementById("meta");
const elSpent = document.getElementById("spent");
const btnSubtract = document.getElementById("btnSubtract");
const btnSetBudget = document.getElementById("btnSetBudget");
const btnUndo = document.getElementById("btnUndo");
const toastEl = document.getElementById("toast");

function toast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  setTimeout(() => toastEl.classList.remove("show"), 1200);
}

// ---- state ----
let state = loadState() || { month: ymKey(), budget: 0, spentTotal: 0, lastSpent: 0 };
state = resetForNewMonth(state);

function remaining() {
  return Math.max(0, (state.budget || 0) - (state.spentTotal || 0));
}

function render() {
  if (elRemaining) elRemaining.textContent = yen(remaining());
  if (elMeta) elMeta.textContent = `${state.month} / 予算 ${yen(state.budget)} / 使用済み ${yen(state.spentTotal)}`;
  if (btnUndo) btnUndo.disabled = !(state.lastSpent > 0);
}

function ensureBudget() {
  if (state.budget > 0) return true;
  const n = askBudget("");
  if (n === null) return false;
  state.budget = n;
  state.spentTotal = 0;
  state.lastSpent = 0;
  saveState(state);
  return true;
}

// ---- events ----
if (btnSetBudget) {
  btnSetBudget.addEventListener("click", () => {
    const n = askBudget(state.budget ? String(state.budget) : "");
    if (n === null) return;
    state.budget = n;
    saveState(state);
    render();
    toast("予算を更新しました");
  });
}

if (btnSubtract) {
  btnSubtract.addEventListener("click", () => {
    if (!ensureBudget()) return;

    const raw = (elSpent?.value || "").trim();
    const n = Math.floor(Number(raw.replace(/[^\d]/g, "")) || 0);
    if (!n) {
      toast("金額を入力してください");
      return;
    }

    state.spentTotal += n;
    state.lastSpent = n;
    saveState(state);

    if (elSpent) elSpent.value = "";
    render();
  });
}

if (btnUndo) {
  btnUndo.addEventListener("click", () => {
    if (!(state.lastSpent > 0)) return;
    state.spentTotal = Math.max(0, state.spentTotal - state.lastSpent);
    const u = state.lastSpent;
    state.lastSpent = 0;
    saveState(state);
    render();
    toast(`${yen(u)} を戻しました`);
  });
}

if (elSpent) {
  elSpent.addEventListener("keydown", (e) => {
    if (e.key === "Enter") btnSubtract?.click();
  });
}

if (!state.budget && elMeta) {
  elMeta.textContent = `${state.month} / まず「今月の予算を変更」から設定`;
}

render();

// ---- PWA ----
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
