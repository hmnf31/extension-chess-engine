(function () {
    const S = window.LozzaState;

    function findBoard() {
        if (S.boardElement && document.contains(S.boardElement)) return S.boardElement;
        const preciseBoards = document.querySelectorAll('chess-board, wc-chess-board');
        if (preciseBoards.length > 0) {
            let best = null, maxSize = 0;
            preciseBoards.forEach(b => {
                const r = b.getBoundingClientRect();
                if (r.width * r.height > maxSize && r.width > 100) { maxSize = r.width * r.height; best = b; }
            });
            if (best) return S.boardElement = best;
        }
        const boards = document.querySelectorAll('#board-layout-chessboard, .board, #board');
        let mainBoard = null, maxSize = 0;
        boards.forEach(b => {
            const rect = b.getBoundingClientRect();
            const size = rect.width * rect.height;
            if (size > maxSize && rect.width > 100 && rect.height > 100) { maxSize = size; mainBoard = b; }
        });
        return S.boardElement = mainBoard;
    }

    function getPlayerColor() {
        const board = findBoard();
        if (!board) return S.playerColor || 'w';
        if (board.classList.contains('flipped')) return S.playerColor = 'b';
        const coords = board.querySelectorAll('.coordinate, .coords, [class*="coordinate"]');
        for (let c of coords) {
            if (c.textContent.trim() === '1') {
                const rect = c.getBoundingClientRect(), boardRect = board.getBoundingClientRect();
                return S.playerColor = (rect.bottom > boardRect.top + 0.75 * boardRect.height) ? 'w' : 'b';
            }
        }
        for (let c of coords) {
            if (c.textContent.trim() === '8') {
                const rect = c.getBoundingClientRect(), boardRect = board.getBoundingClientRect();
                return S.playerColor = (rect.bottom > boardRect.top + 0.75 * boardRect.height) ? 'b' : 'w';
            }
        }
        return S.playerColor || 'w';
    }

    function getBoardRect(force) {
        const board = findBoard();
        if (!board) return S.boardCache = null;
        if (!force && S.boardCache && S.boardCache.board === board) return S.boardCache.rect;
        const r = board.getBoundingClientRect();
        const rect = { x: r.left, y: r.top, width: r.width, height: r.height, orientation: getPlayerColor() === 'w' ? 'white' : 'black' };
        return (S.boardCache = { board, rect }).rect;
    }

    function getFen() {
        try {
            const board = findBoard();
            if (!board) return null;
            let pos = new Array(64).fill(null);

            board.querySelectorAll('.piece').forEach(p => {
                const cls = Array.from(p.classList);
                let color = cls.some(c => c.startsWith('w') && c.length === 2) ? 'w' : 'b';
                if (cls.includes('white')) color = 'w';
                if (cls.includes('black')) color = 'b';

                let type = 'p';
                if (cls.some(c => c.includes('knight') || c.includes('bn') || c.includes('wn'))) type = 'n';
                else if (cls.some(c => c.includes('bishop') || c.includes('bb') || c.includes('wb'))) type = 'b';
                else if (cls.some(c => c.includes('rook') || c.includes('br') || c.includes('wr'))) type = 'r';
                else if (cls.some(c => c.includes('queen') || c.includes('bq') || c.includes('wq'))) type = 'q';
                else if (cls.some(c => c.includes('king') || c.includes('bk') || c.includes('wk'))) type = 'k';

                const sq = cls.find(c => c.match(/square-\d+/));
                if (sq) {
                    const m = sq.match(/\d+/);
                    if (m && m[0].length >= 2) {
                        const file = parseInt(m[0][0]) - 1, rank = 8 - parseInt(m[0][1]);
                        const idx = rank * 8 + file;
                        if (idx >= 0 && idx < 64) pos[idx] = color === 'w' ? type.toUpperCase() : type;
                    }
                }
            });

            let fen = '';
            for (let r = 0; r < 8; r++) {
                let empty = 0;
                for (let f = 0; f < 8; f++) {
                    if (pos[r * 8 + f]) { if (empty) { fen += empty; empty = 0; } fen += pos[r * 8 + f]; } else empty++;
                }
                if (empty) fen += empty;
                if (r < 7) fen += '/';
            }

            let turn = 'w';
            if (fen !== 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR') {
                const hl = document.querySelectorAll('.highlight');
                let hasHL = false, isWhite = false;
                hl.forEach(h => {
                    const sq = Array.from(h.classList).find(c => c.match(/square-\d+/));
                    if (sq) {
                        const m = sq.match(/\d+/);
                        if (m && m[0].length >= 2) {
                            const file = parseInt(m[0][0]) - 1, rank = 8 - parseInt(m[0][1]);
                            const pc = pos[rank * 8 + file];
                            if (pc) { hasHL = true; if (pc === pc.toUpperCase()) isWhite = true; }
                        }
                    }
                });
                if (hasHL) turn = isWhite ? 'b' : 'w';
            }

            if (pos[60] !== 'K') S.castleWhiteKingMoved = true;
            if (pos[4] !== 'k') S.castleBlackKingMoved = true;
            if (pos[56] !== 'R') S.castleWhiteRookAMoved = true;
            if (pos[63] !== 'R') S.castleWhiteRookHMoved = true;
            if (pos[0] !== 'r') S.castleBlackRookAMoved = true;
            if (pos[7] !== 'r') S.castleBlackRookHMoved = true;

            let castling = '';
            if (pos[60] === 'K' && pos[63] === 'R' && !S.castleWhiteKingMoved && !S.castleWhiteRookHMoved) castling += 'K';
            if (pos[60] === 'K' && pos[56] === 'R' && !S.castleWhiteKingMoved && !S.castleWhiteRookAMoved) castling += 'Q';
            if (pos[4] === 'k' && pos[7] === 'r' && !S.castleBlackKingMoved && !S.castleBlackRookHMoved) castling += 'k';
            if (pos[4] === 'k' && pos[0] === 'r' && !S.castleBlackKingMoved && !S.castleBlackRookAMoved) castling += 'q';
            if (!castling) castling = '-';

            return `${fen} ${turn} ${castling} - 0 1`;
        } catch (err) {
            return null;
        }
    }

    function sq2px(sq, rect) {
        if (!sq || sq.length < 2 || !rect) return null;
        const file = 'abcdefgh'.indexOf(sq[0]), rank = parseInt(sq[1]) - 1;
        if (file < 0 || rank < 0 || file > 7 || rank > 7) return null;
        const w = rect.width / 8, h = rect.height / 8;
        let x, y;
        if (rect.orientation === 'white') { x = rect.x + file * w; y = rect.y + (7 - rank) * h; }
        else { x = rect.x + (7 - file) * w; y = rect.y + rank * h; }
        return { x, y, w, h };
    }

    window.LozzaBoard = { findBoard, getPlayerColor, getBoardRect, getFen, sq2px };
})();
