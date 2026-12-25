(() => {
  'use strict';

  const WIN_PATTERNS = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];

  const STORAGE_KEY_SCORES = 'tic_tac_toe_scores_v1';
  const STORAGE_KEY_SOUND = 'tic_tac_toe_sound_v1';
  const HUMAN_PLAYER = 'X';
  const AI_PLAYER = 'O';

  function evaluateBoard(board) {
    for (let i = 0; i < WIN_PATTERNS.length; i++) {
      const [a, b, c] = WIN_PATTERNS[i];
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return {
          status: 'win',
          winner: board[a],
          line: [a, b, c],
        };
      }
    }

    if (board.every((cell) => cell !== null)) {
      return { status: 'draw', winner: null, line: null };
    }

    return { status: 'playing', winner: null, line: null };
  }

  function getAvailableMoves(board) {
    const moves = [];
    for (let i = 0; i < board.length; i++) {
      if (board[i] === null) moves.push(i);
    }
    return moves;
  }

  function minimax(board, isMaximizing, depth, alpha, beta, aiPlayer) {
    const opponent = aiPlayer === 'X' ? 'O' : 'X';
    const result = evaluateBoard(board);

    if (result.status === 'win') {
      return result.winner === aiPlayer ? 10 - depth : depth - 10;
    }
    if (result.status === 'draw') {
      return 0;
    }

    const moves = getAvailableMoves(board);

    if (isMaximizing) {
      let bestScore = -Infinity;
      for (const move of moves) {
        board[move] = aiPlayer;
        const score = minimax(board, false, depth + 1, alpha, beta, aiPlayer);
        board[move] = null;
        if (score > bestScore) bestScore = score;
        if (score > alpha) alpha = score;
        if (beta <= alpha) break;
      }
      return bestScore;
    }

    let bestScore = Infinity;
    for (const move of moves) {
      board[move] = opponent;
      const score = minimax(board, true, depth + 1, alpha, beta, aiPlayer);
      board[move] = null;
      if (score < bestScore) bestScore = score;
      if (score < beta) beta = score;
      if (beta <= alpha) break;
    }
    return bestScore;
  }

  function findWinningMove(board, player) {
    for (const move of getAvailableMoves(board)) {
      board[move] = player;
      const result = evaluateBoard(board);
      board[move] = null;
      if (result.status === 'win' && result.winner === player) {
        return move;
      }
    }
    return -1;
  }

  function chooseAiMove(board, difficulty = 'unbeatable', aiPlayer = AI_PLAYER) {
    const moves = getAvailableMoves(board);
    if (moves.length === 0) return -1;

    const opponent = aiPlayer === 'X' ? 'O' : 'X';

    if (difficulty === 'easy') {
      return moves[Math.floor(Math.random() * moves.length)];
    }

    if (difficulty === 'medium') {
      const immediateWin = findWinningMove(board, aiPlayer);
      if (immediateWin !== -1) return immediateWin;

      const immediateBlock = findWinningMove(board, opponent);
      if (immediateBlock !== -1 && Math.random() < 0.78) return immediateBlock;

      if (Math.random() < 0.45) {
        return moves[Math.floor(Math.random() * moves.length)];
      }
    }

    if (moves.length === 9) {
      const openings = [0, 2, 4, 6, 8];
      return openings[Math.floor(Math.random() * openings.length)];
    }

    const workBoard = board.slice();
    let bestScore = -Infinity;
    let bestMoves = [];

    for (const move of moves) {
      workBoard[move] = aiPlayer;
      const score = minimax(workBoard, false, 0, -Infinity, Infinity, aiPlayer);
      workBoard[move] = null;

      if (score > bestScore) {
        bestScore = score;
        bestMoves = [move];
      } else if (score === bestScore) {
        bestMoves.push(move);
      }
    }

    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
  }

  // Export pure game logic for Node unit checks if required.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      WIN_PATTERNS,
      evaluateBoard,
      getAvailableMoves,
      chooseAiMove,
    };
  }

  if (typeof document === 'undefined') {
    return;
  }

  const els = {
    board: document.getElementById('board'),
    cells: Array.from(document.querySelectorAll('.cell')),
    status: document.getElementById('status'),
    scoreX: document.getElementById('score-x'),
    scoreO: document.getElementById('score-o'),
    scoreDraws: document.getElementById('score-draws'),
    scoreCardX: document.getElementById('score-card-x'),
    scoreCardO: document.getElementById('score-card-o'),
    labelX: document.getElementById('label-x'),
    labelO: document.getElementById('label-o'),
    modePvp: document.getElementById('mode-pvp'),
    modeAi: document.getElementById('mode-ai'),
    difficultyGroup: document.getElementById('difficulty-group'),
    diffBtns: Array.from(document.querySelectorAll('.diff-btn')),
    newRoundBtn: document.getElementById('new-round-btn'),
    resetScoreBtn: document.getElementById('reset-score-btn'),
    soundToggle: document.getElementById('sound-toggle'),
    winLineSvg: document.getElementById('win-line-svg'),
    winLine: document.getElementById('win-line'),
    boardShell: document.querySelector('.board-shell'),
  };

  function loadJson(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota or privacy-mode errors.
    }
  }

  const state = {
    board: Array(9).fill(null),
    currentPlayer: 'X',
    roundStarter: 'X',
    mode: 'pvp',
    difficulty: 'medium',
    gameOver: false,
    winningLine: null,
    winner: null,
    isAiThinking: false,
    aiTimer: null,
    scores: Object.assign({ X: 0, O: 0, draws: 0 }, loadJson(STORAGE_KEY_SCORES, {})),
    soundEnabled: loadJson(STORAGE_KEY_SOUND, true) !== false,
  };

  // Minimal synthesized audio feedback via Web Audio API.
  let audioCtx = null;

  function ensureAudioContext() {
    if (!state.soundEnabled) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtx) {
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, startOffset = 0, gainPeak = 0.06, type = 'sine') {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime + startOffset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio errors on restricted devices.
    }
  }

  function playSound(kind) {
    if (!state.soundEnabled) return;
    if (kind === 'X') {
      playTone(392, 0.09, 0, 0.055, 'triangle');
    } else if (kind === 'O') {
      playTone(311, 0.1, 0, 0.055, 'sine');
    } else if (kind === 'win') {
      playTone(523.25, 0.16, 0, 0.06, 'triangle');
      playTone(659.25, 0.18, 0.08, 0.055, 'triangle');
      playTone(783.99, 0.28, 0.16, 0.05, 'triangle');
    } else if (kind === 'draw') {
      playTone(293.66, 0.16, 0, 0.045, 'sine');
      playTone(261.63, 0.24, 0.11, 0.04, 'sine');
    }
  }

  function createMarkSvg(player) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('cell-mark', player === 'X' ? 'mark-x' : 'mark-o');

    if (player === 'X') {
      const l1 = document.createElementNS(ns, 'line');
      l1.setAttribute('x1', '20');
      l1.setAttribute('y1', '20');
      l1.setAttribute('x2', '80');
      l1.setAttribute('y2', '80');
      l1.classList.add('mark-stroke', 'mark-stroke-1');

      const l2 = document.createElementNS(ns, 'line');
      l2.setAttribute('x1', '80');
      l2.setAttribute('y1', '20');
      l2.setAttribute('x2', '20');
      l2.setAttribute('y2', '80');
      l2.classList.add('mark-stroke', 'mark-stroke-2');

      svg.append(l1, l2);
    } else {
      const circle = document.createElementNS(ns, 'circle');
      circle.setAttribute('cx', '50');
      circle.setAttribute('cy', '50');
      circle.setAttribute('r', '30');
      circle.classList.add('mark-stroke');
      svg.append(circle);
    }

    return svg;
  }

  function cellAriaLabel(index, value) {
    const row = Math.floor(index / 3) + 1;
    const col = (index % 3) + 1;
    const stateText = value === null ? 'vide' : `occupée par ${value}`;
    return `Ligne ${row}, colonne ${col}, ${stateText}`;
  }

  function renderScores() {
    els.scoreX.textContent = String(state.scores.X);
    els.scoreO.textContent = String(state.scores.O);
    els.scoreDraws.textContent = String(state.scores.draws);

    if (state.mode === 'ai') {
      els.labelX.textContent = 'Vous (X)';
      els.labelO.textContent = 'IA (O)';
    } else {
      els.labelX.textContent = 'Joueur X';
      els.labelO.textContent = 'Joueur O';
    }

    const showXTurn = !state.gameOver && state.currentPlayer === 'X';
    const showOTurn = !state.gameOver && state.currentPlayer === 'O';
    els.scoreCardX.classList.toggle('is-turn', showXTurn);
    els.scoreCardO.classList.toggle('is-turn', showOTurn);
  }

  function renderStatus() {
    els.status.textContent = '';

    if (state.gameOver) {
      if (state.winner) {
        const isAiWinner = state.mode === 'ai' && state.winner === AI_PLAYER;
        const prefix = isAiWinner ? "L'IA l'emporte (" : state.mode === 'ai' ? 'Bravo, vous gagnez (' : 'Victoire de ';
        const suffix = state.mode === 'ai' ? ') !' : ' !';

        els.status.append(document.createTextNode(prefix));
        const strong = document.createElement('strong');
        strong.className = state.winner === 'X' ? 'turn-x' : 'turn-o';
        strong.textContent = state.winner;
        els.status.append(strong, document.createTextNode(suffix));
      } else {
        const strong = document.createElement('strong');
        strong.className = 'turn-draw';
        strong.textContent = 'Match nul !';
        els.status.append(strong);
      }
      return;
    }

    if (state.isAiThinking) {
      els.status.append(document.createTextNode("L'IA réfléchit…"));
      return;
    }

    const strong = document.createElement('strong');
    strong.className = state.currentPlayer === 'X' ? 'turn-x' : 'turn-o';
    strong.textContent = state.currentPlayer;

    if (state.mode === 'ai' && state.currentPlayer === HUMAN_PLAYER) {
      els.status.append(document.createTextNode('Votre tour ('), strong, document.createTextNode(')'));
    } else {
      els.status.append(document.createTextNode('Tour de '), strong);
    }
  }

  function clearWinLine() {
    els.winLine.classList.remove('is-visible', 'is-x', 'is-o');
    els.winLine.style.strokeDasharray = '';
    els.winLine.style.strokeDashoffset = '';
  }

  function getCenterRelativeTo(el, ancestor) {
    let x = el.offsetWidth / 2;
    let y = el.offsetHeight / 2;
    let current = el;
    while (current && current !== ancestor) {
      x += current.offsetLeft;
      y += current.offsetTop;
      current = current.offsetParent;
    }
    return { x, y };
  }

  function drawWinLine(lineIndices, winner) {
    if (!lineIndices) {
      clearWinLine();
      return;
    }

    const shellWidth = els.boardShell.clientWidth;
    const shellHeight = els.boardShell.clientHeight;
    const startCell = els.cells[lineIndices[0]];
    const endCell = els.cells[lineIndices[2]];

    const start = getCenterRelativeTo(startCell, els.boardShell);
    const end = getCenterRelativeTo(endCell, els.boardShell);

    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy);
    const pad = Math.min(startCell.offsetWidth * 0.24, 22);
    const ux = dx / length;
    const uy = dy / length;

    const lx1 = start.x - ux * pad;
    const ly1 = start.y - uy * pad;
    const lx2 = end.x + ux * pad;
    const ly2 = end.y + uy * pad;
    const drawLength = Math.hypot(lx2 - lx1, ly2 - ly1);

    els.winLineSvg.setAttribute('viewBox', `0 0 ${shellWidth} ${shellHeight}`);
    els.winLine.setAttribute('x1', lx1.toFixed(1));
    els.winLine.setAttribute('y1', ly1.toFixed(1));
    els.winLine.setAttribute('x2', lx2.toFixed(1));
    els.winLine.setAttribute('y2', ly2.toFixed(1));
    els.winLine.classList.remove('is-x', 'is-o');
    els.winLine.classList.add(winner === 'X' ? 'is-x' : 'is-o');
    els.winLine.style.strokeDasharray = `${drawLength}`;
    els.winLine.style.strokeDashoffset = `${drawLength}`;

    requestAnimationFrame(() => {
      els.winLine.classList.add('is-visible');
      els.winLine.style.strokeDashoffset = '0';
    });
  }

  function renderCell(index) {
    const cell = els.cells[index];
    const value = state.board[index];
    const isWinCell = state.winningLine ? state.winningLine.includes(index) : false;

    cell.setAttribute('aria-label', cellAriaLabel(index, value));
    cell.disabled = state.gameOver || state.isAiThinking || value !== null;

    cell.classList.toggle('is-win', isWinCell);
    cell.classList.toggle('is-win-x', isWinCell && state.winner === 'X');
    cell.classList.toggle('is-win-o', isWinCell && state.winner === 'O');

    const hasMark = cell.childElementCount > 0;
    if (value && !hasMark) {
      cell.appendChild(createMarkSvg(value));
    } else if (!value && hasMark) {
      cell.innerHTML = '';
    }
  }

  function renderBoard() {
    els.board.classList.toggle('is-finished', state.gameOver);
    for (let i = 0; i < 9; i++) {
      renderCell(i);
    }
  }

  function renderAll() {
    renderScores();
    renderStatus();
    renderBoard();
    if (state.winningLine && state.winner) {
      drawWinLine(state.winningLine, state.winner);
    } else {
      clearWinLine();
    }
  }

  function cancelPendingAi() {
    if (state.aiTimer !== null) {
      window.clearTimeout(state.aiTimer);
      state.aiTimer = null;
    }
    state.isAiThinking = false;
  }

  function scheduleAiMove() {
    if (state.gameOver || state.mode !== 'ai' || state.currentPlayer !== AI_PLAYER) {
      return;
    }

    state.isAiThinking = true;
    renderStatus();
    renderBoard();

    state.aiTimer = window.setTimeout(() => {
      state.aiTimer = null;
      state.isAiThinking = false;
      const move = chooseAiMove(state.board, state.difficulty, AI_PLAYER);
      if (move !== -1) {
        applyMove(move);
      }
    }, 360);
  }

  function applyMove(index) {
    if (state.gameOver || state.board[index] !== null) return;

    const player = state.currentPlayer;
    state.board[index] = player;

    const outcome = evaluateBoard(state.board);
    if (outcome.status === 'win') {
      state.gameOver = true;
      state.winner = outcome.winner;
      state.winningLine = outcome.line;
      state.scores[outcome.winner] += 1;
      saveJson(STORAGE_KEY_SCORES, state.scores);
      playSound('win');
      renderAll();
      return;
    }

    if (outcome.status === 'draw') {
      state.gameOver = true;
      state.winner = null;
      state.winningLine = null;
      state.scores.draws += 1;
      saveJson(STORAGE_KEY_SCORES, state.scores);
      playSound('draw');
      renderAll();
      return;
    }

    playSound(player);
    state.currentPlayer = player === 'X' ? 'O' : 'X';
    renderScores();
    renderStatus();
    renderBoard();

    if (state.mode === 'ai' && state.currentPlayer === AI_PLAYER) {
      scheduleAiMove();
    }
  }

  function startNewRound({ resetStarter = false } = {}) {
    cancelPendingAi();
    state.board = Array(9).fill(null);
    state.gameOver = false;
    state.winner = null;
    state.winningLine = null;

    if (resetStarter) {
      state.roundStarter = 'X';
    } else {
      state.roundStarter = state.roundStarter === 'X' ? 'O' : 'X';
    }

    state.currentPlayer = state.roundStarter;
    renderAll();

    if (state.mode === 'ai' && state.currentPlayer === AI_PLAYER) {
      scheduleAiMove();
    }
  }

  function setMode(mode) {
    if (state.mode === mode) return;
    state.mode = mode;

    const isAi = mode === 'ai';
    els.modePvp.classList.toggle('is-active', !isAi);
    els.modePvp.setAttribute('aria-pressed', String(!isAi));
    els.modeAi.classList.toggle('is-active', isAi);
    els.modeAi.setAttribute('aria-pressed', String(isAi));
    els.difficultyGroup.hidden = !isAi;

    startNewRound({ resetStarter: true });
  }

  function setDifficulty(difficulty) {
    if (state.difficulty === difficulty) return;
    state.difficulty = difficulty;

    for (const btn of els.diffBtns) {
      const active = btn.dataset.difficulty === difficulty;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }

    if (state.mode === 'ai') {
      startNewRound({ resetStarter: true });
    }
  }

  function updateSoundButton() {
    els.soundToggle.setAttribute('aria-pressed', String(state.soundEnabled));
    els.soundToggle.setAttribute(
      'aria-label',
      state.soundEnabled ? 'Couper les sons' : 'Activer les sons'
    );
  }

  function handleCellKeydown(event, index) {
    const row = Math.floor(index / 3);
    const col = index % 3;
    let target = -1;

    if (event.key === 'ArrowRight') target = row * 3 + ((col + 1) % 3);
    else if (event.key === 'ArrowLeft') target = row * 3 + ((col + 2) % 3);
    else if (event.key === 'ArrowDown') target = ((row + 1) % 3) * 3 + col;
    else if (event.key === 'ArrowUp') target = ((row + 2) % 3) * 3 + col;

    if (target !== -1) {
      event.preventDefault();
      els.cells[target].focus();
    }
  }

  // Event bindings
  els.cells.forEach((cell, index) => {
    cell.addEventListener('click', () => {
      if (state.isAiThinking || state.gameOver) return;
      applyMove(index);
    });
    cell.addEventListener('keydown', (event) => handleCellKeydown(event, index));
  });

  els.modePvp.addEventListener('click', () => setMode('pvp'));
  els.modeAi.addEventListener('click', () => setMode('ai'));

  els.diffBtns.forEach((btn) => {
    btn.addEventListener('click', () => setDifficulty(btn.dataset.difficulty));
  });

  els.newRoundBtn.addEventListener('click', () => startNewRound());

  els.resetScoreBtn.addEventListener('click', () => {
    state.scores = { X: 0, O: 0, draws: 0 };
    saveJson(STORAGE_KEY_SCORES, state.scores);
    startNewRound({ resetStarter: true });
  });

  els.soundToggle.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    saveJson(STORAGE_KEY_SOUND, state.soundEnabled);
    updateSoundButton();
    if (state.soundEnabled) {
      playSound('X');
    }
  });

  document.addEventListener('keydown', (event) => {
    if (
      (event.key === 'r' || event.key === 'R') &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      startNewRound();
    }
  });

  window.addEventListener('resize', () => {
    if (state.winningLine && state.winner) {
      drawWinLine(state.winningLine, state.winner);
    }
  });

  updateSoundButton();
  renderAll();
})();
