window.LozzaState = {
    engineWorker: null,
    engineReady: false,
    lozzaEngineCode: null,

    currentFen: '',
    previousFen: '',
    arrows: [],
    pendingArrows: [],
    forceRedraw: false,

    mode: 'medium',
    humanFactor: 50,
    currentElo: 1500,
    showEvalBar: true,
    arrowColor: '#4ade80',
    arrowStyle: 'arrow',
    analyzing: false,

    boardElement: null,
    boardCache: null,
    playerColor: null,
    myTurnColor: null,
    currentTurnFromFen: null,

    monitorInterval: null,
    boardObserver: null,

    currentBestMoves: {},
    multiPV: 3,
    multiPVEnabled: true,

    combatMode: false,
    queueMode: false,
    moveQueue: [],

    castleWhiteKingMoved: false,
    castleBlackKingMoved: false,
    castleWhiteRookAMoved: false,
    castleWhiteRookHMoved: false,
    castleBlackRookAMoved: false,
    castleBlackRookHMoved: false
};
