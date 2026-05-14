(function () {
    const S = window.LozzaState;
    const B = window.LozzaBoard;
    const D = window.LozzaDraw;
    const Eng = window.LozzaEngine;
    const W = window.LozzaWidget;

    function monitor() {
        try {
            const fen = B.getFen(), rect = B.getBoardRect();
            if (!fen || !rect) return;

            const isStart = fen.includes('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR');
            const wasNotStart = S.previousFen && !S.previousFen.includes('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR');

            if (isStart && wasNotStart) {
                if (S.boardObserver) { S.boardObserver.disconnect(); S.boardObserver = null; }
                S.boardElement = S.boardCache = S.playerColor = S.myTurnColor = null;
                S.moveQueue = [];
                S.pendingArrows = [];
                S.castleWhiteKingMoved = S.castleBlackKingMoved = false;
                S.castleWhiteRookAMoved = S.castleWhiteRookHMoved = false;
                S.castleBlackRookAMoved = S.castleBlackRookHMoved = false;
                D.clear();
                if (S.engineWorker && S.engineReady) {
                    S.engineWorker.postMessage('ucinewgame');
                }
                setup();
            }

            const turn = fen.split(' ')[1] || 'w';
            S.myTurnColor = B.getPlayerColor();
            const isMyTurn = (turn === S.myTurnColor);

            if (fen !== S.currentFen) {
                S.previousFen = S.currentFen;
                S.currentFen = fen;
                S.pendingArrows = [];
                D.clear();

                if (isMyTurn) {
                    Eng.analyze(fen);
                } else if (S.queueMode && !isMyTurn) {
                    Eng.preAnalyze(fen);
                }
            }

            if (!isMyTurn && S.arrows.length > 0) {
                D.clear();
            }

            if (isMyTurn && S.pendingArrows.length > 0 && S.arrows.length === 0) {
                S.arrows = [...S.pendingArrows];
                S.forceRedraw = true;
                D.draw(true);
            }

            if (isMyTurn && S.pendingArrows.length === 0 && S.arrows.length === 0 && !S.analyzing) {
                Eng.analyze(fen);
            }
        } catch (err) {}
    }

    function setup() {
        if (S.monitorInterval) clearInterval(S.monitorInterval);
        if (S.boardObserver) { S.boardObserver.disconnect(); S.boardObserver = null; }

        S.monitorInterval = setInterval(monitor, 400);

        const board = B.findBoard();
        if (board) {
            S.boardObserver = new MutationObserver(() => { S.boardCache = null; });
            S.boardObserver.observe(board, { childList: true, subtree: true });
        }
    }

    chrome.runtime.onMessage.addListener((msg) => {
        if (!msg || typeof msg.type !== 'string') return true;
        if (msg.type === 'SET_MODE' && msg.mode) { S.mode = msg.mode; Eng.setMode(msg.mode); }
        else if (msg.type === 'SET_ELO' && msg.elo) { S.currentElo = msg.elo; Eng.setElo(msg.elo); }
        else if (msg.type === 'SET_HUMAN_FACTOR' && msg.factor !== undefined) { S.humanFactor = msg.factor; Eng.setHumanFactor(msg.factor); }
        else if (msg.type === 'SET_SHOW_EVAL' && msg.show !== undefined) { S.showEvalBar = msg.show; Eng.setShowEvalBar(msg.show); }
        else if (msg.type === 'CLEAR_ARROWS') D.clear();
        return true;
    });

    chrome.storage.local.get(['mode', 'elo', 'humanFactor', 'showEval'], (r) => {
        if (r.mode) S.mode = r.mode;
        if (r.elo) S.currentElo = parseInt(r.elo);
        if (r.humanFactor !== undefined) S.humanFactor = r.humanFactor;
        if (r.showEval !== undefined) S.showEvalBar = r.showEval;
        Eng.initEngine();

        let engineCheck = 0;
        const checkInterval = setInterval(() => {
            if (S.engineReady) {
                clearInterval(checkInterval);
                if (window.LozzaWidget) window.LozzaWidget.updateStatus(true);
                return;
            }
            engineCheck++;
            if (engineCheck > 30) {
                clearInterval(checkInterval);
            }
        }, 500);
    });

    setTimeout(() => {
        D.initCanvas();
        W.createFloatingWidget();
        setup();
    }, 1000);
})();
