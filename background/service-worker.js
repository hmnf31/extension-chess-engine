let currentMode = 'medium';
let currentElo = 1500;
let currentHumanFactor = 50;
let currentShowEval = true;

chrome.storage.local.get(['mode', 'elo', 'humanFactor', 'showEval'], (result) => {
    if (result.mode) currentMode = result.mode;
    if (result.elo) currentElo = result.elo;
    if (result.humanFactor !== undefined) currentHumanFactor = result.humanFactor;
    if (result.showEval !== undefined) currentShowEval = result.showEval;
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || typeof msg.type !== 'string') return true;

    if (msg.type === 'SET_MODE' && msg.mode) {
        currentMode = msg.mode;
        chrome.storage.local.set({ mode: msg.mode });
        chrome.tabs.query({ url: '*://www.chess.com/*' }, (tabs) => {
            tabs.forEach(tab => {
                chrome.tabs.sendMessage(tab.id, { type: 'SET_MODE', mode: msg.mode }).catch(() => {});
            });
        });
        sendResponse({ success: true });
    } else if (msg.type === 'SET_ELO' && msg.elo) {
        currentElo = msg.elo;
        chrome.storage.local.set({ elo: msg.elo });
        chrome.tabs.query({ url: '*://www.chess.com/*' }, (tabs) => {
            tabs.forEach(tab => {
                chrome.tabs.sendMessage(tab.id, { type: 'SET_ELO', elo: msg.elo }).catch(() => {});
            });
        });
        sendResponse({ success: true });
    } else if (msg.type === 'SET_HUMAN_FACTOR' && msg.factor !== undefined) {
        currentHumanFactor = msg.factor;
        chrome.storage.local.set({ humanFactor: msg.factor });
        chrome.tabs.query({ url: '*://www.chess.com/*' }, (tabs) => {
            tabs.forEach(tab => {
                chrome.tabs.sendMessage(tab.id, { type: 'SET_HUMAN_FACTOR', factor: msg.factor }).catch(() => {});
            });
        });
        sendResponse({ success: true });
    } else if (msg.type === 'SET_SHOW_EVAL' && msg.show !== undefined) {
        currentShowEval = msg.show;
        chrome.storage.local.set({ showEval: msg.show });
        chrome.tabs.query({ url: '*://www.chess.com/*' }, (tabs) => {
            tabs.forEach(tab => {
                chrome.tabs.sendMessage(tab.id, { type: 'SET_SHOW_EVAL', show: msg.show }).catch(() => {});
            });
        });
        sendResponse({ success: true });
    } else if (msg.type === 'GET_STATUS') {
        sendResponse({ ready: true, mode: currentMode, elo: currentElo });
    }

    return true;
});
