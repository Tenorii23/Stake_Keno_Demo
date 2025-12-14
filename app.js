// Keno Configuration
const CONFIG = {
  defaultBet: 1.0,
  startingBalance: 200.0,
  maxHistoryPoints: 60,
  houseEdge: 0.05,
  minBet: 0.1,
  maxBet: 10000.0,
  minNumbers: 1,
  maxNumbers: 10,
  numbersToDraw: 10,
  totalNumbers: 40,
  payoutTable: {
    1: { // 1 number selected
      0: 0.00,
      1: 3.20
    },
    2: { // 2 numbers selected
      0: 0.00,
      1: 1.00,
      2: 9.00
    },
    3: { // 3 numbers selected
      0: 0.00,
      1: 0.00,
      2: 2.00,
      3: 16.00
    },
    4: { // 4 numbers selected
      0: 0.00,
      1: 0.00,
      2: 1.00,
      3: 4.00,
      4: 48.00
    },
    5: { // 5 numbers selected
      0: 0.00,
      1: 0.00,
      2: 0.00,
      3: 2.00,
      4: 8.00,
      5: 120.00
    },
    6: { // 6 numbers selected
      0: 0.00,
      1: 0.00,
      2: 0.00,
      3: 1.00,
      4: 6.00,
      5: 30.00,
      6: 600.00
    },
    7: { // 7 numbers selected
      0: 0.00,
      1: 0.00,
      2: 0.00,
      3: 0.00,
      4: 4.00,
      5: 12.00,
      6: 60.00,
      7: 1200.00
    },
    8: { // 8 numbers selected
      0: 0.00,
      1: 0.00,
      2: 0.00,
      3: 0.00,
      4: 1.00,
      5: 8.00,
      6: 40.00,
      7: 200.00,
      8: 5000.00
    },
    9: { // 9 numbers selected
      0: 0.00,
      1: 0.00,
      2: 0.00,
      3: 0.00,
      4: 1.00,
      5: 4.00,
      6: 20.00,
      7: 100.00,
      8: 500.00,
      9: 10000.00
    },
    10: { // 10 numbers selected
      0: 0.00,
      1: 0.00,
      2: 0.00,
      3: 0.00,
      4: 0.00,
      5: 2.00,
      6: 10.00,
      7: 50.00,
      8: 300.00,
      9: 1500.00,
      10: 10000.00
    }
  }
};

// Speed Settings
const SPEED_SETTINGS = {
  NORMAL: 400,
  FAST: 200,
  TURBO: 100
};

// State Management
let state = {
  balance: CONFIG.startingBalance,
  betAmount: CONFIG.defaultBet,
  selectedNumbers: new Set(),
  drawnNumbers: [],
  isDrawing: false,
  drawInterval: null,
  stats: {
    profit: 0,
    wagered: 0,
    wins: 0,
    losses: 0,
    history: [],
    highestMultiplier: 0,
    totalRounds: 0,
    bestWinStreak: 0,
    currentStreak: 0,
    biggestWin: 0,
    biggestLoss: 0,
    totalNumbersHit: 0,
    sessionStartTime: Date.now()
  },
  recentResults: []
};

let currentSpeed = SPEED_SETTINGS.NORMAL;
let soundEnabled = true;

// DOM Elements
let balanceAmountEl, betInput, betPreview, numbersCountEl, payoutTableBody, betBtn;
let resultAmountEl, recentResultsEl, autoInfo, tabButtons, betActionButtons;
let kenoGrid, clearNumbersBtn, quickPick3Btn, quickPick5Btn, quickPick7Btn;
let drawnNumbersEl, drawnCountEl, hitCountEl, selectedCountEl, winAmountEl;
let addBtn, addPopup, addQuickButtons, addCustomInput, addCustomBtn;
let statsPanel, statsClose, statsOpen, statsRefresh, statsProfit, statsWagered;
let statsWins, statsLosses, statsChartCanvas, statsChartCtx;
let menuBtn, menuPanel, notificationContainer;

// Utility Functions
function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function formatMoney(v) {
  return Number(v).toFixed(2);
}

function formatMult(v) {
  return Number(v).toFixed(2) + "×";
}

function showNotification(message, type = "info", duration = 4000) {
  const notification = document.createElement("div");
  notification.className = `notification notification-${type}`;
  notification.innerHTML = `
    <div class="notification-icon">${getNotificationIcon(type)}</div>
    <div class="notification-content">${message}</div>
    <button class="notification-close">&times;</button>
  `;
  notificationContainer.appendChild(notification);

  setTimeout(() => notification.classList.add("show"), 10);

  notification.querySelector(".notification-close").addEventListener("click", () => {
    notification.classList.remove("show");
    setTimeout(() => notification.remove(), 300);
  });

  setTimeout(() => {
    if (notification.parentNode) {
      notification.classList.remove("show");
      setTimeout(() => notification.remove(), 300);
    }
  }, duration);
}

function getNotificationIcon(type) {
  switch (type) {
    case "success": return "✓";
    case "warning": return "⚠";
    case "error": return "✕";
    default: return "ℹ";
  }
}

// Keno Game Logic
function createKenoGrid() {
  kenoGrid.innerHTML = "";
  for (let i = 1; i <= CONFIG.totalNumbers; i++) {
    const numberEl = document.createElement("div");
    numberEl.className = "keno-number";
    numberEl.textContent = i;
    numberEl.dataset.number = i;
    
    numberEl.addEventListener("click", () => {
      toggleNumberSelection(i, numberEl);
    });
    
    kenoGrid.appendChild(numberEl);
  }
}

function updatePayoutTable() {
  const selectedCount = state.selectedNumbers.size;
  const bet = state.betAmount;
  
  payoutTableBody.innerHTML = "";
  
  if (selectedCount === 0) {
    for (let i = 0; i <= 10; i++) {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${i}×</td>
        <td>0.00×</td>
        <td>$0.00</td>
      `;
      payoutTableBody.appendChild(row);
    }
    return;
  }
  
  const payoutTable = CONFIG.payoutTable[selectedCount];
  if (!payoutTable) return;
  
  for (let hits = 0; hits <= selectedCount; hits++) {
    const multiplier = payoutTable[hits] || 0;
    const winAmount = bet * multiplier;
    
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${hits}×</td>
      <td>${formatMult(multiplier)}</td>
      <td>$${formatMoney(winAmount)}</td>
    `;
    
    if (multiplier > 0) {
      row.style.fontWeight = "600";
    }
    
    payoutTableBody.appendChild(row);
  }
  
  // Fill remaining rows
  for (let hits = selectedCount + 1; hits <= 10; hits++) {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${hits}×</td>
      <td>—</td>
      <td>—</td>
    `;
    row.style.opacity = "0.5";
    payoutTableBody.appendChild(row);
  }
}

function toggleNumberSelection(number, element = null) {
  if (state.isDrawing) return;
  
  if (state.selectedNumbers.has(number)) {
    state.selectedNumbers.delete(number);
    if (element) {
      element.classList.remove("selected");
      element.style.color = "#FFFFFF"; // Reset to white
    }
  } else {
    if (state.selectedNumbers.size >= CONFIG.maxNumbers) {
      showNotification(`Maximum ${CONFIG.maxNumbers} numbers can be selected`, "warning");
      return;
    }
    state.selectedNumbers.add(number);
    if (element) {
      element.classList.add("selected");
      element.style.color = "#FFFFFF"; // White text on purple
    }
  }
  
  updateNumbersCount();
  updatePayoutTable();
}

function updateNumbersCount() {
  const count = state.selectedNumbers.size;
  numbersCountEl.textContent = count;
  selectedCountEl.textContent = count;
  
  if (count === 0) {
    betBtn.disabled = true;
    betBtn.innerHTML = '<i class="fas fa-hand-pointer"></i><span>Select Numbers</span>';
  } else {
    betBtn.disabled = false;
    betBtn.innerHTML = '<i class="fas fa-play"></i><span>Play Keno</span>';
  }
}

function calculateMultiplier(selectedCount, hitCount) {
  if (selectedCount === 0 || hitCount === 0) return 0;
  
  const payoutTable = CONFIG.payoutTable[selectedCount];
  if (!payoutTable) return 0;
  
  return payoutTable[hitCount] || 0;
}

function drawNumbersOneByOne() {
  state.isDrawing = true;
  state.drawnNumbers = [];
  drawnNumbersEl.innerHTML = "";
  drawnCountEl.textContent = "0";
  
  // Reset all numbers - keep selected numbers purple
  document.querySelectorAll(".keno-number").forEach(el => {
    el.classList.remove("drawn", "revealing");
    if (el.classList.contains("selected")) {
      el.style.color = "#FFFFFF"; // White text on purple
    } else {
      el.style.color = "#FFFFFF"; // Always white text
    }
  });
  
  // Create array of all numbers
  const allNumbers = Array.from({length: CONFIG.totalNumbers}, (_, i) => i + 1);
  let drawIndex = 0;
  
  // Clear any existing interval
  if (state.drawInterval) {
    clearInterval(state.drawInterval);
  }
  
  state.drawInterval = setInterval(() => {
    if (drawIndex >= CONFIG.numbersToDraw) {
      clearInterval(state.drawInterval);
      setTimeout(() => {
        state.isDrawing = false;
        calculateAndDisplayResult();
      }, 500);
      return;
    }
    
    const randomIndex = Math.floor(Math.random() * allNumbers.length);
    const drawnNumber = allNumbers.splice(randomIndex, 1)[0];
    state.drawnNumbers.push(drawnNumber);
    
    const isHit = state.selectedNumbers.has(drawnNumber);
    revealNumber(drawnNumber, isHit);
    
    drawIndex++;
  }, currentSpeed);
}

function revealNumber(number, isHit) {
  const numberEl = document.querySelector(`.keno-number[data-number="${number}"]`);
  if (!numberEl) return;
  
  numberEl.classList.add("revealing");
  
  setTimeout(() => {
    numberEl.classList.remove("revealing");
    numberEl.classList.add("drawn");
    
    if (isHit) {
      numberEl.classList.add("selected");
      numberEl.style.color = "#000000"; // Black text on yellow
    } else {
      numberEl.style.color = "#FFFFFF"; // White text on red
    }
    
    // Add to drawn numbers display
    const drawnEl = document.createElement("div");
    drawnEl.className = `keno-drawn-number ${isHit ? 'hit' : ''}`;
    drawnEl.textContent = number;
    drawnNumbersEl.appendChild(drawnEl);
    
    // Update counter
    const currentCount = state.drawnNumbers.length;
    drawnCountEl.textContent = currentCount;
    
    // Update win amount if this was a hit
    if (isHit) {
      updateCurrentWin();
    }
  }, 200);
}

function updateCurrentWin() {
  const hits = state.drawnNumbers.filter(num => state.selectedNumbers.has(num)).length;
  const selectedCount = state.selectedNumbers.size;
  
  if (hits === 0) {
    winAmountEl.textContent = "$0.00";
    return;
  }
  
  const multiplier = calculateMultiplier(selectedCount, hits);
  const currentWin = state.betAmount * multiplier;
  
  winAmountEl.textContent = `$${formatMoney(currentWin)}`;
  hitCountEl.textContent = hits;
}

function calculateAndDisplayResult() {
  const selectedCount = state.selectedNumbers.size;
  if (selectedCount === 0) return;
  
  const hits = state.drawnNumbers.filter(num => state.selectedNumbers.has(num)).length;
  const multiplier = calculateMultiplier(selectedCount, hits);
  const winAmount = state.betAmount * multiplier;
  const didWin = multiplier > 0;
  
  if (didWin) {
    const profit = winAmount - state.betAmount;
    
    state.stats.wins += 1;
    state.stats.profit += profit;
    state.stats.currentStreak += 1;
    state.stats.totalNumbersHit += hits;
    
    if (state.stats.currentStreak > state.stats.bestWinStreak) {
      state.stats.bestWinStreak = state.stats.currentStreak;
    }
    
    if (profit > state.stats.biggestWin) {
      state.stats.biggestWin = profit;
    }
    
    if (multiplier > state.stats.highestMultiplier) {
      state.stats.highestMultiplier = multiplier;
    }
    
    // Add balance
    state.balance += winAmount;
    
    showNotification(
      `🎉 Hit ${hits}/${selectedCount} numbers! Won ${formatMult(multiplier)} = +$${formatMoney(profit)}`,
      "success",
      6000
    );
    
    resultAmountEl.textContent = `+$${formatMoney(profit)}`;
    resultAmountEl.style.color = "#00C74D";
  } else {
    state.stats.losses += 1;
    state.stats.profit -= state.betAmount;
    state.stats.currentStreak = 0;
    
    if (state.betAmount > state.stats.biggestLoss) {
      state.stats.biggestLoss = state.betAmount;
    }
    
    showNotification(
      `❌ Hit ${hits}/${selectedCount} numbers. No win this round.`,
      "error",
      5000
    );
    
    resultAmountEl.textContent = `-$${formatMoney(state.betAmount)}`;
    resultAmountEl.style.color = "#FF4141";
  }
  
  // Add to recent results
  const resultText = `${hits}/${selectedCount}`;
  state.recentResults.unshift({
    text: resultText,
    hits: hits,
    selected: selectedCount,
    multiplier: multiplier,
    win: didWin
  });
  
  if (state.recentResults.length > 8) {
    state.recentResults.pop();
  }
  
  // Update stats
  pushProfitHistory();
  updateBalanceUI();
  updateStatsUI();
  updateAdvancedStats();
  drawStatsChart();
  updateRecentResults();
}

function playRound() {
  const bet = parseFloat(state.betAmount);
  
  if (state.isDrawing) {
    showNotification("Please wait for current round to finish", "warning");
    return;
  }
  
  if (isNaN(bet) || bet < CONFIG.minBet) {
    showNotification(`Minimum bet is $${CONFIG.minBet}`, "warning");
    return;
  }
  
  if (bet > state.balance) {
    showNotification("Insufficient balance", "error");
    return;
  }
  
  const selectedCount = state.selectedNumbers.size;
  if (selectedCount < CONFIG.minNumbers) {
    showNotification(`Select at least ${CONFIG.minNumbers} number(s)`, "warning");
    return;
  }
  
  // Deduct bet
  state.balance -= bet;
  state.stats.wagered += bet;
  state.stats.totalRounds += 1;
  
  // Reset win display
  winAmountEl.textContent = "$0.00";
  hitCountEl.textContent = "0";
  
  // Start drawing numbers
  drawNumbersOneByOne();
}

// UI Updates
function updateBalanceUI() {
  balanceAmountEl.textContent = formatMoney(state.balance);
}

function updateRecentResults() {
  recentResultsEl.innerHTML = "";
  state.recentResults.forEach(result => {
    const el = document.createElement("div");
    el.className = "recent-value";
    el.textContent = result.text;
    el.style.color = result.win ? "#00C74D" : "#FF4141";
    recentResultsEl.appendChild(el);
  });
}

// Stats Functions
function pushProfitHistory() {
  state.stats.history.push(state.stats.profit);
  if (state.stats.history.length > CONFIG.maxHistoryPoints) {
    state.stats.history.shift();
  }
}

function updateStatsUI() {
  statsProfit.textContent = "$" + formatMoney(state.stats.profit);
  statsProfit.classList.toggle("positive", state.stats.profit >= 0);
  statsProfit.classList.toggle("negative", state.stats.profit < 0);
  
  statsWagered.textContent = "$" + formatMoney(state.stats.wagered);
  statsWins.textContent = state.stats.wins.toString();
  statsLosses.textContent = state.stats.losses.toString();
}

function resetStats() {
  state.stats = {
    profit: 0,
    wagered: 0,
    wins: 0,
    losses: 0,
    history: [],
    highestMultiplier: 0,
    totalRounds: 0,
    bestWinStreak: 0,
    currentStreak: 0,
    biggestWin: 0,
    biggestLoss: 0,
    totalNumbersHit: 0,
    sessionStartTime: Date.now()
  };
}

function drawStatsChart() {
  const dpr = window.devicePixelRatio || 1;
  const container = statsChartCanvas.parentElement;
  const w = container.clientWidth;
  const h = container.clientHeight;
  
  statsChartCanvas.style.width = w + "px";
  statsChartCanvas.style.height = h + "px";
  statsChartCanvas.width = Math.floor(w * dpr);
  statsChartCanvas.height = Math.floor(h * dpr);
  
  statsChartCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  statsChartCtx.clearRect(0, 0, w, h);
  
  const values = state.stats.history;
  if (!values.length) {
    statsChartCtx.fillStyle = "#A7B3C3";
    statsChartCtx.font = "12px system-ui";
    statsChartCtx.textAlign = "center";
    statsChartCtx.fillText("No rounds yet", w / 2, h / 2);
    return;
  }
  
  const minVal = Math.min(0, ...values);
  const maxVal = Math.max(0, ...values);
  const range = maxVal - minVal || 1;
  
  const pad = 16;
  const usableW = w - pad * 2;
  const usableH = h - pad * 2;
  
  const zeroY = pad + (1 - (0 - minVal) / range) * usableH;
  
  // Zero line
  statsChartCtx.beginPath();
  statsChartCtx.moveTo(pad, zeroY);
  statsChartCtx.lineTo(pad + usableW, zeroY);
  statsChartCtx.strokeStyle = "rgba(167, 179, 195, 0.45)";
  statsChartCtx.lineWidth = 1;
  statsChartCtx.setLineDash([4, 3]);
  statsChartCtx.stroke();
  statsChartCtx.setLineDash([]);
  
  // Profit line
  statsChartCtx.beginPath();
  values.forEach((v, i) => {
    const x = pad + (i / Math.max(values.length - 1, 1)) * usableW;
    const y = pad + (1 - (v - minVal) / range) * usableH;
    if (i === 0) statsChartCtx.moveTo(x, y);
    else statsChartCtx.lineTo(x, y);
  });
  
  const lastVal = values[values.length - 1];
  const up = lastVal >= 0;
  
  statsChartCtx.strokeStyle = up ? "#00C74D" : "#FF4141";
  statsChartCtx.lineWidth = 2;
  statsChartCtx.stroke();
}

function updateAdvancedStats() {
  const totalGames = state.stats.wins + state.stats.losses;
  const winRate = totalGames > 0 ? (state.stats.wins / totalGames) * 100 : 0;
  const avgHitRate = totalGames > 0 ? (state.stats.totalNumbersHit / totalGames) : 0;
  
  const sessionTime = Date.now() - state.stats.sessionStartTime;
  const hours = Math.floor(sessionTime / (1000 * 60 * 60));
  const minutes = Math.floor((sessionTime % (1000 * 60 * 60)) / (1000 * 60));
  
  const avgBet = totalGames > 0 ? state.stats.wagered / totalGames : 0;
  
  const statsAdvanced = document.querySelector(".stats-advanced");
  if (statsAdvanced) {
    statsAdvanced.innerHTML = `
      <div class="stats-advanced-grid">
        <div class="stats-advanced-card">
          <div class="stats-advanced-label">Win Rate</div>
          <div class="stats-advanced-value">${winRate.toFixed(1)}%</div>
          <div class="stats-advanced-sub">${state.stats.wins}W : ${state.stats.losses}L</div>
        </div>
        <div class="stats-advanced-card">
          <div class="stats-advanced-label">Highest Multiplier</div>
          <div class="stats-advanced-value">${formatMult(state.stats.highestMultiplier)}</div>
          <div class="stats-advanced-sub">Best Streak: ${state.stats.bestWinStreak}</div>
        </div>
        <div class="stats-advanced-card">
          <div class="stats-advanced-label">Biggest Win</div>
          <div class="stats-advanced-value positive">+$${formatMoney(state.stats.biggestWin)}</div>
          <div class="stats-advanced-sub">Biggest Loss: -$${formatMoney(state.stats.biggestLoss)}</div>
        </div>
        <div class="stats-advanced-card">
          <div class="stats-advanced-label">Avg Numbers Hit</div>
          <div class="stats-advanced-value">${avgHitRate.toFixed(1)}</div>
          <div class="stats-advanced-sub">Rounds: ${state.stats.totalRounds}</div>
        </div>
        <div class="stats-advanced-card">
          <div class="stats-advanced-label">Current Streak</div>
          <div class="stats-advanced-value ${state.stats.currentStreak > 0 ? "positive" : "negative"}">${state.stats.currentStreak}</div>
          <div class="stats-advanced-sub">Profit: $${formatMoney(state.stats.profit)}</div>
        </div>
        <div class="stats-advanced-card">
          <div class="stats-advanced-label">Session Time</div>
          <div class="stats-advanced-value">${hours}h ${minutes}m</div>
          <div class="stats-advanced-sub">Wagered: $${formatMoney(state.stats.wagered)}</div>
        </div>
      </div>
    `;
  }
}

// Event Handlers
function attachEvents() {
  // Bet amount input
  betInput.addEventListener("input", () => {
    const v = parseFloat(betInput.value);
    if (isNaN(v) || v < CONFIG.minBet) {
      state.betAmount = CONFIG.minBet;
      betInput.value = CONFIG.minBet.toFixed(2);
    } else if (v > state.balance) {
      state.betAmount = Math.min(state.balance, CONFIG.maxBet);
      betInput.value = formatMoney(state.betAmount);
      showNotification(`Bet cannot exceed balance of $${formatMoney(state.balance)}`, "warning");
    } else {
      state.betAmount = v;
    }
    updateBetPreview();
    updatePayoutTable();
  });
  
  // Bet action buttons
  betActionButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      let bet = state.betAmount;
      
      if (btn.dataset.betAction === "half") bet /= 2;
      if (btn.dataset.betAction === "double") bet *= 2;
      if (btn.dataset.betAction === "max") bet = Math.min(state.balance, CONFIG.maxBet);
      
      bet = Math.max(CONFIG.minBet, parseFloat(bet.toFixed(2)));
      
      if (bet > state.balance) {
        bet = Math.min(state.balance, CONFIG.maxBet);
        showNotification(`Bet cannot exceed balance of $${formatMoney(state.balance)}`, "warning");
      }
      
      state.betAmount = bet;
      betInput.value = bet.toFixed(2);
      updateBetPreview();
      updatePayoutTable();
    });
  });
  
  // Clear numbers button
  clearNumbersBtn.addEventListener("click", () => {
    if (state.isDrawing) {
      showNotification("Please wait for current round to finish", "warning");
      return;
    }
    
    state.selectedNumbers.clear();
    document.querySelectorAll(".keno-number").forEach(el => {
      el.classList.remove("selected", "drawn", "revealing");
      el.style.color = "#FFFFFF";
    });
    updateNumbersCount();
    updatePayoutTable();
    drawnNumbersEl.innerHTML = `
      <div class="keno-drawn-placeholder">
        <i class="fas fa-hand-pointer"></i>
        <span>Select numbers and click PLAY</span>
      </div>
    `;
    drawnCountEl.textContent = "0";
    hitCountEl.textContent = "0";
    winAmountEl.textContent = "$0.00";
  });
  
  // Quick pick buttons
  quickPick3Btn.addEventListener("click", () => quickPickNumbers(3));
  quickPick5Btn.addEventListener("click", () => quickPickNumbers(5));
  quickPick7Btn.addEventListener("click", () => quickPickNumbers(7));
  
  // Bet button
  betBtn.addEventListener("click", playRound);
  
  // Tabs
  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (state.isDrawing) {
        showNotification("Please wait for current round to finish", "warning");
        return;
      }
      
      if (btn.classList.contains("active")) return;
      tabButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      
      if (btn.dataset.tab === "quick") {
        quickPickNumbers(5);
        showNotification("Quick Pick: 5 numbers selected", "info");
      }
      
      if (autoInfo) {
        autoInfo.classList.toggle("hidden", btn.dataset.tab !== "auto");
      }
      
      if (btn.dataset.tab === "auto") {
        showNotification("Auto mode is visual only in this demo", "info", 3000);
      }
    });
  });
  
  // Money management
  addBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    addPopup.classList.toggle("hidden");
  });
  
  addQuickButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const amt = parseFloat(btn.dataset.add);
      if (!isNaN(amt) && amt > 0) {
        state.balance += amt;
        updateBalanceUI();
        addPopup.classList.add("hidden");
        showNotification(`Added $${formatMoney(amt)} to balance`, "success", 2000);
      }
    });
  });
  
  addCustomBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const v = parseFloat(addCustomInput.value);
    if (!isNaN(v) && v > 0) {
      state.balance += v;
      updateBalanceUI();
      addCustomInput.value = "";
      addPopup.classList.add("hidden");
      showNotification(`Added $${formatMoney(v)} to balance`, "success", 2000);
    } else {
      showNotification("Please enter a valid amount", "error", 2000);
    }
  });
  
  document.addEventListener("click", () => {
    addPopup.classList.add("hidden");
  });
  
  addPopup.addEventListener("click", (e) => e.stopPropagation());
  
  // Stats panel
  statsClose.addEventListener("click", () => {
    statsPanel.classList.add("hidden");
    statsOpen.classList.remove("hidden");
  });
  
  statsOpen.addEventListener("click", () => {
    statsPanel.classList.remove("hidden");
    statsOpen.classList.add("hidden");
  });
  
  statsRefresh.addEventListener("click", () => {
    if (confirm("Reset all statistics? This cannot be undone.")) {
      resetStats();
      updateAdvancedStats();
      updateStatsUI();
      drawStatsChart();
      showNotification("Statistics reset", "info", 2000);
    }
  });
  
  // Menu
  menuBtn.addEventListener("click", () => {
    menuPanel.classList.toggle("hidden");
  });
  
  document.querySelector(".menu-close").addEventListener("click", () => {
    menuPanel.classList.add("hidden");
  });
  
  document.querySelectorAll(".game-card").forEach((card) => {
    card.addEventListener("click", () => {
      const game = card.dataset.game;
      
      if (game === "keno") return;
      
      if (game === "mines") {
        window.location.href = "https://tenorii23.github.io/Stake_Mines_Demo/";
        return;
      }
      
      if (game === "limbo") {
        window.location.href = "https://tenorii23.github.io/Stake_Limbo_Demo/";
        return;
      }
      
      if (game === "crash") {
        window.location.href = "https://tenorii23.github.io/Stake_Crash_Demo/";
        return;
      }
      
      showNotification(`🎮 ${card.querySelector("h4").textContent} coming soon!`, "info", 3000);
    });
  });
  
  document.getElementById("reset-stats").addEventListener("click", () => {
    if (confirm("Reset all statistics? This cannot be undone.")) {
      resetStats();
      updateAdvancedStats();
      updateStatsUI();
      drawStatsChart();
      showNotification("Statistics reset", "info", 2000);
    }
  });
  
  document.getElementById("fairness-btn").addEventListener("click", () => {
    showNotification("Provably Fair System: All results are verifiable and random", "info", 5000);
  });
  
  document.addEventListener("click", (e) => {
    if (!menuPanel.contains(e.target) && !menuBtn.contains(e.target)) {
      menuPanel.classList.add("hidden");
    }
  });
  
  // Window resize
  window.addEventListener("resize", () => {
    setTimeout(() => drawStatsChart(), 80);
  });
  
  // Speed buttons (if they exist)
  const speedButtons = document.querySelectorAll('.speed-btn');
  if (speedButtons.length > 0) {
    speedButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.speed-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const speed = btn.dataset.speed;
        switch(speed) {
          case 'normal': currentSpeed = SPEED_SETTINGS.NORMAL; break;
          case 'fast': currentSpeed = SPEED_SETTINGS.FAST; break;
          case 'turbo': currentSpeed = SPEED_SETTINGS.TURBO; break;
        }
        
        showNotification(`Speed set to ${speed.charAt(0).toUpperCase() + speed.slice(1)}`, "info", 1500);
      });
    });
  }
}

// Helper Functions
function quickPickNumbers(count) {
  if (state.isDrawing) {
    showNotification("Please wait for current round to finish", "warning");
    return;
  }
  
  state.selectedNumbers.clear();
  document.querySelectorAll(".keno-number").forEach(el => {
    el.classList.remove("selected", "drawn", "revealing");
    el.style.color = "#FFFFFF";
  });
  
  // Generate random numbers
  const allNumbers = Array.from({length: CONFIG.totalNumbers}, (_, i) => i + 1);
  const selected = [];
  
  for (let i = 0; i < Math.min(count, CONFIG.maxNumbers); i++) {
    const randomIndex = Math.floor(Math.random() * allNumbers.length);
    selected.push(allNumbers.splice(randomIndex, 1)[0]);
  }
  
  // Select numbers
  selected.forEach(num => {
    state.selectedNumbers.add(num);
    const element = document.querySelector(`.keno-number[data-number="${num}"]`);
    if (element) {
      element.classList.add("selected");
      element.style.color = "#FFFFFF"; // White text on purple
    }
  });
  
  updateNumbersCount();
  updatePayoutTable();
}

function updateBetPreview() {
  betPreview.textContent = "$" + formatMoney(state.betAmount);
}

// Initialize DOM Elements
function initDOM() {
  balanceAmountEl = document.getElementById("balance-amount");
  betInput = document.getElementById("bet-input");
  betPreview = document.getElementById("bet-preview");
  numbersCountEl = document.getElementById("numbers-count");
  payoutTableBody = document.getElementById("payout-table-body");
  betBtn = document.getElementById("bet-btn");
  resultAmountEl = document.getElementById("result-amount");
  recentResultsEl = document.getElementById("recent-results");
  autoInfo = document.getElementById("auto-info");
  tabButtons = document.querySelectorAll(".tab-btn");
  betActionButtons = document.querySelectorAll("[data-bet-action]");
  
  kenoGrid = document.getElementById("keno-grid");
  clearNumbersBtn = document.getElementById("clear-numbers");
  quickPick3Btn = document.getElementById("quick-pick-3");
  quickPick5Btn = document.getElementById("quick-pick-5");
  quickPick7Btn = document.getElementById("quick-pick-7");
  drawnNumbersEl = document.getElementById("drawn-numbers");
  drawnCountEl = document.getElementById("drawn-count");
  hitCountEl = document.getElementById("hit-count");
  selectedCountEl = document.getElementById("selected-count");
  winAmountEl = document.getElementById("win-amount");
  
  addBtn = document.getElementById("add-money-btn");
  addPopup = document.getElementById("add-money-popup");
  addQuickButtons = document.querySelectorAll(".add-popup-btn[data-add]");
  addCustomInput = document.getElementById("add-custom-input");
  addCustomBtn = document.getElementById("add-custom-btn");
  
  statsPanel = document.getElementById("stats-panel");
  statsClose = document.getElementById("stats-close");
  statsOpen = document.getElementById("stats-open");
  statsRefresh = document.getElementById("stats-refresh");
  statsProfit = document.getElementById("stats-profit");
  statsWagered = document.getElementById("stats-wagered");
  statsWins = document.getElementById("stats-wins");
  statsLosses = document.getElementById("stats-losses");
  statsChartCanvas = document.getElementById("stats-chart");
  statsChartCtx = statsChartCanvas.getContext("2d");
  
  menuBtn = document.getElementById("menu-btn");
  menuPanel = document.getElementById("menu-panel");
  notificationContainer = document.querySelector(".notification-container");
  
  if (!notificationContainer) {
    notificationContainer = document.createElement("div");
    notificationContainer.className = "notification-container";
    document.body.appendChild(notificationContainer);
  }
}

// Initialize the game
function init() {
  console.log("Initializing Keno game...");
  
  // Initialize DOM elements
  initDOM();
  
  // Set initial values
  state.balance = CONFIG.startingBalance;
  state.betAmount = CONFIG.defaultBet;
  
  betInput.value = CONFIG.defaultBet.toFixed(2);
  
  // Create keno grid
  createKenoGrid();
  
  // Update UI
  updateBalanceUI();
  updateBetPreview();
  updateNumbersCount();
  updatePayoutTable();
  updateRecentResults();
  updateAdvancedStats();
  updateStatsUI();
  drawStatsChart();
  
  // Attach event listeners
  attachEvents();
  
  // Show welcome notification
  setTimeout(() => {
    showNotification("Welcome to Stake Keno! Select 1-10 numbers and click PLAY to start.", "info", 5000);
  }, 1000);
  
  console.log("Keno game initialized successfully!");
}

// Start the game when DOM is loaded
document.addEventListener("DOMContentLoaded", init);