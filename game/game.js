// Lantern Twins game logic: two panels, click either one, rings mark every
// difference found on both pictures at once, and the counter in the HUD
// always says how many are still hiding. Hints pulse one unfound spot,
// wrong clicks cost time, and each scene keeps its own best score.
"use strict";

const state = {
  levelIndex: 0,
  found: new Set(),
  mistakes: 0,
  hintsLeft: 3,
  score: 0,
  seconds: 0,
  running: false,
  finished: false,
  hintId: null,
  hintUntil: 0,
  wrongMark: null, // { panel, x, y, until }
  popId: null,     // difference just found, ring pops briefly
  popUntil: 0,
  muted: false,
  frozen: false,   // screenshot mode: timer holds still
};

const els = {};
for (const id of ["panel-left", "panel-right", "remaining-count", "remaining-label",
  "found-count", "timer", "score", "mistakes", "dots", "hints-left", "hint-btn",
  "restart-btn", "message", "win-overlay", "win-title", "win-detail", "next-btn", "board"]) {
  els[id] = document.getElementById(id);
}
const panels = [els["panel-left"], els["panel-right"]];
const level = () => LEVELS[state.levelIndex];
const remaining = () => level().differences.length - state.found.size;

/* ---------- sound: tiny WebAudio chimes, no audio files ---------- */
let audioCtx = null;
function tone(freq, at, dur, type, gain) {
  if (state.muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type || "sine"; osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain || 0.12, audioCtx.currentTime + at);
    amp.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + at + dur);
    osc.connect(amp).connect(audioCtx.destination);
    osc.start(audioCtx.currentTime + at); osc.stop(audioCtx.currentTime + at + dur);
  } catch (err) { /* sound is decoration; never break the game for it */ }
}
const soundFound = () => { tone(880, 0, 0.16); tone(1318, 0.09, 0.22); };
const soundWrong = () => tone(196, 0, 0.2, "triangle", 0.1);
const soundWin = () => [659, 880, 1046, 1318].forEach((f, i) => tone(f, i * 0.13, 0.3));

/* ---------- drawing ---------- */
function drawPanel(canvas, alt, now) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, PANEL_W, PANEL_H);
  level().paint(ctx, alt);

  // Rings on both pictures for every difference already found.
  for (const diff of level().differences) {
    if (!state.found.has(diff.id)) continue;
    const popping = state.popId === diff.id && now < state.popUntil;
    const r = diff.r * (popping ? 1 + 0.35 * Math.sin((state.popUntil - now) / 90) : 1);
    ctx.beginPath(); ctx.arc(diff.x, diff.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = "#ff4757"; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(diff.x, diff.y, r + 4, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 1.8; ctx.stroke();
    // Check badge at the ring's top-right.
    const bx = diff.x + r * 0.72, by = diff.y - r * 0.72;
    ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2);
    ctx.fillStyle = "#2ed573"; ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 4.5, by + 0.5); ctx.lineTo(bx - 1.2, by + 4); ctx.lineTo(bx + 5, by - 4);
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.6; ctx.lineCap = "round"; ctx.stroke();
  }

  // Hint pulse around one still-hidden difference.
  if (state.hintId && now < state.hintUntil) {
    const diff = level().differences.find((d) => d.id === state.hintId);
    if (diff) {
      const pulse = 1 + 0.22 * Math.sin(now / 130);
      ctx.beginPath(); ctx.arc(diff.x, diff.y, diff.r * 1.45 * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,209,102,0.95)"; ctx.lineWidth = 4;
      ctx.setLineDash([10, 7]); ctx.stroke(); ctx.setLineDash([]);
    }
  }

  // Red X where a wrong click landed.
  if (state.wrongMark && now < state.wrongMark.until &&
      state.wrongMark.panel === (alt ? 1 : 0)) {
    const { x, y } = state.wrongMark;
    ctx.strokeStyle = "#ff4757"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 12); ctx.lineTo(x + 12, y + 12);
    ctx.moveTo(x + 12, y - 12); ctx.lineTo(x - 12, y + 12);
    ctx.stroke();
  }
}
function draw(now) {
  drawPanel(panels[0], false, now || performance.now());
  drawPanel(panels[1], true, now || performance.now());
}
function animate(now) {
  draw(now);
  if ((state.hintId && now < state.hintUntil) ||
      (state.wrongMark && now < state.wrongMark.until) ||
      (state.popId && now < state.popUntil)) {
    requestAnimationFrame(animate);
  }
}
const kickAnimation = () => requestAnimationFrame(animate);

/* ---------- HUD ---------- */
function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60), s = totalSeconds % 60;
  return m + ":" + String(s).padStart(2, "0");
}
function refreshHud() {
  const left = remaining();
  els["remaining-count"].textContent = left;
  els["remaining-label"].textContent = left === 1 ? "still to find" : "still to find";
  els["found-count"].textContent = state.found.size + " / " + level().differences.length;
  els["timer"].textContent = formatTime(state.seconds);
  els["score"].textContent = state.score;
  els["mistakes"].textContent = state.mistakes;
  els["hints-left"].textContent = state.hintsLeft;
  els["dots"].innerHTML = level().differences
    .map((d) => `<span class="dot${state.found.has(d.id) ? " found" : ""}"></span>`).join("");
  document.querySelectorAll(".level-tab").forEach((tab, i) =>
    tab.classList.toggle("active", i === state.levelIndex));
}
function say(text) { els["message"].textContent = text; }

/* ---------- flow ---------- */
function startLevel(index, keepScore) {
  state.levelIndex = index;
  state.found = new Set();
  state.mistakes = 0;
  state.hintsLeft = 3;
  if (!keepScore) state.score = 0;
  state.seconds = 0;
  state.finished = false;
  state.running = true;
  state.hintId = null; state.wrongMark = null; state.popId = null;
  els["win-overlay"].hidden = true;
  say(level().name + ": " + level().differences.length +
      " differences hide between the two pictures. Click one on either side.");
  refreshHud(); draw();
}
function finishLevel() {
  state.finished = true; state.running = false;
  const bonus = Math.max(0, 300 - state.seconds * 2) + state.hintsLeft * 40;
  state.score += bonus;
  const key = "lantern-twins-best-" + state.levelIndex;
  let best = 0;
  try {
    best = Number(localStorage.getItem(key) || 0);
    if (state.score > best) { best = state.score; localStorage.setItem(key, String(best)); }
  } catch (err) { /* private mode: best score simply is not kept */ }
  els["win-title"].textContent = level().name + " complete!";
  els["win-detail"].textContent =
    "All " + level().differences.length + " found in " + formatTime(state.seconds) +
    " · " + state.mistakes + " mistakes · score " + state.score +
    (best ? " · best " + best : "");
  els["next-btn"].textContent = state.levelIndex < LEVELS.length - 1
    ? "Next scene (N)" : "Play again from scene 1 (N)";
  els["win-overlay"].hidden = false;
  say("Every difference found. The twins match again — for now.");
  soundWin(); refreshHud(); draw();
}
function onPanelClick(panelIndex, event) {
  if (state.finished) return;
  const rect = panels[panelIndex].getBoundingClientRect();
  const x = (event.clientX - rect.left) * (PANEL_W / rect.width);
  const y = (event.clientY - rect.top) * (PANEL_H / rect.height);
  const hit = level().differences.find((d) =>
    !state.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r + 6);
  if (hit) {
    state.found.add(hit.id);
    state.popId = hit.id; state.popUntil = performance.now() + 480;
    state.score += 100;
    if (state.hintId === hit.id) state.hintId = null;
    soundFound();
    if (remaining() === 0) { refreshHud(); draw(); finishLevel(); return; }
    say("Found it — " + hit.label + ". " + remaining() +
        (remaining() === 1 ? " difference" : " differences") + " still hiding.");
  } else {
    state.mistakes += 1;
    state.seconds += 5;
    state.score = Math.max(0, state.score - 15);
    state.wrongMark = { panel: panelIndex, x, y, until: performance.now() + 650 };
    els["board"].classList.remove("shake");
    void els["board"].offsetWidth;
    els["board"].classList.add("shake");
    soundWrong();
    say("Nothing changed there. +5 seconds — keep hunting, " + remaining() + " to go.");
  }
  refreshHud(); kickAnimation();
}
function useHint() {
  if (state.finished) return;
  const hidden = level().differences.filter((d) => !state.found.has(d.id));
  if (!hidden.length) return;
  if (state.hintsLeft <= 0) { say("No hints left in this scene — trust your eyes."); return; }
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - 30);
  const pick = hidden[Math.floor(Math.random() * hidden.length)];
  state.hintId = pick.id;
  state.hintUntil = performance.now() + 2600;
  say("Hint: watch the pulsing ring. " + remaining() + " still to find.");
  refreshHud(); kickAnimation();
}

/* ---------- wiring ---------- */
panels.forEach((canvas, i) => canvas.addEventListener("click", (e) => onPanelClick(i, e)));
els["hint-btn"].addEventListener("click", useHint);
els["restart-btn"].addEventListener("click", () => startLevel(state.levelIndex, false));
els["next-btn"].addEventListener("click", () =>
  startLevel((state.levelIndex + 1) % LEVELS.length, state.levelIndex < LEVELS.length - 1));
document.querySelectorAll(".level-tab").forEach((tab) =>
  tab.addEventListener("click", () => startLevel(Number(tab.dataset.level), false)));
document.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  if (key === "h") useHint();
  else if (key === "r") startLevel(state.levelIndex, false);
  else if (key === "m") { state.muted = !state.muted; say(state.muted ? "Sound off." : "Sound on."); }
  else if (key === "n" && state.finished) els["next-btn"].click();
  else if (["1", "2", "3"].includes(key)) startLevel(Number(key) - 1, false);
});
setInterval(() => {
  if (state.running && !state.finished && !state.frozen) {
    state.seconds += 1;
    els["timer"].textContent = formatTime(state.seconds);
  }
}, 1000);

/* Screenshot / demo entry: ?level=2&found=3&hint=1&time=74 opens mid-hunt
   with some rings already placed and several differences still hiding. */
function applyDemoParams() {
  const params = new URLSearchParams(location.search);
  if (!params.has("level") && !params.has("found")) return false;
  const index = Math.min(LEVELS.length - 1, Math.max(0, Number(params.get("level") || 1) - 1));
  startLevel(index, false);
  const preFound = Math.min(level().differences.length - 1, Number(params.get("found") || 0));
  for (let i = 0; i < preFound; i++) state.found.add(level().differences[i].id);
  state.score = preFound * 100;
  state.seconds = Number(params.get("time") || 64);
  state.mistakes = Number(params.get("mistakes") || 1);
  state.frozen = true;
  if (params.get("hint") === "1") {
    const hidden = level().differences.filter((d) => !state.found.has(d.id));
    if (hidden.length) {
      state.hintId = hidden[0].id;
      state.hintUntil = performance.now() + 60000;
      state.hintsLeft = 2;
    }
  }
  say("Found " + state.found.size + " of " + level().differences.length +
      " — " + remaining() + " differences still hiding between the twins.");
  refreshHud(); kickAnimation();
  return true;
}
if (!applyDemoParams()) startLevel(0, false);
