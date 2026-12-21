/* ═══════════════════════════════════════════════
   game.js  –  Main game controller
═══════════════════════════════════════════════ */

/* ════ State ════ */
const State = {
  board:       Array(9).fill(null),  // null | 1 | 2
  current:     1,                    // whose turn: 1 or 2
  gameActive:  false,
  round:       1,
  players: {
    1: { name: '', photo: '', wins: 0, draws: 0 },
    2: { name: '', photo: '', wins: 0, draws: 0 },
  },
  soundEnabled: true,
  /* Registration temp */
  reg: {
    1: { name: '', photo: '' },
    2: { name: '', photo: '' },
  },
};

const WIN_LINES = [
  [0,1,2],[3,4,5],[6,7,8],  // rows
  [0,3,6],[1,4,7],[2,5,8],  // cols
  [0,4,8],[2,4,6]           // diags
];

/* ════ DOM helpers ════ */
const $ = id => document.getElementById(id);

/* ════ Boot ════ */
document.addEventListener('DOMContentLoaded', () => {
  BgParticles.init();
  Confetti.init();
  buildCells();
  loadFromStorage();
  initRegistration();
  applySound();
});

/* ════ Storage load ════ */
function loadFromStorage() {
  const saved = Storage.load();
  State.soundEnabled = saved.soundEnabled !== false;
  State.round        = saved.round || 1;

  // Restore players if they exist
  if (saved.p1 && saved.p1.name && saved.p1.photo) {
    State.players[1] = { name: saved.p1.name, photo: saved.p1.photo, wins: saved.p1.wins || 0, draws: saved.p1.draws || 0 };
    State.reg[1]     = { name: saved.p1.name, photo: saved.p1.photo };
  }
  if (saved.p2 && saved.p2.name && saved.p2.photo) {
    State.players[2] = { name: saved.p2.name, photo: saved.p2.photo, wins: saved.p2.wins || 0, draws: saved.p2.draws || 0 };
    State.reg[2]     = { name: saved.p2.name, photo: saved.p2.photo };
  }
}

function saveToStorage() {
  Storage.save({
    p1: { name: State.players[1].name, photo: State.players[1].photo, wins: State.players[1].wins, draws: State.players[1].draws },
    p2: { name: State.players[2].name, photo: State.players[2].photo, wins: State.players[2].wins, draws: State.players[2].draws },
    soundEnabled: State.soundEnabled,
    round: State.round,
  });
}

/* ════ REGISTRATION ════ */
function initRegistration() {
  // Pre-fill from storage if available
  for (let p = 1; p <= 2; p++) {
    const reg = State.reg[p];
    if (reg.name) {
      const inp = $(`nameInput${p}`);
      if (inp) inp.value = reg.name;
      onNameChange(p);
    }
    if (reg.photo) {
      showRegPhoto(p, reg.photo);
    }
  }
  checkStartButton();

  // If both players already registered, go straight to game
  if (bothPlayersReady() && State.round > 1) {
    applyRegistration();
    showGameScreen();
  } else {
    showScreen('regScreen');
  }
}

function triggerUpload(player) {
  Sound.playClick();
  $(`photoInput${player}`).click();
}

function handlePhoto(player, input) {
  if (!input.files || !input.files[0]) return;
  const file = input.files[0];
  if (!file.type.startsWith('image/')) return;

  const reader = new FileReader();
  reader.onload = e => {
    const dataURL = e.target.result;
    State.reg[player].photo = dataURL;
    showRegPhoto(player, dataURL);
    Sound.playUpload();
    updateRegStatus(player);
    checkStartButton();
  };
  reader.readAsDataURL(file);
}

function showRegPhoto(player, src) {
  const img   = $(`previewImg${player}`);
  const ph    = $(`preview${player}`).querySelector('.upload-placeholder');
  const zone  = $(`uploadZone${player}`);
  img.src = src;
  img.classList.remove('hidden');
  if (ph) ph.style.display = 'none';
  zone.style.border = 'none';
}

function onNameChange(player) {
  const val = $(`nameInput${player}`).value.trim();
  State.reg[player].name = val;
  updateRegStatus(player);
  checkStartButton();
}

function updateRegStatus(player) {
  const r    = State.reg[player];
  const card = $(`regCard${player}`);
  const statusEl = $(`status${player}`);
  const textEl   = statusEl.querySelector('.status-text');
  const hasPhoto = !!r.photo;
  const hasName  = r.name.length >= 1;

  if (hasPhoto && hasName) {
    card.classList.add('ready');
    textEl.textContent = `Ready! (${r.name})`;
  } else if (hasPhoto && !hasName) {
    card.classList.remove('ready');
    textEl.textContent = 'Enter your name';
  } else if (!hasPhoto && hasName) {
    card.classList.remove('ready');
    textEl.textContent = 'Upload a photo';
  } else {
    card.classList.remove('ready');
    textEl.textContent = 'Photo & name required';
  }
}

function bothPlayersReady() {
  return State.reg[1].name && State.reg[1].photo &&
         State.reg[2].name && State.reg[2].photo;
}

function checkStartButton() {
  const btn = $('btnStart');
  const note = $('regNote');
  const ready = bothPlayersReady();
  btn.disabled = !ready;
  if (ready) {
    note.textContent = `${State.reg[1].name} vs ${State.reg[2].name} – Let's go!`;
  } else {
    note.textContent = 'Both players must register to begin';
  }
}

function applyRegistration() {
  for (let p = 1; p <= 2; p++) {
    State.players[p].name  = State.reg[p].name;
    State.players[p].photo = State.reg[p].photo;
  }
}

function startGame() {
  if (!bothPlayersReady()) return;
  Sound.playClick();
  applyRegistration();
  State.round = 1;
  State.players[1].wins  = 0;
  State.players[1].draws = 0;
  State.players[2].wins  = 0;
  State.players[2].draws = 0;
  saveToStorage();
  showGameScreen();
}

function showRegScreen() {
  Sound.playClick();
  State.gameActive = false;
  Confetti.stop();

  // Pre-fill reg fields with current player data
  for (let p = 1; p <= 2; p++) {
    const inp = $(`nameInput${p}`);
    if (inp) {
      inp.value = State.players[p].name || State.reg[p].name || '';
      State.reg[p].name  = inp.value.trim();
      State.reg[p].photo = State.players[p].photo || State.reg[p].photo || '';
      if (State.reg[p].photo) showRegPhoto(p, State.reg[p].photo);
      updateRegStatus(p);
    }
  }
  checkStartButton();
  showScreen('regScreen');
}

/* ════ GAME SCREEN ════ */
function showGameScreen() {
  populateGamePanels();
  initRound();
  showScreen('gameScreen');
}

function populateGamePanels() {
  for (let p = 1; p <= 2; p++) {
    const pl = State.players[p];
    $(`gamePhoto${p}`).src = pl.photo;
    $(`gameName${p}`).textContent = pl.name;
    updateScoreDisplay(p);
  }
  updateSoundButton();
}

function initRound() {
  State.board      = Array(9).fill(null);
  State.current    = 1;
  State.gameActive = true;

  Confetti.stop();
  hideOverlays();
  renderBoard();
  updateTurnUI();
  $('boardTitle').textContent = `ROUND ${State.round}`;
  $('turnStatusText').textContent = `${State.players[1].name}'s turn`;
}

/* ════ BOARD ════ */
function buildCells() {
  const grid = $('cellsGrid');
  if (!grid) return;
  grid.innerHTML = '';
  for (let i = 0; i < 9; i++) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.dataset.index = i;
    cell.addEventListener('click', () => onCellClick(i));
    grid.appendChild(cell);
  }
}

function getCell(i) {
  return $('cellsGrid').children[i];
}

function renderBoard() {
  for (let i = 0; i < 9; i++) {
    const cell = getCell(i);
    if (!cell) continue;
    cell.innerHTML = '';
    cell.classList.remove('taken', 'win-cell');
    const val = State.board[i];
    if (val !== null) {
      cell.classList.add('taken');
      const wrap = document.createElement('div');
      wrap.className = `cell-photo-wrap p${val}-cell`;
      const img = document.createElement('img');
      img.className = 'cell-photo';
      img.src = State.players[val].photo;
      img.alt = State.players[val].name;
      wrap.appendChild(img);
      cell.appendChild(wrap);
    }
  }
}

function onCellClick(index) {
  if (!State.gameActive)        return;
  if (State.board[index] !== null) return;

  State.board[index] = State.current;
  placePhotoOnCell(index, State.current);
  Sound.playPlace(State.current === 1);

  const result = checkEndState();
  if (result) {
    endGame(result);
  } else {
    State.current = State.current === 1 ? 2 : 1;
    updateTurnUI();
  }
}

function placePhotoOnCell(index, player) {
  const cell = getCell(index);
  cell.classList.add('taken');
  cell.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.className = `cell-photo-wrap p${player}-cell`;
  const img = document.createElement('img');
  img.className = 'cell-photo';
  img.src = State.players[player].photo;
  img.alt = State.players[player].name;
  wrap.appendChild(img);
  cell.appendChild(wrap);
}

/* ════ WIN / DRAW DETECTION ════ */
function checkEndState() {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (State.board[a] !== null &&
        State.board[a] === State.board[b] &&
        State.board[a] === State.board[c]) {
      return { type: 'win', winner: State.board[a], line };
    }
  }
  if (State.board.every(v => v !== null)) {
    return { type: 'draw' };
  }
  return null;
}

/* ════ END GAME ════ */
function endGame(result) {
  State.gameActive = false;

  if (result.type === 'win') {
    // Highlight winning cells
    result.line.forEach(i => getCell(i).classList.add('win-cell'));

    // Update scores – only winner's win count increments
    State.players[result.winner].wins++;
    updateScoreDisplay(1);
    updateScoreDisplay(2);
    bumpScore(result.winner);
    saveToStorage();

    setTimeout(() => {
      Sound.playShatter();
      runShatterThenWin(result.winner);
    }, 600);

  } else {
    // Draw
    State.players[1].draws++;
    State.players[2].draws++;
    updateScoreDisplay(1);
    updateScoreDisplay(2);
    saveToStorage();

    setTimeout(() => {
      Sound.playDraw();
      showDrawOverlay();
    }, 500);
  }
}

function runShatterThenWin(winner) {
  const boardEl    = $('glassBoard');
  const canvasEl   = $('shatterCanvas');
  Shatter.run(boardEl, canvasEl, () => {
    setTimeout(() => showWinnerOverlay(winner), 200);
  });
}

/* ════ SCORE DISPLAY ════ */
function updateScoreDisplay(p) {
  const pl = State.players[p];
  $(`gameScore${p}`).textContent = pl.wins;
  $(`draws${p}`).textContent     = pl.draws;
}

function bumpScore(p) {
  const el = $(`gameScore${p}`);
  el.classList.remove('bump');
  void el.offsetWidth;
  el.classList.add('bump');
  el.addEventListener('animationend', () => el.classList.remove('bump'), { once: true });
}

/* ════ TURN UI ════ */
function updateTurnUI() {
  const p = State.current;
  const other = p === 1 ? 2 : 1;
  const panel = p => $(`panelP${p}`);

  panel(p).classList.add('my-turn');
  panel(other).classList.remove('my-turn');

  const name = State.players[p].name;
  $('turnStatusText').textContent = `${name}'s turn`;
}

/* ════ WINNER OVERLAY ════ */
function showWinnerOverlay(winner) {
  const pl = State.players[winner];
  $('winnerPhoto').src     = pl.photo;
  $('winnerName').textContent = pl.name.toUpperCase();

  const loser  = winner === 1 ? 2 : 1;
  const lpl    = State.players[loser];
  $('winnerScoreLine').textContent =
    `${pl.name}: ${pl.wins} wins  •  ${lpl.name}: ${lpl.wins} wins  •  Round ${State.round}`;

  // Adjust ring colour for winner
  const ring = $('winnerOverlay').querySelector('.winner-ring');
  if (ring) ring.style.borderColor = winner === 1 ? 'var(--p1)' : 'var(--p2)';

  // Sparkles
  buildSparkles($('winnerSparkles'));

  $('winnerOverlay').classList.remove('hidden');
  Sound.playWin();
  Confetti.launch('big');
  State.round++;
}

function buildSparkles(container) {
  container.innerHTML = '';
  const count = 8;
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('div');
    dot.className = 'sparkle-dot';
    const angle = (i / count) * 360;
    const r = 70;
    const x = 50 + Math.cos((angle * Math.PI) / 180) * r;
    const y = 50 + Math.sin((angle * Math.PI) / 180) * r;
    dot.style.cssText = `
      left: ${x}px; top: ${y}px;
      width: ${Math.random()*5+4}px;
      height: ${Math.random()*5+4}px;
      animation-delay: ${(i * 0.18).toFixed(2)}s;
      background: hsl(${Math.random()*60+260},100%,80%);
    `;
    container.appendChild(dot);
  }
}

/* ════ DRAW OVERLAY ════ */
function showDrawOverlay() {
  $('drawPhoto1').src   = State.players[1].photo;
  $('drawPhoto2').src   = State.players[2].photo;
  $('drawName1').textContent = State.players[1].name;
  $('drawName2').textContent = State.players[2].name;
  $('drawOverlay').classList.remove('hidden');
  Confetti.launch('small');
  State.round++;
}

/* ════ OVERLAY ACTIONS ════ */
function nextRound() {
  Sound.playClick();
  Confetti.stop();
  hideOverlays();
  initRound();
  saveToStorage();
}

function newGame() {
  Sound.playClick();
  Confetti.stop();
  hideOverlays();
  State.round = 1;
  State.players[1].wins  = 0;
  State.players[1].draws = 0;
  State.players[2].wins  = 0;
  State.players[2].draws = 0;
  updateScoreDisplay(1);
  updateScoreDisplay(2);
  saveToStorage();
  initRound();
}

function restartRound() {
  Sound.playClick();
  Confetti.stop();
  hideOverlays();
  // Don't change round count — just replay the current round
  initRound();
}

function resetScore() {
  Sound.playClick();
  State.players[1].wins  = 0;
  State.players[1].draws = 0;
  State.players[2].wins  = 0;
  State.players[2].draws = 0;
  State.round = 1;
  updateScoreDisplay(1);
  updateScoreDisplay(2);
  saveToStorage();
  newGame();
}

function hideOverlays() {
  $('winnerOverlay').classList.add('hidden');
  $('drawOverlay').classList.add('hidden');
}

/* ════ SOUND ════ */
function toggleSound() {
  State.soundEnabled = Sound.toggle();
  applySound();
  saveToStorage();
}

function applySound() {
  Sound.setEnabled(State.soundEnabled);
  updateSoundButton();
}

function updateSoundButton() {
  const btn = $('btnSound');
  if (!btn) return;
  btn.textContent = State.soundEnabled ? '🔊' : '🔇';
  btn.classList.toggle('muted', !State.soundEnabled);
}

/* ════ SCREEN TRANSITIONS ════ */
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = $(id);
  if (el) {
    // Force reflow for animation
    void el.offsetWidth;
    el.classList.add('active');
  }
}
