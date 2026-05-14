(function () {
    const S = window.LozzaState;
    const Eng = window.LozzaEngine;
    const D = window.LozzaDraw;

    const MODE_LABELS = { 'easy': 'EASY', 'medium': 'MEDIUM', 'hard': 'HARD', 'master': 'MASTER', 'elo': 'ELO MODE' };

    function applyTheme(theme) {
        const widget = document.getElementById('lozza-widget');
        if (widget) widget.setAttribute('data-theme', theme || 'dark');
    }

    function createFloatingWidget() {
        if (document.getElementById('lozza-widget')) return;

        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = chrome.runtime.getURL('content/widget.css');
        document.head.appendChild(link);

        const widget = document.createElement('div');
        widget.id = 'lozza-widget';
        widget.innerHTML = `
            <div class="widget-status connected" id="widget-status-dot"></div>
            <div class="widget-header">
                <div class="widget-title">LOZZA HUMAN</div>
                <button class="widget-minimize" title="Minimize">−</button>
            </div>
            <div class="widget-body">
                <div class="widget-tabs">
                    <div class="widget-tab" data-tab="engine">ENGINE</div>
                    <div class="widget-tab" data-tab="info">INFO</div>
                    <div class="widget-tab" data-tab="arrow">ARROW</div>
                </div>
                <div class="tab-content-container">
                    <div class="tab-content" data-content="engine">
                        <div class="widget-section">
                            <div class="section-label">MODE</div>
                            <div class="mode-grid">
                                <div class="mode-option" data-mode="easy">EASY</div>
                                <div class="mode-option active" data-mode="medium">MEDIUM</div>
                                <div class="mode-option" data-mode="hard">HARD</div>
                                <div class="mode-option" data-mode="master">MASTER</div>
                                <div class="mode-option" data-mode="elo">ELO</div>
                            </div>
                        </div>
                        <div class="widget-section" id="elo-section" style="display:none;">
                            <div class="section-label">ELO TARGET: <span id="elo-display">1500</span></div>
                            <div class="elo-slider-container">
                                <input type="range" id="elo-slider" min="800" max="2800" step="100" value="1500" class="elo-range">
                                <div class="elo-labels">
                                    <span>800</span><span>1800</span><span>2800</span>
                                </div>
                            </div>
                        </div>
                        <div class="widget-section">
                            <div class="section-label">HUMAN FACTOR: <span id="human-display">50</span>%</div>
                            <div class="human-slider-container">
                                <input type="range" id="human-slider" min="0" max="100" value="50" class="human-range">
                                <div class="human-labels">
                                    <span>Robot</span><span>Balanced</span><span>Human</span>
                                </div>
                            </div>
                        </div>
                        <div class="widget-section">
                            <div class="toggle-row">
                                <span class="toggle-label">MultiPV (show 3 moves)</span>
                                <label class="toggle-switch">
                                    <input type="checkbox" id="multipv-toggle" checked>
                                    <span class="toggle-slider"></span>
                                </label>
                            </div>
                        </div>
                        <div class="widget-actions">
                            <div class="action-btn hide" id="hide-btn">HIDE</div>
                            <div class="action-btn queue" id="queue-btn">QUEUE</div>
                        </div>
                    </div>
                    <div class="tab-content" data-content="info" style="display:none">
                        <div class="info-container">
                            <div class="info-section">
                                <div class="info-section-header">
                                    <div class="info-section-icon">⚙️</div>
                                    <div class="info-section-title">Engine</div>
                                </div>
                                <div class="info-section-body">
                                    <div class="info-row"><div class="info-label">ENGINE</div><div class="info-value highlight">LOZZA NNUE</div></div>
                                    <div class="info-row"><div class="info-label">STATUS</div><div class="info-value" id="info-status"><span class="status-dot connected"></span><span class="status-text">Connected</span></div></div>
                                    <div class="info-row"><div class="info-label">MODE</div><div class="info-value highlight" id="info-mode">MEDIUM</div></div>
                                    <div class="info-row"><div class="info-label">DEPTH</div><div class="info-value" id="info-depth">12</div></div>
                                    <div class="info-row"><div class="info-label">MULTIPV</div><div class="info-value" id="info-multipv">ON</div></div>
                                    <div class="info-row"><div class="info-label">HUMAN FACTOR</div><div class="info-value" id="info-human">50%</div></div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="tab-content" data-content="arrow" style="display:none">
                        <div class="widget-section">
                            <div class="section-label">ARROW STYLE</div>
                            <div class="style-toggle-grid">
                                <div class="style-card" data-style="arrow"><div class="style-icon">➜</div><div class="style-title">ARROW</div><div class="style-desc">Directional arrows</div></div>
                                <div class="style-card" data-style="highlight"><div class="style-icon">🔆</div><div class="style-title">HIGHLIGHT</div><div class="style-desc">Square highlights</div></div>
                            </div>
                        </div>
                        <div class="widget-section">
                            <div class="section-label">ARROW COLORS</div>
                            <div class="color-grid">
                                <div class="color-option selected" data-color="#4ade80"><div class="color-swatch" style="background:#4ade80;"></div><span>GREEN</span></div>
                                <div class="color-option" data-color="#00e5ff"><div class="color-swatch" style="background:#00e5ff;"></div><span>CYAN</span></div>
                                <div class="color-option" data-color="#60a5fa"><div class="color-swatch" style="background:#60a5fa;"></div><span>BLUE</span></div>
                                <div class="color-option" data-color="#f97316"><div class="color-swatch" style="background:#f97316;"></div><span>ORANGE</span></div>
                            </div>
                        </div>
                        <div class="widget-section" style="border:none;">
                            <div class="section-label">EVALUATION BAR</div>
                            <div class="toggle-row">
                                <span class="toggle-label">Show evaluation bar</span>
                                <label class="toggle-switch">
                                    <input type="checkbox" id="eval-toggle" checked>
                                    <span class="toggle-slider"></span>
                                </label>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="widget-toolbar">
                    <div class="tool-icon active" data-tool="engine" title="Engine">⚙️</div>
                    <div class="tool-icon" data-tool="info" title="Info">ℹ️</div>
                    <div class="tool-icon" data-tool="arrow" title="Arrow">➜</div>
                    <div class="tool-icon" data-tool="theme" title="Theme">🎨</div>
                </div>
            </div>
            <div class="widget-advanced" id="widget-advanced" style="display:none">
                <div class="advanced-header">
                    <div class="advanced-title">THEME</div>
                    <button class="advanced-close">×</button>
                </div>
                <div class="advanced-body">
                    <div class="theme-grid">
                        <div class="theme-option active" data-theme="dark"><div class="theme-preview" style="background:linear-gradient(135deg,#0a0f19 0%,#4ade80 100%);"></div><div class="theme-name">DARK</div></div>
                        <div class="theme-option" data-theme="light"><div class="theme-preview" style="background:linear-gradient(135deg,#f5f5f5 0%,#4ade80 100%);"></div><div class="theme-name">LIGHT</div></div>
                        <div class="theme-option" data-theme="purple"><div class="theme-preview" style="background:linear-gradient(135deg,#0a0f19 0%,#a855f7 100%);"></div><div class="theme-name">PURPLE</div></div>
                        <div class="theme-option" data-theme="green"><div class="theme-preview" style="background:linear-gradient(135deg,#0a0f19 0%,#10b981 100%);"></div><div class="theme-name">GREEN</div></div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(widget);
        makeWidgetDraggable();
        setupWidgetEvents();
        loadWidgetSettings();
    }

    function makeWidgetDraggable() {
        const widget = document.getElementById('lozza-widget');
        const header = widget.querySelector('.widget-header');
        let isDragging = false, startX, startY, startLeft, startTop;

        function onStart(x, y) {
            isDragging = true;
            widget.classList.add('dragging');
            const rect = widget.getBoundingClientRect();
            startX = x; startY = y;
            startLeft = rect.left; startTop = rect.top;
        }

        function onMove(x, y) {
            if (!isDragging) return;
            widget.style.left = (startLeft + x - startX) + 'px';
            widget.style.top = (startTop + y - startY) + 'px';
            widget.style.right = 'auto';
        }

        function onEnd() { if (isDragging) { isDragging = false; widget.classList.remove('dragging'); } }

        header.addEventListener('mousedown', (e) => {
            if (e.target.classList.contains('widget-minimize')) return;
            onStart(e.clientX, e.clientY);
            e.preventDefault();
        });
        document.addEventListener('mousemove', (e) => onMove(e.clientX, e.clientY));
        document.addEventListener('mouseup', onEnd);

        header.addEventListener('touchstart', (e) => {
            if (e.target.classList.contains('widget-minimize')) return;
            const touch = e.touches[0];
            onStart(touch.clientX, touch.clientY);
            e.preventDefault();
        }, { passive: false });
        document.addEventListener('touchmove', (e) => {
            if (!isDragging) return;
            const touch = e.touches[0];
            onMove(touch.clientX, touch.clientY);
            e.preventDefault();
        }, { passive: false });
        document.addEventListener('touchend', onEnd);
    }

    function setupWidgetEvents() {
        const widget = document.getElementById('lozza-widget');

        widget.querySelector('.widget-minimize').addEventListener('click', () => widget.classList.toggle('minimized'));

        const hideBtn = widget.querySelector('#hide-btn');
        if (hideBtn) hideBtn.addEventListener('click', () => widget.classList.add('hidden'));

        const queueBtn = widget.querySelector('#queue-btn');
        if (queueBtn) queueBtn.addEventListener('click', function () {
            S.queueMode = !S.queueMode;
            this.classList.toggle('active', S.queueMode);
            S.moveQueue = [];
            showStatusNotification(S.queueMode ? 'QUEUE: ON' : 'QUEUE: OFF');
            chrome.storage.local.set({ queueMode: S.queueMode });
        });

        widget.querySelectorAll('.widget-tab').forEach(tab => {
            tab.addEventListener('click', function () {
                const tabName = this.dataset.tab;
                widget.querySelectorAll('.widget-tab').forEach(t => t.classList.remove('active'));
                this.classList.add('active');
                widget.querySelectorAll('.tab-content').forEach(c => { c.classList.remove('active'); c.style.display = 'none'; if (c.dataset.content === tabName) { c.classList.add('active'); c.style.display = 'block'; } });
            });
        });

        widget.querySelectorAll('[data-tool]').forEach(icon => {
            icon.addEventListener('click', function () {
                const tool = this.dataset.tool;
                if (tool === 'theme') {
                    const panel = widget.querySelector('#widget-advanced');
                    if (panel) panel.style.display = 'block';
                } else {
                    widget.querySelectorAll('[data-tool]').forEach(i => i.classList.remove('active'));
                    this.classList.add('active');
                    widget.querySelectorAll('.widget-tab').forEach(t => { t.classList.remove('active'); if (t.dataset.tab === tool) t.classList.add('active'); });
                    widget.querySelectorAll('.tab-content').forEach(c => { c.classList.remove('active'); c.style.display = 'none'; if (c.dataset.content === tool) { c.classList.add('active'); c.style.display = 'block'; } });
                }
            });
        });

        widget.querySelectorAll('.mode-option').forEach(opt => {
            opt.addEventListener('click', function () {
                const mode = this.dataset.mode;
                widget.querySelectorAll('.mode-option').forEach(o => o.classList.remove('active'));
                this.classList.add('active');
                Eng.setMode(mode);
                const eloSection = widget.querySelector('#elo-section');
                if (eloSection) eloSection.style.display = mode === 'elo' ? 'block' : 'none';
                chrome.storage.local.set({ mode });
                updateInfoDisplay(widget);
                D.clear();
                S.currentFen = '';
                showStatusNotification(`MODE: ${MODE_LABELS[mode] || mode.toUpperCase()}`);
            });
        });

        const eloSlider = widget.querySelector('#elo-slider');
        if (eloSlider) {
            eloSlider.addEventListener('input', function () {
                const eloDisplay = widget.querySelector('#elo-display');
                if (eloDisplay) eloDisplay.textContent = this.value;
                Eng.setElo(this.value);
                chrome.storage.local.set({ elo: this.value });
                D.clear();
                S.currentFen = '';
            });
        }

        const humanSlider = widget.querySelector('#human-slider');
        if (humanSlider) {
            humanSlider.addEventListener('input', function () {
                const humanDisplay = widget.querySelector('#human-display');
                if (humanDisplay) humanDisplay.textContent = this.value;
                Eng.setHumanFactor(this.value);
                chrome.storage.local.set({ humanFactor: parseInt(this.value) });
                updateInfoDisplay(widget);
            });
        }

        const multipvToggle = widget.querySelector('#multipv-toggle');
        if (multipvToggle) {
            multipvToggle.addEventListener('change', function () {
                Eng.setMultiPV(this.checked);
                chrome.storage.local.set({ multiPVEnabled: this.checked });
                updateInfoDisplay(widget);
                showStatusNotification(this.checked ? 'MULTIPV: ON' : 'MULTIPV: OFF');
            });
        }

        const evalToggle = widget.querySelector('#eval-toggle');
        if (evalToggle) {
            evalToggle.addEventListener('change', function () {
                Eng.setShowEvalBar(this.checked);
                chrome.storage.local.set({ showEval: this.checked });
            });
        }

        widget.querySelectorAll('.style-card').forEach(card => {
            card.addEventListener('click', function () {
                const style = this.dataset.style;
                widget.querySelectorAll('.style-card').forEach(c => c.classList.remove('active'));
                this.classList.add('active');
                S.arrowStyle = style;
                chrome.storage.local.set({ arrowStyle: style });
                showStatusNotification(`STYLE: ${style.toUpperCase()}`);
                if (S.arrows.length) D.draw(true);
                updateInfoDisplay(widget);
            });
        });

        widget.querySelectorAll('.color-option').forEach(opt => {
            opt.addEventListener('click', function () {
                const color = this.dataset.color;
                S.arrowColor = color;
                widget.querySelectorAll('.color-option').forEach(o => o.classList.remove('selected'));
                this.classList.add('selected');
                chrome.storage.local.set({ arrowColor: color });
                if (S.arrows.length) D.draw(true);
            });
        });

        widget.querySelectorAll('.theme-option').forEach(opt => {
            opt.addEventListener('click', function () {
                widget.querySelectorAll('.theme-option').forEach(o => o.classList.remove('active'));
                this.classList.add('active');
                const theme = this.dataset.theme;
                applyTheme(theme);
                chrome.storage.local.set({ theme });
                showStatusNotification(`THEME: ${theme.toUpperCase()}`);
            });
        });

        const advClose = widget.querySelector('.advanced-close');
        if (advClose) advClose.addEventListener('click', () => widget.querySelector('#widget-advanced').style.display = 'none');
    }

    function loadWidgetSettings() {
        chrome.storage.local.get(['mode', 'elo', 'humanFactor', 'multiPVEnabled', 'showEval', 'arrowColor', 'arrowStyle', 'theme', 'queueMode'], (result) => {
            const widget = document.getElementById('lozza-widget');
            if (!widget) return;

            if (result.mode) {
                const opt = widget.querySelector(`.mode-option[data-mode="${result.mode}"]`);
                if (opt) {
                    widget.querySelectorAll('.mode-option').forEach(o => o.classList.remove('active'));
                    opt.classList.add('active');
                }
                S.mode = result.mode;
                const eloSection = widget.querySelector('#elo-section');
                if (eloSection) eloSection.style.display = result.mode === 'elo' ? 'block' : 'none';
            }

            if (result.elo) {
                const slider = widget.querySelector('#elo-slider');
                const display = widget.querySelector('#elo-display');
                if (slider) slider.value = result.elo;
                if (display) display.textContent = result.elo;
                S.currentElo = parseInt(result.elo);
            }

            if (result.humanFactor !== undefined) {
                const slider = widget.querySelector('#human-slider');
                const display = widget.querySelector('#human-display');
                if (slider) slider.value = result.humanFactor;
                if (display) display.textContent = result.humanFactor;
                S.humanFactor = result.humanFactor;
            }

            if (result.multiPVEnabled !== undefined) {
                S.multiPVEnabled = result.multiPVEnabled;
                const toggle = widget.querySelector('#multipv-toggle');
                if (toggle) toggle.checked = result.multiPVEnabled;
            }

            if (result.showEval !== undefined) {
                const toggle = widget.querySelector('#eval-toggle');
                if (toggle) toggle.checked = result.showEval;
                S.showEvalBar = result.showEval;
            }

            if (result.arrowColor) {
                S.arrowColor = result.arrowColor;
                const colorOpt = widget.querySelector(`.color-option[data-color="${result.arrowColor}"]`);
                if (colorOpt) {
                    widget.querySelectorAll('.color-option').forEach(o => o.classList.remove('selected'));
                    colorOpt.classList.add('selected');
                }
            }

            if (result.arrowStyle) {
                S.arrowStyle = result.arrowStyle;
                const styleCard = widget.querySelector(`.style-card[data-style="${result.arrowStyle}"]`);
                if (styleCard) {
                    widget.querySelectorAll('.style-card').forEach(c => c.classList.remove('active'));
                    styleCard.classList.add('active');
                }
            }

            if (result.queueMode) {
                S.queueMode = result.queueMode;
                const qBtn = widget.querySelector('#queue-btn');
                if (qBtn) qBtn.classList.toggle('active', S.queueMode);
            }

            const theme = result.theme || 'dark';
            applyTheme(theme);
            const themeOpt = widget.querySelector(`.theme-option[data-theme="${theme}"]`);
            if (themeOpt) {
                widget.querySelectorAll('.theme-option').forEach(o => o.classList.remove('active'));
                themeOpt.classList.add('active');
            }

            updateInfoDisplay(widget);
        });
    }

    function updateStatus(connected) {
        const widget = document.getElementById('lozza-widget');
        if (!widget) return;
        const dot = widget.querySelector('#widget-status-dot');
        if (dot) dot.classList.toggle('connected', connected);
        const statusDot = widget.querySelector('#info-status .status-dot');
        const statusText = widget.querySelector('#info-status .status-text');
        if (statusDot) statusDot.classList.toggle('connected', connected);
        if (statusText) statusText.textContent = connected ? 'Connected' : 'Disconnected';
    }

    function showStatusNotification(text) {
        const existing = document.querySelector('.lozza-notification');
        if (existing) existing.remove();
        const el = document.createElement('div');
        el.className = 'lozza-notification';
        el.innerHTML = `<div class="lozza-notification-text">${text}</div>`;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 2000);
    }

    function updateInfoDisplay(widget) {
        if (!widget) widget = document.getElementById('lozza-widget');
        if (!widget) return;
        const infoMode = widget.querySelector('#info-mode');
        if (infoMode) infoMode.textContent = MODE_LABELS[S.mode] || S.mode.toUpperCase();
        const infoDepth = widget.querySelector('#info-depth');
        if (infoDepth) infoDepth.textContent = String(Eng.getDepth());
        const infoMulti = widget.querySelector('#info-multipv');
        if (infoMulti) infoMulti.textContent = S.multiPVEnabled ? 'ON' : 'OFF';
        const infoHuman = widget.querySelector('#info-human');
        if (infoHuman) infoHuman.textContent = `${S.humanFactor}%`;
    }

    window.LozzaWidget = {
        createFloatingWidget, updateStatus, showStatusNotification, updateInfoDisplay
    };
})();
