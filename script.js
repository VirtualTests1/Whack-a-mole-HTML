/* --------------- 游戏状态管理 --------------- */
const GameState = {
  currentMode: null,
  currentLevel: 1,
  maxUnlockedLevel: 1,
  score: 0,
  time: 60,
  moleTime: 1000,
  isPlaying: false,
  isFrozen: false,
  doubleScoreActive: false,
  invincibleActive: false,
  doubleScoreTimer: null,
  invincibleTimer: null,
  freezeTimer: null,
  memorySequence: [],
  currentMemoryIndex: 0,
  powerUps: {
    time: 0,
    double: 0,
    freeze: 0,
    invincible: 0
  }
};

/* --------------- 关卡配置 --------------- */
const LevelConfig = {
  levels: [
    { level: 1, targetScore: 50, moleTime: 1200, specialMoleChance: 0.1, powerUpChance: 0.05, scene: 1 },
    { level: 2, targetScore: 80, moleTime: 1100, specialMoleChance: 0.15, powerUpChance: 0.08, scene: 2 },
    { level: 3, targetScore: 120, moleTime: 1000, specialMoleChance: 0.2, powerUpChance: 0.1, scene: 3 },
    { level: 4, targetScore: 160, moleTime: 900, specialMoleChance: 0.25, powerUpChance: 0.12, scene: 4 },
    { level: 5, targetScore: 200, moleTime: 800, specialMoleChance: 0.3, powerUpChance: 0.15, scene: 5 },
    { level: 6, targetScore: 250, moleTime: 750, specialMoleChance: 0.3, powerUpChance: 0.15, scene: 1 },
    { level: 7, targetScore: 300, moleTime: 700, specialMoleChance: 0.35, powerUpChance: 0.15, scene: 2 },
    { level: 8, targetScore: 350, moleTime: 650, specialMoleChance: 0.35, powerUpChance: 0.18, scene: 3 },
    { level: 9, targetScore: 400, moleTime: 600, specialMoleChance: 0.4, powerUpChance: 0.18, scene: 4 },
    { level: 10, targetScore: 500, moleTime: 500, specialMoleChance: 0.45, powerUpChance: 0.2, scene: 5 }
  ],
  
  getConfig(level) {
    const config = this.levels.find(l => l.level === level);
    return config || this.levels[0];
  }
};

/* --------------- 地鼠类型定义 --------------- */
const MoleTypes = {
  NORMAL: 'normal',
  GOLDEN: 'golden',
  BOMB: 'bomb',
  INVISIBLE: 'invisible',
  GIANT: 'giant'
};

const MoleConfig = {
  [MoleTypes.NORMAL]: {
    score: 1,
    className: 'normal-mole',
    durationMultiplier: 1,
    description: '普通地鼠'
  },
  [MoleTypes.GOLDEN]: {
    score: 5,
    className: 'golden-mole',
    durationMultiplier: 0.7,
    description: '黄金地鼠 (5分)'
  },
  [MoleTypes.BOMB]: {
    score: -3,
    timePenalty: -5,
    className: 'bomb-mole',
    durationMultiplier: 1.2,
    description: '炸弹地鼠 (扣3分, 减5秒)'
  },
  [MoleTypes.INVISIBLE]: {
    score: 3,
    className: 'invisible-mole',
    durationMultiplier: 0.5,
    description: '隐身地鼠 (3分)'
  },
  [MoleTypes.GIANT]: {
    score: 2,
    className: 'giant-mole',
    durationMultiplier: 1.5,
    rangeClick: true,
    description: '巨型地鼠 (2分, 范围点击)'
  }
};

/* --------------- 道具类型定义 --------------- */
const PowerUpTypes = {
  TIME: 'time',
  DOUBLE: 'double',
  FREEZE: 'freeze',
  INVINCIBLE: 'invincible'
};

const PowerUpConfig = {
  [PowerUpTypes.TIME]: {
    className: 'power-up-time',
    effect: '增加10秒时间',
    duration: 0
  },
  [PowerUpTypes.DOUBLE]: {
    className: 'power-up-double',
    effect: '双倍积分',
    duration: 10000
  },
  [PowerUpTypes.FREEZE]: {
    className: 'power-up-freeze',
    effect: '冰冻减速5秒',
    duration: 5000
  },
  [PowerUpTypes.INVINCIBLE]: {
    className: 'power-up-invincible',
    effect: '无敌锤5秒',
    duration: 5000
  }
};

/* --------------- DOM 元素 --------------- */
const ground = document.getElementById("ground");
const scoreElement = document.getElementById("score");
const timeElement = document.getElementById("time");
const modeSelection = document.getElementById("mode-selection");
const levelSelection = document.getElementById("level-selection");
const gameContainer = document.getElementById("game-container");
const gameOverModal = document.getElementById("game-over");
const memoryHint = document.getElementById("memory-hint");
const levelGrid = document.getElementById("level-grid");
const modeDisplay = document.getElementById("mode-display");
const levelDisplay = document.getElementById("level-display");
const targetScoreDisplay = document.getElementById("target-score-display");
const currentLevelElement = document.getElementById("current-level");
const targetScoreElement = document.getElementById("target-score");
const effectDisplay = document.getElementById("effect-display");
const memorySequenceDisplay = document.getElementById("memory-sequence-display");
const finalScoreElement = document.getElementById("final-score");
const gameOverTitle = document.getElementById("game-over-title");
const nextLevelButton = document.getElementById("next-level");

let place;
let showMoleTimer;
let playingTimeTimer;

/* --------------- 工具函数 --------------- */
function random(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function showEffect(text, duration = 1000) {
  effectDisplay.textContent = text;
  effectDisplay.classList.remove('hidden');
  setTimeout(() => {
    effectDisplay.classList.add('hidden');
  }, duration);
}

function showScorePopup(element, score, type = 'positive') {
  const popup = document.createElement('div');
  popup.className = `score-popup ${type}`;
  popup.textContent = score > 0 ? `+${score}` : score;
  
  const rect = element.getBoundingClientRect();
  popup.style.left = `${rect.left + rect.width / 2}px`;
  popup.style.top = `${rect.top}px`;
  
  document.body.appendChild(popup);
  
  setTimeout(() => {
    popup.remove();
  }, 1000);
}

/* --------------- UI 更新函数 --------------- */
function updateScore(newScore) {
  GameState.score = Math.max(0, newScore);
  scoreElement.textContent = GameState.score;
  
  if (GameState.currentMode === 'level') {
    const config = LevelConfig.getConfig(GameState.currentLevel);
    if (GameState.score >= config.targetScore) {
      levelComplete();
    }
  }
}

function updateTime(newTime) {
  GameState.time = Math.max(0, newTime);
  timeElement.textContent = GameState.time;
  
  if (GameState.time === 0 && GameState.currentMode !== 'level') {
    gameOver();
  }
}

function updatePowerUpDisplay() {
  const powerUpElements = document.querySelectorAll('.power-up');
  powerUpElements.forEach(el => {
    const type = el.dataset.power;
    const count = GameState.powerUps[type];
    el.querySelector('.power-count').textContent = count;
    
    if (count === 0) {
      el.classList.add('disabled');
    } else {
      el.classList.remove('disabled');
    }
  });
}

function setScene(sceneNum) {
  document.body.className = `flex scene-${sceneNum}`;
  if (GameState.isFrozen) {
    document.body.classList.add('frozen');
  }
}

/* --------------- 模式选择 --------------- */
function showModeSelection() {
  modeSelection.classList.remove('hidden');
  levelSelection.classList.add('hidden');
  gameContainer.classList.add('hidden');
  gameOverModal.classList.add('hidden');
  memoryHint.classList.add('hidden');
}

function showLevelSelection() {
  modeSelection.classList.add('hidden');
  levelSelection.classList.remove('hidden');
  gameContainer.classList.add('hidden');
  renderLevelButtons();
}

function showGameContainer() {
  modeSelection.classList.add('hidden');
  levelSelection.classList.add('hidden');
  gameOverModal.classList.add('hidden');
  memoryHint.classList.add('hidden');
  gameContainer.classList.remove('hidden');
}

function renderLevelButtons() {
  levelGrid.innerHTML = '';
  
  for (let i = 1; i <= 10; i++) {
    const button = document.createElement('button');
    button.className = 'level-btn';
    button.textContent = i;
    
    if (i > GameState.maxUnlockedLevel) {
      button.disabled = true;
      button.textContent = '🔒';
    }
    
    button.addEventListener('click', () => {
      if (i <= GameState.maxUnlockedLevel) {
        GameState.currentLevel = i;
        startGame('level');
      }
    });
    
    levelGrid.appendChild(button);
  }
}

/* --------------- 游戏核心逻辑 --------------- */
function createBoard() {
  ground.innerHTML = "";
  for (let i = 0; i < 16; i++) {
    ground.innerHTML += `<div class="place" data-index="${i}"></div>`;
  }
  place = document.getElementsByClassName("place");
  
  [...place].forEach(i => i.addEventListener("click", clickListener));
}

function clearAllMoles() {
  [...place].forEach(p => {
    p.className = 'place';
    p.style.backgroundImage = '';
    p.dataset.moleType = '';
    p.dataset.powerUpType = '';
  });
}

function getRandomMoleType() {
  let config;
  if (GameState.currentMode === 'level') {
    config = LevelConfig.getConfig(GameState.currentLevel);
  } else {
    config = { specialMoleChance: 0.2 };
  }
  
  if (Math.random() > config.specialMoleChance) {
    return MoleTypes.NORMAL;
  }
  
  const specialTypes = [MoleTypes.GOLDEN, MoleTypes.BOMB, MoleTypes.INVISIBLE, MoleTypes.GIANT];
  return specialTypes[Math.floor(Math.random() * specialTypes.length)];
}

function getRandomPowerUpType() {
  const types = [PowerUpTypes.TIME, PowerUpTypes.DOUBLE, PowerUpTypes.FREEZE, PowerUpTypes.INVINCIBLE];
  return types[Math.floor(Math.random() * types.length)];
}

function showMole() {
  if (!GameState.isPlaying || GameState.isFrozen) return;
  
  clearAllMoles();
  
  let config;
  if (GameState.currentMode === 'level') {
    config = LevelConfig.getConfig(GameState.currentLevel);
  } else {
    config = { powerUpChance: 0.1 };
  }
  
  const isPowerUp = Math.random() < config.powerUpChance;
  
  const selectedPlace = place[Math.floor(Math.random() * place.length)];
  
  if (isPowerUp) {
    const powerUpType = getRandomPowerUpType();
    const powerUpConfig = PowerUpConfig[powerUpType];
    selectedPlace.classList.add(powerUpConfig.className);
    selectedPlace.dataset.powerUpType = powerUpType;
  } else {
    const moleType = getRandomMoleType();
    const moleConfig = MoleConfig[moleType];
    selectedPlace.classList.add(moleConfig.className);
    selectedPlace.dataset.moleType = moleType;
  }
  
  let displayTime = GameState.moleTime;
  if (selectedPlace.dataset.moleType) {
    const moleConfig = MoleConfig[selectedPlace.dataset.moleType];
    displayTime *= moleConfig.durationMultiplier;
  }
  
  setTimeout(() => {
    if (selectedPlace.dataset.moleType || selectedPlace.dataset.powerUpType) {
      selectedPlace.className = 'place';
      selectedPlace.dataset.moleType = '';
      selectedPlace.dataset.powerUpType = '';
    }
  }, displayTime);
}

function clickListener(event) {
  const clickedPlace = event.target.closest('.place');
  if (!clickedPlace) return;
  
  if (GameState.currentMode === 'memory') {
    handleMemoryClick(clickedPlace);
    return;
  }
  
  const moleType = clickedPlace.dataset.moleType;
  const powerUpType = clickedPlace.dataset.powerUpType;
  
  if (moleType) {
    handleMoleClick(clickedPlace, moleType);
  } else if (powerUpType) {
    handlePowerUpPickup(clickedPlace, powerUpType);
  } else {
    handleMissClick(clickedPlace);
  }
}

function handleMoleClick(element, moleType) {
  const moleConfig = MoleConfig[moleType];
  let points = moleConfig.score;
  
  if (GameState.doubleScoreActive && points > 0) {
    points *= 2;
  }
  
  if (moleType === MoleTypes.BOMB) {
    showEffect('💥 炸弹!');
    updateScore(GameState.score + points);
    if (moleConfig.timePenalty) {
      updateTime(GameState.time + moleConfig.timePenalty);
    }
    showScorePopup(element, points, 'negative');
  } else {
    const scoreType = points > 0 ? (points > 1 ? 'bonus' : 'positive') : 'negative';
    showScorePopup(element, points, scoreType);
    updateScore(GameState.score + points);
    
    if (GameState.moleTime > 300) {
      GameState.moleTime -= 5;
    }
  }
  
  element.className = 'place';
  element.dataset.moleType = '';
}

function handlePowerUpPickup(element, powerUpType) {
  GameState.powerUps[powerUpType]++;
  updatePowerUpDisplay();
  
  const config = PowerUpConfig[powerUpType];
  showEffect(`获得 ${config.effect}!`);
  
  element.className = 'place';
  element.dataset.powerUpType = '';
}

function handleMissClick(element) {
  if (GameState.invincibleActive) {
    showEffect('🛡️ 无敌保护!');
    return;
  }
  
  if (GameState.currentMode === 'memory') {
    showEffect('❌ 顺序错误!');
    gameOver();
    return;
  }
  
  const points = -1;
  showScorePopup(element, points, 'negative');
  updateScore(GameState.score + points);
}

function playingTime() {
  if (GameState.isFrozen) return;
  
  updateTime(GameState.time - 1);
}

function gameOver() {
  GameState.isPlaying = false;
  clearInterval(showMoleTimer);
  clearInterval(playingTimeTimer);
  clearAllEffects();
  
  gameOverTitle.textContent = '游戏结束';
  finalScoreElement.textContent = `最终得分: ${GameState.score}`;
  nextLevelButton.classList.add('hidden');
  
  gameOverModal.classList.remove('hidden');
}

function levelComplete() {
  GameState.isPlaying = false;
  clearInterval(showMoleTimer);
  clearInterval(playingTimeTimer);
  clearAllEffects();
  
  if (GameState.currentLevel < 10) {
    GameState.maxUnlockedLevel = Math.max(GameState.maxUnlockedLevel, GameState.currentLevel + 1);
  }
  
  gameOverTitle.textContent = '🎉 关卡完成!';
  finalScoreElement.textContent = `得分: ${GameState.score}`;
  
  if (GameState.currentLevel < 10) {
    nextLevelButton.classList.remove('hidden');
  } else {
    nextLevelButton.classList.add('hidden');
  }
  
  gameOverModal.classList.remove('hidden');
}

function clearAllEffects() {
  GameState.isFrozen = false;
  GameState.doubleScoreActive = false;
  GameState.invincibleActive = false;
  
  if (GameState.freezeTimer) clearTimeout(GameState.freezeTimer);
  if (GameState.doubleScoreTimer) clearTimeout(GameState.doubleScoreTimer);
  if (GameState.invincibleTimer) clearTimeout(GameState.invincibleTimer);
  
  document.body.classList.remove('frozen');
  scoreElement.classList.remove('double-score');
  const scorePanel = document.getElementById('score-panel');
  if (scorePanel) scorePanel.classList.remove('invincible');
}

/* --------------- 道具系统 --------------- */
function usePowerUp(type) {
  if (GameState.powerUps[type] <= 0 || !GameState.isPlaying) return;
  
  GameState.powerUps[type]--;
  updatePowerUpDisplay();
  
  const config = PowerUpConfig[type];
  
  switch (type) {
    case PowerUpTypes.TIME:
      updateTime(GameState.time + 10);
      showEffect('⏰ +10秒!');
      break;
      
    case PowerUpTypes.DOUBLE:
      activateDoubleScore();
      break;
      
    case PowerUpTypes.FREEZE:
      activateFreeze();
      break;
      
    case PowerUpTypes.INVINCIBLE:
      activateInvincible();
      break;
  }
}

function activateDoubleScore() {
  GameState.doubleScoreActive = true;
  scoreElement.classList.add('double-score');
  showEffect('×2 双倍积分!');
  
  if (GameState.doubleScoreTimer) {
    clearTimeout(GameState.doubleScoreTimer);
  }
  
  GameState.doubleScoreTimer = setTimeout(() => {
    GameState.doubleScoreActive = false;
    scoreElement.classList.remove('double-score');
  }, 10000);
}

function activateFreeze() {
  GameState.isFrozen = true;
  document.body.classList.add('frozen');
  showEffect('❄️ 冰冻中!');
  
  if (GameState.freezeTimer) {
    clearTimeout(GameState.freezeTimer);
  }
  
  GameState.freezeTimer = setTimeout(() => {
    GameState.isFrozen = false;
    document.body.classList.remove('frozen');
  }, 5000);
}

function activateInvincible() {
  GameState.invincibleActive = true;
  const scorePanel = document.getElementById('score-panel');
  if (scorePanel) scorePanel.classList.add('invincible');
  showEffect('🛡️ 无敌保护!');
  
  if (GameState.invincibleTimer) {
    clearTimeout(GameState.invincibleTimer);
  }
  
  GameState.invincibleTimer = setTimeout(() => {
    GameState.invincibleActive = false;
    const scorePanelEnd = document.getElementById('score-panel');
    if (scorePanelEnd) scorePanelEnd.classList.remove('invincible');
  }, 5000);
}

/* --------------- 记忆模式 --------------- */
function generateMemorySequence(length = 5) {
  const sequence = [];
  for (let i = 0; i < length; i++) {
    sequence.push(random(0, 15));
  }
  return sequence;
}

async function showMemorySequence(sequence) {
  memorySequenceDisplay.innerHTML = '';
  
  for (let i = 0; i < sequence.length; i++) {
    const item = document.createElement('div');
    item.className = 'memory-item';
    item.textContent = sequence[i] + 1;
    memorySequenceDisplay.appendChild(item);
    
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  await new Promise(resolve => setTimeout(resolve, 2000));
}

async function playMemorySequence(sequence) {
  for (let i = 0; i < sequence.length; i++) {
    if (!GameState.isPlaying) break;
    
    const index = sequence[i];
    const molePlace = place[index];
    
    molePlace.classList.add('normal-mole');
    molePlace.dataset.moleType = MoleTypes.NORMAL;
    molePlace.dataset.memoryOrder = i;
    
    const items = memorySequenceDisplay.querySelectorAll('.memory-item');
    items[i]?.classList.add('highlight');
    
    await new Promise(resolve => setTimeout(resolve, 800));
    
    if (molePlace.classList.contains('normal-mole')) {
      molePlace.classList.remove('normal-mole');
      molePlace.dataset.moleType = '';
    }
    
    items[i]?.classList.remove('highlight');
    
    await new Promise(resolve => setTimeout(resolve, 300));
  }
}

async function startMemoryMode() {
  memoryHint.classList.add('hidden');
  showGameContainer();
  updatePowerUpDisplay();
  
  GameState.time = 60;
  timeElement.textContent = GameState.time;
  
  const level = Math.min(GameState.currentLevel, 10);
  const sequenceLength = 3 + level;
  
  GameState.memorySequence = generateMemorySequence(sequenceLength);
  GameState.currentMemoryIndex = 0;
  
  await showMemorySequence(GameState.memorySequence);
  
  if (playingTimeTimer) {
    clearInterval(playingTimeTimer);
  }
  playingTimeTimer = setInterval(playingTime, 1000);
  
  showEffect('开始!');
}

function handleMemoryClick(element) {
  if (!GameState.isPlaying) return;
  
  const clickedIndex = parseInt(element.dataset.index);
  const expectedPosition = GameState.memorySequence[GameState.currentMemoryIndex];
  
  if (clickedIndex === expectedPosition) {
    let points = 2;
    if (GameState.doubleScoreActive) points *= 2;
    
    element.classList.add('normal-mole');
    setTimeout(() => {
      element.classList.remove('normal-mole');
    }, 200);
    
    showScorePopup(element, points, 'positive');
    updateScore(GameState.score + points);
    
    GameState.currentMemoryIndex++;
    
    if (GameState.currentMemoryIndex >= GameState.memorySequence.length) {
      showEffect('🎉 完美!');
      
      setTimeout(() => {
        if (GameState.currentLevel < 10) {
          GameState.currentLevel++;
          startMemoryMode();
        } else {
          levelComplete();
        }
      }, 1500);
    }
  } else {
    if (!GameState.invincibleActive) {
      showEffect('❌ 顺序错误!');
      gameOver();
    } else {
      showEffect('🛡️ 无敌保护!');
    }
  }
}

/* --------------- 游戏启动 --------------- */
function startGame(mode) {
  GameState.currentMode = mode;
  GameState.isPlaying = true;
  GameState.score = 0;
  GameState.time = 60;
  GameState.currentMemoryIndex = 0;
  clearAllEffects();
  
  GameState.powerUps = {
    time: 0,
    double: 0,
    freeze: 0,
    invincible: 0
  };
  
  if (mode === 'level') {
    const config = LevelConfig.getConfig(GameState.currentLevel);
    GameState.moleTime = config.moleTime;
    setScene(config.scene);
    
    modeDisplay.textContent = '关卡模式';
    levelDisplay.classList.remove('hidden');
    targetScoreDisplay.classList.remove('hidden');
    currentLevelElement.textContent = GameState.currentLevel;
    targetScoreElement.textContent = config.targetScore;
    
    GameState.time = 999;
  } else if (mode === 'memory') {
    GameState.moleTime = 1000;
    setScene(1);
    
    modeDisplay.textContent = '记忆模式';
    levelDisplay.classList.remove('hidden');
    targetScoreDisplay.classList.add('hidden');
    currentLevelElement.textContent = GameState.currentLevel;
    
    createBoard();
    gameOverModal.classList.add('hidden');
    modeSelection.classList.add('hidden');
    levelSelection.classList.add('hidden');
    gameContainer.classList.add('hidden');
    memoryHint.classList.remove('hidden');
    
    return;
  } else {
    GameState.moleTime = 1000;
    setScene(1);
    
    modeDisplay.textContent = '经典模式';
    levelDisplay.classList.add('hidden');
    targetScoreDisplay.classList.add('hidden');
  }
  
  createBoard();
  showGameContainer();
  updatePowerUpDisplay();
  
  scoreElement.textContent = GameState.score;
  timeElement.textContent = GameState.time;
  
  showMoleTimer = setInterval(showMole, GameState.moleTime + 200);
  playingTimeTimer = setInterval(playingTime, 1000);
}

function reinitaializedGame() {
  GameState.isPlaying = false;
  clearInterval(showMoleTimer);
  clearInterval(playingTimeTimer);
  clearAllEffects();
  
  startGame(GameState.currentMode || 'classic');
}

/* --------------- 事件监听器 --------------- */
document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.mode;
    
    if (mode === 'level') {
      GameState.currentLevel = 1;
      showLevelSelection();
    } else if (mode === 'memory') {
      GameState.currentLevel = 1;
      startGame('memory');
    } else {
      startGame('classic');
    }
  });
});

document.getElementById('back-to-mode').addEventListener('click', showModeSelection);

document.getElementById('back-to-menu').addEventListener('click', () => {
  GameState.isPlaying = false;
  clearInterval(showMoleTimer);
  clearInterval(playingTimeTimer);
  clearAllEffects();
  showModeSelection();
});

document.getElementById('restart').addEventListener('click', reinitaializedGame);
document.getElementById('restart-game').addEventListener('click', reinitaializedGame);

document.getElementById('next-level').addEventListener('click', () => {
  if (GameState.currentLevel < 10) {
    GameState.currentLevel++;
    gameOverModal.classList.add('hidden');
    startGame('level');
  }
});

document.getElementById('back-to-main').addEventListener('click', showModeSelection);

document.getElementById('start-memory-game').addEventListener('click', startMemoryMode);

document.querySelectorAll('.power-up').forEach(el => {
  el.addEventListener('click', () => {
    const type = el.dataset.power;
    usePowerUp(type);
  });
});

document.addEventListener('click', (e) => {
  if (GameState.currentMode === 'memory' && GameState.isPlaying) {
    const place = e.target.closest('.place');
    if (place && place.dataset.moleType) {
      handleMemoryClick(place, GameState.currentMemoryIndex);
    }
  }
});

/* --------------- 初始化 --------------- */
function loadGameProgress() {
  const saved = localStorage.getItem('whackAMoleProgress');
  if (saved) {
    const data = JSON.parse(saved);
    GameState.maxUnlockedLevel = data.maxUnlockedLevel || 1;
  }
}

function saveGameProgress() {
  localStorage.setItem('whackAMoleProgress', JSON.stringify({
    maxUnlockedLevel: GameState.maxUnlockedLevel
  }));
}

const originalLevelComplete = levelComplete;
levelComplete = function() {
  saveGameProgress();
  originalLevelComplete();
};

loadGameProgress();
showModeSelection();
