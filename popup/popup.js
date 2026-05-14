(() => {
    const MODE_LABELS = {
        'easy': 'EASY', 'medium': 'MEDIUM', 'hard': 'HARD',
        'master': 'MASTER', 'elo': 'ELO MODE'
    };

    chrome.storage.local.get(['mode', 'humanFactor'], (result) => {
        const modeEl = document.getElementById('currentMode');
        if (modeEl && result.mode) {
            modeEl.textContent = MODE_LABELS[result.mode] || result.mode.toUpperCase();
        }
        const humanEl = document.getElementById('currentHuman');
        if (humanEl && result.humanFactor !== undefined) {
            humanEl.textContent = `${result.humanFactor}%`;
        }
    });
})();
