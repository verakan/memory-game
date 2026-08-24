const LEVELS = {
    easy: {
        pairs: 6,
        cols: 4,
        label: 'Лёгкий',
        showTime: 1500,
        cardSize: 'large'
    },
    medium: {
        pairs: 8,
        cols: 4,
        label: 'Средний',
        showTime: 1000,
        cardSize: 'medium'
    },
    hard: {
        pairs: 10,
        cols: 5,
        label: 'Сложный',
        showTime: 700,
        cardSize: 'small'
    }
};

const SYMBOLS = [
    '★', '♦', '♣', '♥', '♠', '▲', '▼', '◄', '►',
    '◆', '●', '○', '■', '□', '⬟', '⬡', '⚡', '❄',
    '☀', '☁', '☂', '✪', '✯', '✧', '✦', '⬠'
];

// ===== DOM =====
const grid = document.getElementById('game-grid');
const pairsSpan = document.getElementById('pairs-matched');
const movesSpan = document.getElementById('moves-count');
const timerSpan = document.getElementById('timer-display');
const statusEl = document.getElementById('status-message');
const resetBtn = document.getElementById('reset-btn');
const levelBtns = document.querySelectorAll('.level-btn');
const modal = document.getElementById('victory-modal');
const finalMoves = document.getElementById('final-moves');
const finalTime = document.getElementById('final-time');
const finalLevel = document.getElementById('final-level');
const playAgainBtn = document.getElementById('play-again-btn');

// Правила
const rulesBtn = document.getElementById('rules-btn');
const rulesPanel = document.getElementById('rules-panel');
const closeRulesBtn = document.getElementById('close-rules-btn');

let currentLevel = 'easy';
let cards = [];
let cardElements = [];
let firstCard = null;
let secondCard = null;
let matchedPairs = 0;
let moves = 0;
let isLocked = false;
let isGameReady = false;
let isGameFinished = false;
let timerInterval = null;
let timeoutId = null;
let seconds = 0;

// таймер
function startTimer() {
    if (timerInterval) return;
    seconds = 0;
    timerInterval = setInterval(() => {
        seconds++;
        updateTimerDisplay();
    }, 1000);
}

function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
}

function resetTimer() {
    stopTimer();
    seconds = 0;
    updateTimerDisplay();
}

function updateTimerDisplay() {
    const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
    const secs = String(seconds % 60).padStart(2, '0');
    timerSpan.textContent = `${mins}:${secs}`;
}

function getTimeString() {
    const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
    const secs = String(seconds % 60).padStart(2, '0');
    return `${mins}:${secs}`;
}

function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function updateStats() {
    const level = LEVELS[currentLevel];
    pairsSpan.textContent = `${matchedPairs}/${level.pairs}`;
    movesSpan.textContent = moves;
}

function setStatus(text, isGood = true) {
    statusEl.textContent = text;
    statusEl.style.color = isGood ? 'white' : '#fca5a5';
}

function checkWin() {
    const level = LEVELS[currentLevel];
    if (matchedPairs === level.pairs) {
        isGameFinished = true;
        stopTimer();
        setTimeout(() => showVictoryModal(), 500);
        return true;
    }
    return false;
}

function compareCards() {
    if (firstCard === null || secondCard === null) return;
    
    const card1 = cards[firstCard];
    const card2 = cards[secondCard];
    const el1 = cardElements[firstCard];
    const el2 = cardElements[secondCard];
    
    isLocked = true;
    grid.classList.add('blocked');
    
    if (card1.symbol === card2.symbol) {
        card1.matched = true;
        card2.matched = true;
        el1.classList.add('matched');
        el1.classList.remove('hidden');
        el2.classList.add('matched');
        el2.classList.remove('hidden');
        
        matchedPairs++;
        moves++;
        updateStats();
        setStatus('Найдена пара! (' + matchedPairs + '/' + LEVELS[currentLevel].pairs + ')', true);
        
        firstCard = null;
        secondCard = null;
        isLocked = false;
        grid.classList.remove('blocked');
        checkWin();
    } else {
        moves++;
        updateStats();
        setStatus('Не совпали...', false);
        
        timeoutId = setTimeout(() => {
            if (!card1.matched) el1.classList.add('hidden');
            if (!card2.matched) el2.classList.add('hidden');
            firstCard = null;
            secondCard = null;
            isLocked = false;
            grid.classList.remove('blocked');
            setStatus('Играй дальше', true);
            timeoutId = null;
        }, 700);
    }
}

function handleCardClick(index) {
    if (isLocked || !isGameReady || isGameFinished) return;
    
    const card = cards[index];
    const el = cardElements[index];
    
    if (card.matched) return;
    if (!el.classList.contains('hidden')) return;
    
    el.classList.remove('hidden');
    
    if (firstCard === null) {
        firstCard = index;
        setStatus('Выбрана первая карта', true);
        if (moves === 0) startTimer();
        return;
    }
    
    if (secondCard === null && firstCard !== index) {
        secondCard = index;
        setStatus('Сравниваем...', true);
        compareCards();
    }
}

function initGame(level = currentLevel, showImmediately = false) {
    if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
    }
    stopTimer();
    resetTimer();
    
    firstCard = null;
    secondCard = null;
    matchedPairs = 0;
    moves = 0;
    isLocked = true;
    isGameReady = false;
    isGameFinished = false;
    grid.classList.add('blocked');
    
    const levelConfig = LEVELS[level];
    
    const deck = [];
    const usedSymbols = SYMBOLS.slice(0, levelConfig.pairs);
    for (let i = 0; i < levelConfig.pairs; i++) {
        const symbol = usedSymbols[i % usedSymbols.length];
        deck.push({ id: i * 2, symbol, matched: false });
        deck.push({ id: i * 2 + 1, symbol, matched: false });
    }
    shuffleArray(deck);
    
    cards = deck.map((item, idx) => ({ ...item, index: idx }));
    
    grid.style.gridTemplateColumns = 'repeat(' + levelConfig.cols + ', 1fr)';
    grid.innerHTML = '';
    cardElements = [];
    
    cards.forEach((card, idx) => {
        const div = document.createElement('div');
        div.className = 'card hidden ' + levelConfig.cardSize;
        div.textContent = card.symbol;
        div.dataset.index = idx;
        div.addEventListener('click', function() {
            handleCardClick(idx);
        });
        grid.appendChild(div);
        cardElements.push(div);
    });
    
    updateStats();
    
    if (showImmediately) {
        setStatus('Найди пару!', true);
        isLocked = false;
        isGameReady = true;
        grid.classList.remove('blocked');
        cardElements.forEach((el, i) => {
            el.style.animationDelay = (i * 30) + 'ms';
            el.classList.add('appear');
        });
    } else {
        setStatus('Запоминай карты! (' + levelConfig.showTime/1000 + 'с)', true);
        cardElements.forEach(el => el.classList.remove('hidden'));
        
        timeoutId = setTimeout(function() {
            cardElements.forEach((el, idx) => {
                if (!cards[idx].matched) el.classList.add('hidden');
            });
            isLocked = false;
            isGameReady = true;
            grid.classList.remove('blocked');
            setStatus('Найди пару!', true);
            cardElements.forEach((el, i) => {
                el.style.animationDelay = (i * 20) + 'ms';
                el.classList.add('appear');
            });
            timeoutId = null;
        }, levelConfig.showTime);
    }
}

function showVictoryModal() {
    finalMoves.textContent = moves;
    finalTime.textContent = getTimeString();
    finalLevel.textContent = LEVELS[currentLevel].label;
    modal.classList.add('show');
}

function hideVictoryModal() {
    modal.classList.remove('show');
}

function showRules() {
    rulesPanel.classList.add('show');
    document.body.style.overflow = 'hidden';
}

function hideRules() {
    rulesPanel.classList.remove('show');
    document.body.style.overflow = '';
}

rulesBtn.addEventListener('click', showRules);
closeRulesBtn.addEventListener('click', hideRules);
rulesPanel.addEventListener('click', function(e) {
    if (e.target === rulesPanel) hideRules();
});

levelBtns.forEach(function(btn) {
    btn.addEventListener('click', function() {
        const level = btn.dataset.level;
        if (level === currentLevel) return;
        levelBtns.forEach(function(b) {
            b.classList.remove('active');
        });
        btn.classList.add('active');
        currentLevel = level;
        hideVictoryModal();
        initGame(level, true);
    });
});

resetBtn.addEventListener('click', function() {
    hideVictoryModal();
    if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
    }
    initGame(currentLevel, false);
});

playAgainBtn.addEventListener('click', function() {
    hideVictoryModal();
    if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
    }
    initGame(currentLevel, false);
});

modal.addEventListener('click', function(e) {
    if (e.target === modal) hideVictoryModal();
});

initGame('easy', false);

setTimeout(function() {
    showRules();
}, 500);