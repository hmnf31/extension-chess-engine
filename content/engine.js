(function () {
    const S = window.LozzaState;
    const D = window.LozzaDraw;

    const MODE_CONFIG = {
        'easy':   { depth: 8,  multiPV: 3, elo: 800 },
        'medium': { depth: 12, multiPV: 3, elo: 1500 },
        'hard':   { depth: 16, multiPV: 3, elo: 2000 },
        'master': { depth: 18, multiPV: 1, elo: 2800 },
        'elo':    { depth: 18, multiPV: 1, elo: 1500 }
    };

    const HUMAN_DEFAULTS = { 'easy': 70, 'medium': 50, 'hard': 30, 'master': 0, 'elo': 20 };

    let engineReadyCallbacks = [];
    let ignoreNextBestmove = 0;
    let analyzeWatchdog = null;

    function startAnalyzeWatchdog() {
        clearTimeout(analyzeWatchdog);
        const cfg = MODE_CONFIG[S.mode] || MODE_CONFIG['medium'];
        analyzeWatchdog = setTimeout(() => {
            if (S.analyzing) {
                S.analyzing = false;
                if (S.engineWorker) {
                    try { S.engineWorker.postMessage('stop'); ignoreNextBestmove++; } catch (e) {}
                }
            }
        }, 30000);
    }

    function clearAnalyzeWatchdog() {
        clearTimeout(analyzeWatchdog);
    }

    function initEngine() {
        if (S.engineWorker) return;
        try {
            const jsUrl = chrome.runtime.getURL('engine/lozza.js');
            fetch(jsUrl).then(r => r.text()).then(code => {
                const blob = new Blob([code], { type: 'application/javascript' });
                S.engineWorker = new Worker(URL.createObjectURL(blob));

                S.engineWorker.onmessage = function (e) {
                    const data = e.data;
                    if (typeof data !== 'string') return;

                    if (data.includes('bestmove')) {
                        if (ignoreNextBestmove > 0) { ignoreNextBestmove--; return; }
                        const parts = data.split(' ');
                        let move = parts[1];
                        if (move && (move.length === 4 || move.length === 5)) {
                            move = applyHumanStyle(move);
                            showMove(move, 1);
                        }
                        S.analyzing = false;
                        clearAnalyzeWatchdog();
                        return;
                    }

                    if (data.includes('info') && data.includes('score')) {
                        const parts = data.split(/\s+/);
                        const rank = parts.includes('multipv') ? parseInt(parts[parts.indexOf('multipv') + 1]) : 1;
                        const pvIdx = parts.indexOf('pv');
                        if (pvIdx === -1 || !parts[pvIdx + 1]) return;
                        const move = parts[pvIdx + 1];
                        let score = parseInt(parts[parts.indexOf('score') + 2]) || 0;
                        if (parts.includes('mate')) score = 9999;

                        if (rank === 1) S.currentBestMoves[1] = { move, score };
                        const showRank = S.multiPVEnabled ? Math.min(rank, 3) : 1;
                        if (rank <= showRank) {
                            const finalMove = applyHumanStyle(move);
                            showMove(finalMove, rank);
                        }

                        if (S.showEvalBar && rank === 1) {
                            updateEvalBar(score);
                        }
                    }

                    if (data.includes('readyok')) {
                        S.engineReady = true;
                        applyEngineSettings();
                        engineReadyCallbacks.forEach(fn => fn());
                        engineReadyCallbacks = [];
                    }
                };

                S.engineWorker.onerror = function () {
                    S.analyzing = false;
                    clearAnalyzeWatchdog();
                    S.engineWorker = null;
                    S.engineReady = false;
                    setTimeout(() => initEngine(), 2000);
                };

                S.engineWorker.postMessage('uci');
                S.engineWorker.postMessage('isready');

                let readyRetries = 0;
                const readyInterval = setInterval(() => {
                    if (S.engineReady) { clearInterval(readyInterval); return; }
                    if (readyRetries > 20) {
                        clearInterval(readyInterval);
                        S.engineWorker.postMessage('uci');
                        S.engineWorker.postMessage('isready');
                        return;
                    }
                    if (!S.engineReady) S.engineWorker.postMessage('isready');
                    readyRetries++;
                }, 500);
            }).catch(err => {
                console.error('[Lozza] failed to fetch engine', err);
            });
        } catch (err) {
            console.error('[Lozza] engine init failed', err);
        }
    }

    function applyEngineSettings() {
        if (!S.engineWorker || !S.engineReady) return;
        const cfg = MODE_CONFIG[S.mode] || MODE_CONFIG['medium'];
        const pv = S.multiPVEnabled ? cfg.multiPV : 1;
        S.multiPV = pv;
        S.engineWorker.postMessage(`setoption name MultiPV value ${pv}`);

        if (S.mode === 'elo') {
            S.engineWorker.postMessage('setoption name UCI_LimitStrength value true');
            S.engineWorker.postMessage(`setoption name UCI_Elo value ${S.currentElo}`);
        } else if (S.mode === 'master') {
            S.engineWorker.postMessage('setoption name UCI_LimitStrength value false');
        } else {
            S.engineWorker.postMessage('setoption name UCI_LimitStrength value true');
            S.engineWorker.postMessage(`setoption name UCI_Elo value ${cfg.elo}`);
        }
    }

    function getDepth() {
        const cfg = MODE_CONFIG[S.mode] || MODE_CONFIG['medium'];
        return cfg.depth;
    }

    function analyze(fen) {
        if (!S.engineReady || !S.engineWorker) return;
        if (S.analyzing) {
            S.engineWorker.postMessage('stop');
            ignoreNextBestmove++;
            S.pendingArrows = [];
            S.arrows = [];
            D.clear();
        }
        S.analyzing = true;
        startAnalyzeWatchdog();
        S.currentBestMoves = {};
        S.engineWorker.postMessage(`position fen ${fen}`);
        S.engineWorker.postMessage(`go depth ${getDepth()}`);
        removeEvalBar();
    }

    function preAnalyze(fen) {
        if (!S.engineReady || !S.engineWorker) return;
        if (S.analyzing) {
            S.engineWorker.postMessage('stop');
            ignoreNextBestmove++;
        }
        S.analyzing = true;
        startAnalyzeWatchdog();
        S.currentBestMoves = {};
        const preDepth = Math.max(6, getDepth() - 4);
        S.engineWorker.postMessage(`position fen ${fen}`);
        S.engineWorker.postMessage(`go depth ${preDepth}`);
        removeEvalBar();
    }

    function showMove(move, rank) {
        S.pendingArrows = S.pendingArrows.filter(a => a.rank !== rank);
        S.pendingArrows.push({ move, rank });
        S.arrows = S.pendingArrows.filter(a => a);
        S.forceRedraw = true;
        D.draw(true);
    }

    function applyHumanStyle(bestMove) {
        if (S.humanFactor <= 0) return bestMove;
        const rand = Math.random() * 100;
        if (rand > S.humanFactor) return bestMove;
        if (rand < S.humanFactor * 0.6 && S.currentBestMoves[2]) return S.currentBestMoves[2].move;
        if (rand < S.humanFactor * 0.85 && S.currentBestMoves[3]) return S.currentBestMoves[3].move;
        return bestMove;
    }

    function setMode(mode) {
        S.mode = mode;
        if (mode !== 'elo') S.humanFactor = HUMAN_DEFAULTS[mode] || 50;
        applyEngineSettings();
        D.clear();
        S.currentFen = '';
    }

    function setElo(elo) {
        S.currentElo = parseInt(elo);
        if (S.mode === 'elo') {
            applyEngineSettings();
            D.clear();
            S.currentFen = '';
        }
    }

    function setHumanFactor(factor) {
        S.humanFactor = parseInt(factor);
    }

    function setMultiPV(enabled) {
        S.multiPVEnabled = enabled;
        applyEngineSettings();
        D.clear();
        S.currentFen = '';
    }

    function setShowEvalBar(show) {
        S.showEvalBar = show;
        if (!show) removeEvalBar();
    }

    function setArrowStyle(style) {
        S.arrowStyle = style;
        if (S.arrows.length) D.draw(true);
    }

    let evalBarEl = null;

    function createEvalBar() {
        const existing = document.getElementById('lozza-eval-bar');
        if (existing) return (evalBarEl = existing);
        const board = LozzaBoard.findBoard();
        if (!board) return null;
        const bar = document.createElement('div');
        bar.id = 'lozza-eval-bar';
        bar.style.cssText = 'position:absolute;top:0;right:-38px;width:32px;height:100%;background:#1f2937;border:3px solid #334155;border-radius:6px;overflow:hidden;z-index:10000;';
        bar.innerHTML = '<div id="eval-fill" style="width:100%;background:#22c55e;transition:height 0.3s ease;"></div><div id="eval-text" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-weight:bold;text-shadow:0 0 4px black;z-index:2;font-size:12px;">+0.0</div>';
        board.appendChild(bar);
        return evalBarEl = bar;
    }

    function updateEvalBar(score) {
        const bar = createEvalBar();
        if (!bar || !S.showEvalBar) return;
        const normalized = Math.max(-4000, Math.min(4000, score));
        const percentage = 50 + (normalized / 4000) * 50;
        const fill = document.getElementById('eval-fill');
        const text = document.getElementById('eval-text');
        if (fill) {
            fill.style.height = `${percentage}%`;
            fill.style.background = score >= 0 ? '#22c55e' : '#ef4444';
        }
        if (text) text.textContent = score >= 9999 ? 'MATE' : (score / 100).toFixed(1);
    }

    function removeEvalBar() {
        const el = document.getElementById('lozza-eval-bar');
        if (el) el.remove();
        evalBarEl = null;
    }

    window.LozzaEngine = {
        MODE_CONFIG, HUMAN_DEFAULTS,
        initEngine, analyze, preAnalyze, showMove, applyHumanStyle,
        setMode, setElo, setHumanFactor, setMultiPV, setShowEvalBar, setArrowStyle,
        applyEngineSettings, getDepth,
        updateEvalBar, removeEvalBar
    };
})();
