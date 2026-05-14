(function () {
    const S = window.LozzaState;
    const B = window.LozzaBoard;

    let overlayContainer = null;

    function sqToTransform(sq, orientation) {
        const file = 'abcdefgh'.indexOf(sq[0]);
        const rank = parseInt(sq[1]) - 1;
        if (file < 0 || rank < 0 || file > 7 || rank > 7) return null;
        let xPct, yPct;
        if (orientation === 'white') {
            xPct = file * 100;
            yPct = (7 - rank) * 100;
        } else {
            xPct = (7 - file) * 100;
            yPct = rank * 100;
        }
        return { xPct, yPct };
    }

    function ensureOverlay() {
        const board = B.findBoard();
        if (!board) return null;
        if (overlayContainer && board.contains(overlayContainer)) return overlayContainer;
        overlayContainer = document.createElement('div');
        overlayContainer.className = 'lozza-overlay';
        overlayContainer.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:100;';
        board.style.position = board.style.position || 'relative';
        board.appendChild(overlayContainer);
        return overlayContainer;
    }

    function createHighlightEl(sq, orientation, color, opacity) {
        const pos = sqToTransform(sq, orientation);
        if (!pos) return null;
        const el = document.createElement('div');
        el.style.cssText = `position:absolute;width:12.5%;height:12.5%;background:${color};opacity:${opacity};pointer-events:none;transform:translate(${pos.xPct}%,${pos.yPct}%);border-radius:4px;`;
        return el;
    }

    function createArrowSvg(from, to, orientation, color, rank) {
        const f = sqToTransform(from, orientation);
        const t = sqToTransform(to, orientation);
        if (!f || !t) return null;

        const isPrimary = rank === 1;
        const sw = isPrimary ? 16 : 10;
        const hSize = isPrimary ? 70 : 45;
        const op = isPrimary ? 0.9 : 0.6;

        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;overflow:visible;';
        svg.setAttribute('viewBox', '0 0 800 800');

        const fx = f.xPct + 50, fy = f.yPct + 50;
        const tx = t.xPct + 50, ty = t.yPct + 50;

        const dx = tx - fx, dy = ty - fy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 30) return null;

        const midX = (fx + tx) / 2, midY = (fy + ty) / 2;
        const bend = Math.min(dist * 0.12, 50);
        const perpX = -dy / dist, perpY = dx / dist;
        const cpX = midX + perpX * bend;
        const cpY = midY + perpY * bend;

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', `M ${fx} ${fy} Q ${cpX} ${cpY} ${tx} ${ty}`);
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', color);
        path.setAttribute('stroke-width', String(sw));
        path.setAttribute('stroke-opacity', String(op));
        path.setAttribute('stroke-linecap', 'round');
        svg.appendChild(path);

        const angle = Math.atan2(ty - cpY, tx - cpX) * (180 / Math.PI);
        const a = hSize;

        const head = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        head.setAttribute('points',
            `0,0 ${-a},${-a * 0.4} ${-a * 0.2},0 ${-a},${a * 0.4}`
        );
        head.setAttribute('fill', color);
        head.setAttribute('opacity', String(op));
        head.setAttribute('transform', `translate(${tx},${ty}) rotate(${angle})`);
        svg.appendChild(head);

        const border = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        border.setAttribute('points',
            `0,0 ${-a},${-a * 0.4} ${-a * 0.2},0 ${-a},${a * 0.4}`
        );
        border.setAttribute('fill', 'none');
        border.setAttribute('stroke', '#ffffff');
        border.setAttribute('stroke-width', '3');
        border.setAttribute('stroke-opacity', '0.4');
        border.setAttribute('transform', `translate(${tx},${ty}) rotate(${angle})`);
        svg.appendChild(border);

        return svg;
    }

    function draw(force) {
        try {
            const container = ensureOverlay();
            if (!container) return;
            container.innerHTML = '';
            if (!S.arrows.length) return;

            const orientation = B.getPlayerColor() === 'w' ? 'white' : 'black';

            const sorted = [...S.arrows].sort((a, b) => (a.rank || 99) - (b.rank || 99));

            const primaryColor = S.arrowColor || '#4ade80';

            if (S.arrowStyle === 'highlight') {
                sorted.forEach(a => {
                    if (!a || !a.move || a.move.length < 4) return;
                    const from = a.move.substring(0, 2), to = a.move.substring(2, 4);
                    const rank = a.rank || 1;
                    const op = rank === 1 ? 0.4 : 0.25;
                    const fromEl = createHighlightEl(from, orientation, primaryColor, op);
                    const toEl = createHighlightEl(to, orientation, primaryColor, 0.5);
                    if (fromEl) container.appendChild(fromEl);
                    if (toEl) container.appendChild(toEl);
                });
            } else {
                sorted.forEach(a => {
                    if (!a || !a.move || a.move.length < 4) return;
                    const from = a.move.substring(0, 2), to = a.move.substring(2, 4);
                    const rank = a.rank || 1;
                    const arrowEl = createArrowSvg(from, to, orientation, primaryColor, rank);
                    if (arrowEl) container.appendChild(arrowEl);
                });
            }
        } catch (err) {}
    }

    function clear() {
        S.arrows = [];
        if (overlayContainer) overlayContainer.innerHTML = '';
    }

    function initCanvas() {}

    window.LozzaDraw = { draw, clear, initCanvas };
})();
