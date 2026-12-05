/* ==========================================================================
   AOKIRA // QUANT DESK — FASE 2: WELCOME ENGINE & CORE APP CONTROLLER
   ========================================================================== */

(() => {
  'use strict';

  /**
   * Konfigurasi global sistem.
   * Struktur disiapkan agar mode data dapat diperluas ke API eksternal di masa depan.
   */
  const AOKIRA_CONFIG = {
    BRAND: 'AOKIRA // QUANT DESK',
    VERSION: '1.0',
    INSTRUMENT: 'XAUUSD',
    DATA_MODE: 'SIMULATION',
    REDUCED_MOTION: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  };

  /**
   * State aplikasi terpusat agar mudah di-debug di fase berikutnya.
   */
  const APP_STATE = {
    isBootComplete: false,
    hasEnteredDashboard: false,
    animationsEnabled: !AOKIRA_CONFIG.REDUCED_MOTION,
    simulationRunning: true,
  };

  /**
   * Namespace global untuk modul-modul Fase 4, 5, 7, dan 8.
   */
  window.AOKIRA = {
    config: AOKIRA_CONFIG,
    state: APP_STATE,
    modules: {},
  };

  /* ------------------------------------------------------------------------
     1. WELCOME PARTICLE CANVAS ENGINE
     ------------------------------------------------------------------------ */
  const WelcomeParticles = (() => {
    let canvas = null;
    let ctx = null;
    let particles = [];
    let rafId = null;
    let width = 0;
    let height = 0;

    const COLORS = ['rgba(0, 212, 255, 0.65)', 'rgba(22, 119, 255, 0.6)', 'rgba(120, 207, 255, 0.5)'];

    function createParticles() {
      const count = width < 640 ? 28 : 56;
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        radius: Math.random() * 1.8 + 0.8,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      }));
    }

    function resize() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      createParticles();
    }

    function drawFrame() {
      if (!ctx || !APP_STATE.animationsEnabled || APP_STATE.hasEnteredDashboard) {
        stop();
        return;
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();

        // Garis penghubung antar partikel terdekat
        for (let j = i + 1; j < particles.length; j += 1) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < 15000) {
            const alpha = (1 - distSq / 15000) * 0.18;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(0, 212, 255, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      rafId = window.requestAnimationFrame(drawFrame);
    }

    function init() {
      canvas = document.getElementById('welcome-particles');
      if (!canvas) return;
      ctx = canvas.getContext('2d');
      if (!ctx) return;

      resize();
      window.addEventListener('resize', resize, { passive: true });

      if (APP_STATE.animationsEnabled) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    }

    function stop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      window.removeEventListener('resize', resize);
    }

    return { init, stop };
  })();

  /* ------------------------------------------------------------------------
     2. WELCOME BOOT SEQUENCE & TRANSITION CONTROLLER
     ------------------------------------------------------------------------ */
  const WelcomeController = (() => {
    let elements = {};
    let bootTimer = null;

    const BOOT_STAGES = [
      { threshold: 0, label: 'BOOTING QUANT MODULES...', status: 'INITIALIZING' },
      { threshold: 35, label: 'CALIBRATING XAUUSD SIMULATOR...', status: 'CALIBRATING' },
      { threshold: 70, label: 'LOADING ANALYTICS PIPELINE...', status: 'SYNCING' },
      { threshold: 100, label: 'QUANT DESK READY FOR ENTRY', status: 'ONLINE' },
    ];

    function cacheElements() {
      elements = {
        welcomeScreen: document.getElementById('welcome-screen'),
        dashboardApp: document.getElementById('dashboard-app'),
        progressBar: document.getElementById('welcome-progress-bar'),
        progressFill: document.getElementById('welcome-progress-fill'),
        progressText: document.getElementById('welcome-progress-text'),
        progressLabel: document.getElementById('welcome-progress-label'),
        statusSystem: document.getElementById('status-system'),
        enterBtn: document.getElementById('enter-desk-btn'),
      };
    }

    function updateProgress(percent) {
      const clamped = Math.min(100, Math.max(0, percent));

      if (elements.progressFill) {
        elements.progressFill.style.width = `${clamped}%`;
      }
      if (elements.progressText) {
        elements.progressText.textContent = `${clamped}%`;
      }
      if (elements.progressBar) {
        elements.progressBar.setAttribute('aria-valuenow', String(clamped));
      }

      const activeStage = [...BOOT_STAGES].reverse().find((stage) => clamped >= stage.threshold);
      if (activeStage) {
        if (elements.progressLabel) {
          elements.progressLabel.textContent = activeStage.label;
        }
        if (elements.statusSystem) {
          elements.statusSystem.textContent = activeStage.status;
          elements.statusSystem.classList.toggle('is-ready', clamped === 100);
          elements.statusSystem.classList.toggle('is-initializing', clamped < 100);
        }
      }
    }

    function runBootSequence() {
      if (AOKIRA_CONFIG.REDUCED_MOTION) {
        updateProgress(100);
        APP_STATE.isBootComplete = true;
        return;
      }

      let progress = 0;
      bootTimer = window.setInterval(() => {
        const step = Math.floor(Math.random() * 14) + 8;
        progress = Math.min(100, progress + step);
        updateProgress(progress);

        if (progress >= 100) {
          window.clearInterval(bootTimer);
          bootTimer = null;
          APP_STATE.isBootComplete = true;
        }
      }, 130);
    }

    function enterDashboard() {
      if (APP_STATE.hasEnteredDashboard) return;
      APP_STATE.hasEnteredDashboard = true;

      if (bootTimer) {
        window.clearInterval(bootTimer);
        bootTimer = null;
      }
      updateProgress(100);
      APP_STATE.isBootComplete = true;

      WelcomeParticles.stop();

      const { welcomeScreen, dashboardApp } = elements;
      if (!welcomeScreen || !dashboardApp) return;

      const revealDashboard = () => {
        welcomeScreen.classList.add('is-hidden');
        welcomeScreen.setAttribute('aria-hidden', 'true');

        dashboardApp.classList.remove('is-hidden');
        dashboardApp.setAttribute('aria-hidden', 'false');

        // Trigger reflow agar transisi CSS berjalan mulus
        void dashboardApp.offsetWidth;
        dashboardApp.classList.add('is-visible');

        window.dispatchEvent(new CustomEvent('aokira:dashboard-entered'));
      };

      if (AOKIRA_CONFIG.REDUCED_MOTION) {
        revealDashboard();
        return;
      }

      welcomeScreen.classList.add('is-exiting');
      window.setTimeout(revealDashboard, 440);
    }

    function bindEvents() {
      if (elements.enterBtn) {
        elements.enterBtn.addEventListener('click', enterDashboard);
      }

      // Mendukung tombol Enter saat fokus berada di welcome screen
      window.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' && !APP_STATE.hasEnteredDashboard) {
          const activeTag = document.activeElement?.tagName;
          if (activeTag !== 'BUTTON') {
            enterDashboard();
          }
        }
      });
    }

    function init() {
      cacheElements();
      if (!elements.welcomeScreen) return;
      bindEvents();
      runBootSequence();
    }

    return { init, enterDashboard };
  })();

  /* ------------------------------------------------------------------------
     3. APPLICATION BOOTSTRAP
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    WelcomeParticles.init();
    WelcomeController.init();
  });
})();
/* ==========================================================================
   FASE 4: INTERNAL DATA ENGINE (XAUUSD OHLC), CLOCK & SESSION MONITOR
   ========================================================================== */

(() => {
  'use strict';

  const AOKIRA = window.AOKIRA;
  if (!AOKIRA) return;

  const TIMEFRAME_SECONDS = {
    M1: 60,
    M5: 300,
    M15: 900,
    M30: 1800,
    H1: 3600,
    H4: 14400,
    D1: 86400,
    W1: 604800,
  };

  /* ------------------------------------------------------------------------
     1. INTERNAL XAUUSD DATA ENGINE
     ------------------------------------------------------------------------ */
  const DataEngine = (() => {
    const BASE_OPEN = 2648.50;
    const PREV_CLOSE = 2642.10;
    const CANDLE_COUNT = 160;

    let activeTimeframe = 'M15';
    let candlesByTf = {};
    let tickTimer = null;
    let lastDirection = 0;

    function generateSeries(tf, anchorClose) {
      const stepSec = TIMEFRAME_SECONDS[tf] || 900;
      const nowSec = Math.floor(Date.now() / 1000);
      const alignedNow = nowSec - (nowSec % stepSec);
      const volatilityScale = Math.sqrt(stepSec / 900) * 1.45;

      const series = [];
      let price = anchorClose - (Math.random() - 0.45) * 18;

      for (let i = CANDLE_COUNT - 1; i >= 0; i -= 1) {
        const time = alignedNow - i * stepSec;
        const drift = (Math.random() - 0.485) * volatilityScale * 2.1;
        const open = Number(price.toFixed(2));
        const close = Number(Math.max(1800, open + drift).toFixed(2));
        const wickUp = Math.random() * volatilityScale * 1.4;
        const wickDown = Math.random() * volatilityScale * 1.4;
        const high = Number((Math.max(open, close) + wickUp).toFixed(2));
        const low = Number((Math.min(open, close) - wickDown).toFixed(2));
        const volume = Math.floor(420 + Math.random() * 1850 + Math.abs(close - open) * 160);

        series.push({ time, open, high, low, close, volume });
        price = close;
      }

      return series;
    }

    function initDatasets() {
      candlesByTf = {};
      const anchor = BASE_OPEN + (Math.random() * 10 - 3);
      Object.keys(TIMEFRAME_SECONDS).forEach((tf) => {
        candlesByTf[tf] = generateSeries(tf, anchor);
      });
    }

    function getCandles(tf = activeTimeframe) {
      return candlesByTf[tf] || [];
    }

    function getSnapshot() {
      const series = getCandles(activeTimeframe);
      if (!series.length) return null;

      const latest = series[series.length - 1];
      const recent = series.slice(-24);
      const dailyHigh = Math.max(...recent.map((c) => c.high));
      const dailyLow = Math.min(...recent.map((c) => c.low));
      const openPrice = recent[0].open;
      const currentPrice = latest.close;

      const change = currentPrice - PREV_CLOSE;
      const changePct = (change / PREV_CLOSE) * 100;
      const spread = Number((0.18 + Math.random() * 0.14).toFixed(2));
      const bid = Number((currentPrice - spread / 2).toFixed(2));
      const ask = Number((currentPrice + spread / 2).toFixed(2));

      // Hitung rata-rata range 14 candle terakhir sebagai proxy volatilitas
      const slice14 = series.slice(-14);
      const avgRange = slice14.reduce((acc, c) => acc + (c.high - c.low), 0) / slice14.length;
      let volatilityLabel = 'MODERATE';
      if (avgRange > 6.5) volatilityLabel = 'HIGH';
      else if (avgRange < 2.5) volatilityLabel = 'LOW';

      const emaProxy = slice14.reduce((acc, c) => acc + c.close, 0) / slice14.length;
      let condition = 'RANGING';
      if (currentPrice > emaProxy + avgRange * 0.45) condition = 'BULLISH EXPANSION';
      else if (currentPrice < emaProxy - avgRange * 0.45) condition = 'BEARISH PRESSURE';

      return {
        timeframe: activeTimeframe,
        price: currentPrice,
        open: openPrice,
        prevClose: PREV_CLOSE,
        high: dailyHigh,
        low: dailyLow,
        bid,
        ask,
        spread,
        change,
        changePct,
        avgRange,
        volatilityLabel,
        condition,
        direction: lastDirection,
      };
    }

    function stepTick() {
      const currentSeries = getCandles(activeTimeframe);
      if (!currentSeries.length) return;

      const prevClose = currentSeries[currentSeries.length - 1].close;
      const delta = (Math.random() - 0.492) * 1.35;
      const nextPrice = Number(Math.max(1800, prevClose + delta).toFixed(2));
      lastDirection = nextPrice > prevClose ? 1 : nextPrice < prevClose ? -1 : 0;

      // Sinkronkan candle terakhir di semua timeframe agar konsisten
      Object.keys(candlesByTf).forEach((tf) => {
        const list = candlesByTf[tf];
        const last = list[list.length - 1];
        if (!last) return;
        last.close = nextPrice;
        if (nextPrice > last.high) last.high = nextPrice;
        if (nextPrice < last.low) last.low = nextPrice;
        last.volume += Math.floor(Math.random() * 45 + 10);
      });

      emitUpdate();
    }

    function emitUpdate() {
      const snapshot = getSnapshot();
      renderMarketOverview(snapshot);
      window.dispatchEvent(
        new CustomEvent('aokira:data-updated', {
          detail: {
            snapshot,
            candles: getCandles(activeTimeframe),
            timeframe: activeTimeframe,
          },
        })
      );
    }

    function setTimeframe(tf) {
      if (!TIMEFRAME_SECONDS[tf]) return;
      activeTimeframe = tf;
      emitUpdate();
    }

    function start() {
      stop();
      tickTimer = window.setInterval(() => {
        if (AOKIRA.state.simulationRunning) {
          stepTick();
        }
      }, 1500);
    }

    function stop() {
      if (tickTimer !== null) {
        window.clearInterval(tickTimer);
        tickTimer = null;
      }
    }

    function reset() {
      initDatasets();
      lastDirection = 0;
      emitUpdate();
    }

    return {
      initDatasets,
      getCandles,
      getSnapshot,
      setTimeframe,
      stepTick,
      start,
      stop,
      reset,
    };
  })();

  /* ------------------------------------------------------------------------
     2. MARKET OVERVIEW RENDERER
     ------------------------------------------------------------------------ */
  function renderMarketOverview(snap) {
    if (!snap) return;

    const elPrice = document.getElementById('mo-price');
    const elChange = document.getElementById('mo-change');
    const elChangePct = document.getElementById('mo-change-pct');
    const elHigh = document.getElementById('mo-high');
    const elLow = document.getElementById('mo-low');
    const elOpen = document.getElementById('mo-open');
    const elPrev = document.getElementById('mo-prev-close');
    const elBid = document.getElementById('mo-bid');
    const elAsk = document.getElementById('mo-ask');
    const elSpread = document.getElementById('mo-spread');
    const elVol = document.getElementById('mo-volatility');
    const elCond = document.getElementById('mo-condition');

    const tickerXau = document.getElementById('ticker-xau');
    const tickerSpread = document.getElementById('ticker-spread');

    if (elPrice) {
      elPrice.textContent = snap.price.toFixed(2);
      elPrice.classList.remove('text-up', 'text-down');
      if (snap.direction > 0) elPrice.classList.add('text-up');
      else if (snap.direction < 0) elPrice.classList.add('text-down');
    }

    const isPositive = snap.change >= 0;
    const sign = isPositive ? '+' : '';

    if (elChange) {
      elChange.textContent = `${sign}${snap.change.toFixed(2)}`;
      elChange.classList.toggle('is-negative', !isPositive);
    }
    if (elChangePct) {
      elChangePct.textContent = `(${sign}${snap.changePct.toFixed(2)}%)`;
      elChangePct.className = `delta-pct ${isPositive ? 'text-up' : 'text-down'}`;
    }

    if (elHigh) elHigh.textContent = snap.high.toFixed(2);
    if (elLow) elLow.textContent = snap.low.toFixed(2);
    if (elOpen) elOpen.textContent = snap.open.toFixed(2);
    if (elPrev) elPrev.textContent = snap.prevClose.toFixed(2);
    if (elBid) elBid.textContent = snap.bid.toFixed(2);
    if (elAsk) elAsk.textContent = snap.ask.toFixed(2);
    if (elSpread) elSpread.textContent = `${snap.spread.toFixed(2)} pts`;
    if (elVol) elVol.textContent = `${snap.volatilityLabel} ($${snap.avgRange.toFixed(2)})`;
    if (elCond) elCond.textContent = snap.condition;

    if (tickerXau) tickerXau.textContent = snap.price.toFixed(2);
    if (tickerSpread) tickerSpread.textContent = `${snap.spread.toFixed(2)}`;
  }

  /* ------------------------------------------------------------------------
     3. LIVE CLOCK (UTC & WIB) + MARKET SESSION MONITOR
     ------------------------------------------------------------------------ */
  const SESSIONS_WIB = [
    { id: 'sydney', name: 'SYDNEY', startHour: 4, endHour: 13 },
    { id: 'tokyo', name: 'TOKYO', startHour: 7, endHour: 16 },
    { id: 'london', name: 'LONDON', startHour: 14, endHour: 23 },
    { id: 'newyork', name: 'NEW YORK', startHour: 19, endHour: 28 }, // 28 = 04:00 hari berikutnya
  ];

  function formatHms(date, timeZone) {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(date);
  }

  function updateClocksAndSessions() {
    const now = new Date();
    const elUtc = document.getElementById('clock-utc');
    const elWib = document.getElementById('clock-wib');

    if (elUtc) elUtc.textContent = formatHms(now, 'UTC');
    if (elWib) elWib.textContent = formatHms(now, 'Asia/Jakarta');

    // Hitung jam desimal WIB (UTC+7)
    const wibParts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
      .format(now)
      .split(':');

    const wibHourDecimal = Number(wibParts[0]) + Number(wibParts[1]) / 60;
    const activeNames = [];

    SESSIONS_WIB.forEach((sess) => {
      let current = wibHourDecimal;
      if (sess.endHour > 24 && current < sess.startHour) {
        current += 24;
      }

      const isOpen = current >= sess.startHour && current < sess.endHour;
      const progress = isOpen
        ? Math.min(100, Math.max(0, ((current - sess.startHour) / (sess.endHour - sess.startHour)) * 100))
        : 0;

      if (isOpen) activeNames.push(sess.name);

      const badge = document.getElementById(`sess-status-${sess.id}`);
      const bar = document.getElementById(`sess-bar-${sess.id}`);

      if (badge) {
        badge.textContent = isOpen ? 'OPEN' : 'CLOSED';
        badge.classList.toggle('is-open', isOpen);
      }
      if (bar) {
        bar.style.width = `${progress.toFixed(1)}%`;
      }
    });

    const overlapText =
      activeNames.length >= 2
        ? `OVERLAP: ${activeNames.join(' + ')}`
        : activeNames.length === 1
          ? `ACTIVE: ${activeNames[0]}`
          : 'QUIET / TRANSITION';

    const elOverlap = document.getElementById('session-overlap-status');
    const elMoSession = document.getElementById('mo-session');
    const elTickerSession = document.getElementById('ticker-session');

    if (elOverlap) elOverlap.textContent = overlapText;
    if (elMoSession) elMoSession.textContent = activeNames.length ? activeNames.join('/') : 'OFF-PEAK';
    if (elTickerSession) elTickerSession.textContent = activeNames.length ? activeNames.join('+') : 'QUIET';
  }

  /* ------------------------------------------------------------------------
     4. HEADER CONTROLS, SIDEBAR & PANEL COLLAPSE
     ------------------------------------------------------------------------ */
  function bindDashboardControls() {
    const btnToggle = document.getElementById('btn-sim-toggle');
    const btnRefresh = document.getElementById('btn-sim-refresh');
    const btnReset = document.getElementById('btn-sim-reset');
    const btnSidebar = document.getElementById('btn-sidebar-toggle');
    const sidebar = document.getElementById('dashboard-sidebar');
    const feedDot = document.getElementById('feed-indicator-dot');
    const feedText = document.getElementById('feed-indicator-text');

    if (btnToggle) {
      btnToggle.addEventListener('click', () => {
        AOKIRA.state.simulationRunning = !AOKIRA.state.simulationRunning;
        const running = AOKIRA.state.simulationRunning;
        btnToggle.textContent = running ? 'PAUSE' : 'RESUME';
        if (feedDot) {
          feedDot.classList.toggle('is-live', running);
          feedDot.classList.toggle('is-paused', !running);
        }
        if (feedText) {
          feedText.textContent = running ? 'SIM FEED' : 'PAUSED';
        }
      });
    }

    if (btnRefresh) {
      btnRefresh.addEventListener('click', () => DataEngine.stepTick());
    }

    if (btnReset) {
      btnReset.addEventListener('click', () => DataEngine.reset());
    }

    if (btnSidebar && sidebar) {
      btnSidebar.addEventListener('click', () => {
        const open = sidebar.classList.toggle('is-open');
        btnSidebar.setAttribute('aria-expanded', String(open));
      });
    }

    document.querySelectorAll('.panel-collapse-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-target');
        const panel = targetId ? document.getElementById(targetId) : null;
        if (!panel) return;
        const collapsed = panel.classList.toggle('is-collapsed');
        btn.textContent = collapsed ? '+' : '−';
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. REGISTER MODULE & INITIALIZE
     ------------------------------------------------------------------------ */
  AOKIRA.modules.dataEngine = DataEngine;

  let initialized = false;
  function initPhase4() {
    if (initialized) return;
    initialized = true;

    DataEngine.initDatasets();
    DataEngine.emitUpdate();
    DataEngine.start();

    updateClocksAndSessions();
    window.setInterval(updateClocksAndSessions, 1000);
    bindDashboardControls();
  }

  window.addEventListener('aokira:dashboard-entered', initPhase4);
})();
/* ==========================================================================
   FASE 5: INTERACTIVE CANDLESTICK CHART & TECHNICAL INDICATORS
   ========================================================================== */

(() => {
  'use strict';

  const AOKIRA = window.AOKIRA;
  if (!AOKIRA) return;

  /* ------------------------------------------------------------------------
     1. TECHNICAL INDICATOR CALCULATIONS (DERIVED FROM OHLC)
     ------------------------------------------------------------------------ */
  const IndicatorEngine = (() => {
    function calcEMA(values, period) {
      if (!values.length) return [];
      const k = 2 / (period + 1);
      const out = [values[0]];
      for (let i = 1; i < values.length; i += 1) {
        out.push(values[i] * k + out[i - 1] * (1 - k));
      }
      return out;
    }

    function calcRSI(closes, period = 14) {
      if (closes.length <= period) return 50;
      let gains = 0;
      let losses = 0;
      for (let i = 1; i <= period; i += 1) {
        const diff = closes[i] - closes[i - 1];
        if (diff >= 0) gains += diff;
        else losses -= diff;
      }
      let avgGain = gains / period;
      let avgLoss = losses / period;

      for (let i = period + 1; i < closes.length; i += 1) {
        const diff = closes[i] - closes[i - 1];
        const gain = diff > 0 ? diff : 0;
        const loss = diff < 0 ? -diff : 0;
        avgGain = (avgGain * (period - 1) + gain) / period;
        avgLoss = (avgLoss * (period - 1) + loss) / period;
      }

      if (avgLoss === 0) return 100;
      const rs = avgGain / avgLoss;
      return 100 - 100 / (1 + rs);
    }

    function calcMACD(closes) {
      const ema12 = calcEMA(closes, 12);
      const ema26 = calcEMA(closes, 26);
      const macdLine = closes.map((_, i) => ema12[i] - ema26[i]);
      const signalLine = calcEMA(macdLine, 9);
      const lastIdx = closes.length - 1;
      const macd = macdLine[lastIdx] || 0;
      const signal = signalLine[lastIdx] || 0;
      return { macd, signal, histogram: macd - signal };
    }

    function calcATR(candles, period = 14) {
      if (candles.length < 2) return 0;
      const trs = [];
      for (let i = 1; i < candles.length; i += 1) {
        const cur = candles[i];
        const prev = candles[i - 1];
        const tr = Math.max(
          cur.high - cur.low,
          Math.abs(cur.high - prev.close),
          Math.abs(cur.low - prev.close)
        );
        trs.push(tr);
      }
      const recent = trs.slice(-period);
      return recent.reduce((a, b) => a + b, 0) / recent.length;
    }

    function calcBollinger(closes, period = 20, mult = 2) {
      const slice = closes.slice(-period);
      if (!slice.length) return { upper: 0, mid: 0, lower: 0 };
      const mid = slice.reduce((a, b) => a + b, 0) / slice.length;
      const variance = slice.reduce((acc, val) => acc + (val - mid) ** 2, 0) / slice.length;
      const std = Math.sqrt(variance);
      return {
        upper: mid + mult * std,
        mid,
        lower: mid - mult * std,
      };
    }

    function calcADX(candles, period = 14) {
      if (candles.length <= period + 1) return 22;
      const dxList = [];
      for (let i = 1; i < candles.length; i += 1) {
        const upMove = candles[i].high - candles[i - 1].high;
        const downMove = candles[i - 1].low - candles[i].low;
        const plusDM = upMove > downMove && upMove > 0 ? upMove : 0;
        const minusDM = downMove > upMove && downMove > 0 ? downMove : 0;
        const tr = Math.max(
          candles[i].high - candles[i].low,
          Math.abs(candles[i].high - candles[i - 1].close),
          Math.abs(candles[i].low - candles[i - 1].close)
        ) || 1;
        const plusDI = (plusDM / tr) * 100;
        const minusDI = (minusDM / tr) * 100;
        const sum = plusDI + minusDI;
        dxList.push(sum === 0 ? 0 : (Math.abs(plusDI - minusDI) / sum) * 100);
      }
      const recent = dxList.slice(-period);
      return recent.reduce((a, b) => a + b, 0) / recent.length;
    }

    function computeAll(candles) {
      if (!candles || !candles.length) return null;
      const closes = candles.map((c) => c.close);
      const price = closes[closes.length - 1];

      const rsi = calcRSI(closes, 14);
      const macd = calcMACD(closes);
      const ema20Arr = calcEMA(closes, 20);
      const ema50Arr = calcEMA(closes, 50);
      const ema200Arr = calcEMA(closes, 200);
      const ema20 = ema20Arr[ema20Arr.length - 1];
      const ema50 = ema50Arr[ema50Arr.length - 1];
      const ema200 = ema200Arr[ema200Arr.length - 1];
      const atr = calcATR(candles, 14);
      const bb = calcBollinger(closes, 20, 2);
      const adx = calcADX(candles, 14);

      return { price, rsi, macd, ema20, ema50, ema200, atr, bb, adx };
    }

    function setIndicatorText(valId, statusId, valText, statusText, toneClass = '') {
      const valEl = document.getElementById(valId);
      const statusEl = document.getElementById(statusId);
      if (valEl) valEl.textContent = valText;
      if (statusEl) {
        statusEl.textContent = statusText;
        statusEl.className = toneClass;
        statusEl.style.fontSize = '10px';
        statusEl.style.marginTop = '3px';
      }
    }

    function render(data) {
      if (!data) return;

      const rsiStatus = data.rsi >= 70 ? 'OVERBOUGHT' : data.rsi <= 30 ? 'OVERSOLD' : data.rsi >= 52 ? 'BULLISH' : data.rsi <= 48 ? 'BEARISH' : 'NEUTRAL';
      const rsiTone = data.rsi >= 52 ? 'text-up' : data.rsi <= 48 ? 'text-down' : 'text-cyan';
      setIndicatorText('ind-rsi-val', 'ind-rsi-status', data.rsi.toFixed(2), rsiStatus, rsiTone);

      const macdBull = data.macd.histogram >= 0;
      setIndicatorText(
        'ind-macd-val',
        'ind-macd-status',
        `${data.macd.macd.toFixed(2)} / ${data.macd.signal.toFixed(2)}`,
        macdBull ? 'BULLISH CROSS' : 'BEARISH MOMENTUM',
        macdBull ? 'text-up' : 'text-down'
      );

      setIndicatorText('ind-ema20-val', 'ind-ema20-status', data.ema20.toFixed(2), data.price >= data.ema20 ? 'PRICE ABOVE' : 'PRICE BELOW', data.price >= data.ema20 ? 'text-up' : 'text-down');
      setIndicatorText('ind-ema50-val', 'ind-ema50-status', data.ema50.toFixed(2), data.price >= data.ema50 ? 'PRICE ABOVE' : 'PRICE BELOW', data.price >= data.ema50 ? 'text-up' : 'text-down');
      setIndicatorText('ind-ema200-val', 'ind-ema200-status', data.ema200.toFixed(2), data.price >= data.ema200 ? 'MACRO UPTREND' : 'MACRO DOWNTREND', data.price >= data.ema200 ? 'text-up' : 'text-down');

      setIndicatorText('ind-atr-val', 'ind-atr-status', `$${data.atr.toFixed(2)}`, data.atr > 5 ? 'HIGH EXPANSION' : 'NORMAL RANGE', 'text-cyan');

      const bbPos = data.price > data.bb.upper ? 'UPPER BREAK' : data.price < data.bb.lower ? 'LOWER BREAK' : 'INSIDE BANDS';
      setIndicatorText('ind-bb-val', 'ind-bb-status', `${data.bb.lower.toFixed(1)} – ${data.bb.upper.toFixed(1)}`, bbPos, 'text-cyan');

      const adxStatus = data.adx >= 25 ? 'STRONG TREND' : 'WEAK / RANGING';
      setIndicatorText('ind-adx-val', 'ind-adx-status', data.adx.toFixed(2), adxStatus, data.adx >= 25 ? 'text-up' : 'text-cyan');

      window.dispatchEvent(new CustomEvent('aokira:indicators-updated', { detail: data }));
    }

    return { computeAll, render };
  })();

  /* ------------------------------------------------------------------------
     2. LIGHTWEIGHT CHARTS CONTROLLER (+ CANVAS FALLBACK)
     ------------------------------------------------------------------------ */
  const ChartController = (() => {
    let chart = null;
    let mainSeries = null;
    let volumeSeries = null;
    let chartType = 'candlestick';
    let resizeObserver = null;
    let usingFallback = false;

    function createMainSeries(type) {
      if (!chart) return null;
      if (mainSeries) {
        chart.removeSeries(mainSeries);
        mainSeries = null;
      }

      if (type === 'line') {
        mainSeries = chart.addLineSeries({
          color: '#00D4FF',
          lineWidth: 2,
        });
      } else if (type === 'area') {
        mainSeries = chart.addAreaSeries({
          lineColor: '#00D4FF',
          topColor: 'rgba(0, 212, 255, 0.35)',
          bottomColor: 'rgba(22, 119, 255, 0.02)',
          lineWidth: 2,
        });
      } else {
        mainSeries = chart.addCandlestickSeries({
          upColor: '#00D69A',
          downColor: '#FF557A',
          borderUpColor: '#00D69A',
          borderDownColor: '#FF557A',
          wickUpColor: '#00D69A',
          wickDownColor: '#FF557A',
        });
      }
      return mainSeries;
    }

    function drawFallbackCanvas(candles) {
      const container = document.getElementById('xau-chart-container');
      const canvas = document.getElementById('xau-chart-fallback');
      if (!container || !canvas) return;

      container.classList.add('is-hidden');
      canvas.classList.remove('is-hidden');

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 720;
      const h = 420;
      canvas.width = w * dpr;
      canvas.height = h * dpr;

      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#061426';
      ctx.fillRect(0, 0, w, h);

      const slice = candles.slice(-60);
      const highs = slice.map((c) => c.high);
      const lows = slice.map((c) => c.low);
      const maxP = Math.max(...highs);
      const minP = Math.min(...lows);
      const span = Math.max(1, maxP - minP);

      const pad = 28;
      const stepX = (w - pad * 2) / slice.length;

      slice.forEach((c, idx) => {
        const x = pad + idx * stepX + stepX / 2;
        const yHigh = pad + ((maxP - c.high) / span) * (h - pad * 2);
        const yLow = pad + ((maxP - c.low) / span) * (h - pad * 2);
        const yOpen = pad + ((maxP - c.open) / span) * (h - pad * 2);
        const yClose = pad + ((maxP - c.close) / span) * (h - pad * 2);
        const isUp = c.close >= c.open;

        ctx.strokeStyle = isUp ? '#00D69A' : '#FF557A';
        ctx.beginPath();
        ctx.moveTo(x, yHigh);
        ctx.lineTo(x, yLow);
        ctx.stroke();

        ctx.fillStyle = isUp ? '#00D69A' : '#FF557A';
        const bodyTop = Math.min(yOpen, yClose);
        const bodyH = Math.max(2, Math.abs(yClose - yOpen));
        ctx.fillRect(x - stepX * 0.3, bodyTop, stepX * 0.6, bodyH);
      });
    }

    function initChart() {
      const container = document.getElementById('xau-chart-container');
      if (!container) return;

      if (typeof window.LightweightCharts === 'undefined') {
        usingFallback = true;
        return;
      }

      chart = window.LightweightCharts.createChart(container, {
        width: container.clientWidth || 720,
        height: 420,
        layout: {
          background: { color: '#061426' },
          textColor: '#A9C4E2',
          fontFamily: 'JetBrains Mono, monospace',
        },
        grid: {
          vertLines: { color: 'rgba(0, 212, 255, 0.08)' },
          horzLines: { color: 'rgba(0, 212, 255, 0.08)' },
        },
        crosshair: {
          mode: window.LightweightCharts.CrosshairMode.Normal,
        },
        rightPriceScale: {
          borderColor: 'rgba(120, 207, 255, 0.2)',
        },
        timeScale: {
          borderColor: 'rgba(120, 207, 255, 0.2)',
          timeVisible: true,
          secondsVisible: false,
        },
      });

      volumeSeries = chart.addHistogramSeries({
        priceFormat: { type: 'volume' },
        priceScaleId: '',
      });
      volumeSeries.priceScale().applyOptions({
        scaleMargins: { top: 0.82, bottom: 0 },
      });

      createMainSeries(chartType);

      resizeObserver = new ResizeObserver((entries) => {
        if (!chart || !entries.length) return;
        const { width, height } = entries[0].contentRect;
        if (width > 0 && height > 0) {
          chart.applyOptions({ width, height });
        }
      });
      resizeObserver.observe(container);
    }

    function updateChart(candles) {
      if (!candles || !candles.length) return;

      if (usingFallback) {
        drawFallbackCanvas(candles);
        return;
      }

      if (!chart || !mainSeries) return;

      if (chartType === 'candlestick') {
        mainSeries.setData(
          candles.map((c) => ({
            time: c.time,
            open: c.open,
            high: c.high,
            low: c.low,
            close: c.close,
          }))
        );
      } else {
        mainSeries.setData(candles.map((c) => ({ time: c.time, value: c.close })));
      }

      if (volumeSeries) {
        volumeSeries.setData(
          candles.map((c) => ({
            time: c.time,
            value: c.volume,
            color: c.close >= c.open ? 'rgba(0, 214, 154, 0.28)' : 'rgba(255, 85, 122, 0.28)',
          }))
        );
      }
    }

    function bindChartControls() {
      document.querySelectorAll('.tf-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tf = btn.getAttribute('data-tf');
          document.querySelectorAll('.tf-btn').forEach((b) => {
            b.classList.remove('is-active');
            b.style.background = '';
            b.style.borderColor = '';
          });
          btn.classList.add('is-active');
          btn.style.background = 'rgba(22,119,255,0.28)';
          btn.style.borderColor = 'var(--accent-cyan)';
          AOKIRA.modules.dataEngine?.setTimeframe(tf);
        });
      });

      document.querySelectorAll('.chart-type-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          chartType = btn.getAttribute('data-type') || 'candlestick';
          document.querySelectorAll('.chart-type-btn').forEach((b) => {
            b.classList.remove('is-active');
            b.style.background = '';
            b.style.borderColor = '';
          });
          btn.classList.add('is-active');
          btn.style.background = 'rgba(22,119,255,0.28)';
          btn.style.borderColor = 'var(--accent-cyan)';

          if (!usingFallback) {
            createMainSeries(chartType);
            const candles = AOKIRA.modules.dataEngine?.getCandles();
            updateChart(candles);
          }
        });
      });

      const btnFs = document.getElementById('btn-chart-fullscreen');
      const panelChart = document.getElementById('panel-chart');
      if (btnFs && panelChart) {
        btnFs.addEventListener('click', () => {
          if (!document.fullscreenElement) {
            panelChart.requestFullscreen?.().catch(() => {});
          } else {
            document.exitFullscreen?.().catch(() => {});
          }
        });
      }
    }

    return { initChart, updateChart, bindChartControls };
  })();

  /* ------------------------------------------------------------------------
     3. CONNECT TO DATA ENGINE & INITIALIZE FASE 5
     ------------------------------------------------------------------------ */
  AOKIRA.modules.indicators = IndicatorEngine;
  AOKIRA.modules.chart = ChartController;

  let phase5Ready = false;

  window.addEventListener('aokira:dashboard-entered', () => {
    if (!phase5Ready) {
      phase5Ready = true;
      ChartController.initChart();
      ChartController.bindChartControls();

      const candles = AOKIRA.modules.dataEngine?.getCandles();
      if (candles && candles.length) {
        ChartController.updateChart(candles);
        IndicatorEngine.render(IndicatorEngine.computeAll(candles));
      }
    }
  });

  window.addEventListener('aokira:data-updated', (event) => {
    const candles = event.detail?.candles;
    if (!candles || !candles.length) return;
    if (phase5Ready) {
      ChartController.updateChart(candles);
      IndicatorEngine.render(IndicatorEngine.computeAll(candles));
    }
  });
})();
/* ==========================================================================
   FASE 7: QUANT ANALYTICS, RISK CALCULATOR, TRACE LOG & AI NEURAL CANVAS
   ========================================================================== */

(() => {
  'use strict';

  const AOKIRA = window.AOKIRA;
  if (!AOKIRA) return;

  /* ------------------------------------------------------------------------
     1. MARKET STRUCTURE, LIQUIDITY, SUPPLY/DEMAND & INTELLIGENCE ENGINE
     ------------------------------------------------------------------------ */
  function setText(id, text, className = null) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = text;
    if (className !== null) el.className = className;
  }

  function updateQuantPanels(candles, ind) {
    if (!candles || candles.length < 30 || !ind) return;

    const recent30 = candles.slice(-30);
    const prev30 = candles.slice(-60, -30);
    const price = ind.price;

    const swingHigh = Math.max(...recent30.map((c) => c.high));
    const swingLow = Math.min(...recent30.map((c) => c.low));
    const prevHigh = prev30.length ? Math.max(...prev30.map((c) => c.high)) : swingHigh - 3;
    const prevLow = prev30.length ? Math.min(...prev30.map((c) => c.low)) : swingLow + 3;

    const isBullStructure = swingHigh > prevHigh && swingLow >= prevLow - 1.5;
    const isBearStructure = swingLow < prevLow && swingHigh <= prevHigh + 1.5;
    const structureLabel = isBullStructure ? 'HIGHER HIGH / HIGHER LOW' : isBearStructure ? 'LOWER HIGH / LOWER LOW' : 'CONSOLIDATION';

    // Market Structure
    setText('ms-hh', Math.max(swingHigh, prevHigh).toFixed(2));
    setText('ms-hl', Math.max(swingLow, prevLow).toFixed(2));
    setText('ms-lh', Math.min(swingHigh, prevHigh).toFixed(2));
    setText('ms-ll', Math.min(swingLow, prevLow).toFixed(2));
    setText('ms-bos', price > prevHigh ? 'BULLISH BOS' : price < prevLow ? 'BEARISH BOS' : 'NO ACTIVE BOS');
    setText('ms-choch', ind.macd.histogram > 0 && isBearStructure ? 'POTENTIAL BULL CHOCH' : ind.macd.histogram < 0 && isBullStructure ? 'POTENTIAL BEAR CHOCH' : 'NONE');
    setText('ms-resistance', swingHigh.toFixed(2));
    setText('ms-support', swingLow.toFixed(2));
    setText('ms-swing-high', swingHigh.toFixed(2));
    setText('ms-swing-low', swingLow.toFixed(2));

    // Liquidity Analyzer
    const bsl = (swingHigh + ind.atr * 0.4).toFixed(2);
    const ssl = (swingLow - ind.atr * 0.4).toFixed(2);
    setText('liq-bsl', bsl);
    setText('liq-ssl', ssl);
    setText('liq-eq', `${(swingHigh - 0.35).toFixed(2)} / ${(swingLow + 0.35).toFixed(2)}`);
    setText('liq-sweep', price > swingHigh - 0.8 ? 'BSL SWEEP WATCH' : price < swingLow + 0.8 ? 'SSL SWEEP WATCH' : 'BALANCED');
    setText('liq-density', ind.atr > 4.5 ? 'HIGH CLUSTER' : 'MODERATE CLUSTER');
    renderLiquidityHeatmap(candles);

    // Supply & Demand Zones
    const midRange = (swingHigh + swingLow) / 2;
    setText('sd-supply', `${(swingHigh - ind.atr * 0.6).toFixed(2)} – ${swingHigh.toFixed(2)}`);
    setText('sd-demand', `${swingLow.toFixed(2)} – ${(swingLow + ind.atr * 0.6).toFixed(2)}`);
    setText('sd-ob', price >= midRange ? `${(ind.ema20 - 1.5).toFixed(2)} (Bull OB)` : `${(ind.ema20 + 1.5).toFixed(2)} (Bear OB)`);
    setText('sd-fvg', `${(ind.ema20 - 0.7).toFixed(2)} – ${(ind.ema20 + 0.7).toFixed(2)}`);
    setText('sd-zone-bias', price >= midRange ? 'PREMIUM ZONE' : 'DISCOUNT ZONE');

    // Volatility Analyzer
    const volPct = Math.min(100, Math.max(12, Math.round((ind.atr / 10) * 100)));
    setText('vol-state', ind.atr > 4.2 ? 'EXPANSION' : 'CONTRACTION');
    setText('vol-regime', ind.atr > 5.5 ? 'HIGH VOLATILITY' : ind.atr < 2.2 ? 'LOW VOLATILITY' : 'MODERATE REGIME');
    setText('vol-atr-hist', `$${ind.atr.toFixed(2)} / ${(ind.atr * 2.1).toFixed(1)}%`);
    const volMeter = document.getElementById('vol-meter-fill');
    if (volMeter) volMeter.style.width = `${volPct}%`;
    drawVolatilitySparkline(recent30);

    // AI Market Intelligence & Signal Engine
    let score = 50;
    if (price > ind.ema20) score += 10; else score -= 10;
    if (price > ind.ema50) score += 10; else score -= 10;
    if (ind.rsi > 55) score += 8; else if (ind.rsi < 45) score -= 8;
    if (ind.macd.histogram > 0) score += 8; else score -= 8;
    if (isBullStructure) score += 6; else if (isBearStructure) score -= 6;

    const confidence = Math.min(92, Math.max(35, Math.round(50 + Math.abs(score - 50) * 0.9)));
    const bias = score >= 58 ? 'BULLISH' : score <= 42 ? 'BEARISH' : 'NEUTRAL';
    const biasClass = bias === 'BULLISH' ? 'text-up' : bias === 'BEARISH' ? 'text-down' : 'text-cyan';

    setText('ai-bias', bias, biasClass);
    setText('ai-trend', ind.adx >= 25 ? `STRONG ${bias}` : 'MODERATE / RANGING');
    setText('ai-momentum', ind.macd.histogram >= 0 ? 'POSITIVE' : 'NEGATIVE', ind.macd.histogram >= 0 ? 'text-up' : 'text-down');
    setText('ai-volatility', ind.atr > 5 ? 'ELEVATED' : 'MODERATE');
    setText('ai-structure', structureLabel);
    setText('ai-liquidity', price >= midRange ? 'APPROACHING BSL' : 'APPROACHING SSL');
    setText('ai-strength', `ADX ${ind.adx.toFixed(1)}`);
    setText('ai-regime', ind.adx >= 25 ? 'TRENDING REGIME' : 'MEAN REVERSION');
    setText('ai-confidence', `${confidence}%`);
    const confBar = document.getElementById('ai-confidence-bar');
    if (confBar) confBar.style.width = `${confidence}%`;

    // Signal Engine (Educational Simulation)
    const slDist = Math.max(3.5, ind.atr * 1.4);
    const tpDist = slDist * 2;
    const slRef = bias === 'BEARISH' ? price + slDist : price - slDist;
    const tpRef = bias === 'BEARISH' ? price - tpDist : price + tpDist;

    setText('sig-status', bias === 'NEUTRAL' ? 'WAITING' : bias);
    setText('sig-direction', bias === 'NEUTRAL' ? 'WAIT FOR BREAKOUT' : `${bias} BIAS`, biasClass);
    setText('sig-strength', confidence >= 75 ? 'HIGH' : confidence >= 60 ? 'MODERATE' : 'LOW');
    setText('sig-entry', price.toFixed(2));
    setText('sig-sl', slRef.toFixed(2));
    setText('sig-tp', tpRef.toFixed(2));
    setText('sig-rr', '1 : 2.00');
    setText('sig-conf', `${confidence}%`);
  }

  function renderLiquidityHeatmap(candles) {
    const container = document.getElementById('liquidity-heatmap');
    if (!container) return;
    const slice = candles.slice(-24);
    const maxVol = Math.max(...slice.map((c) => c.volume), 1);

    container.innerHTML = slice
      .map((c) => {
        const intensity = Math.min(1, Math.max(0.14, c.volume / maxVol));
        const bg = `rgba(0, 212, 255, ${(intensity * 0.78).toFixed(2)})`;
        return `<div class="heatmap-cell" style="background:${bg}" title="Vol: ${c.volume} | Close: ${c.close.toFixed(2)}"></div>`;
      })
      .join('');
  }

  function drawVolatilitySparkline(candles) {
    const canvas = document.getElementById('vol-sparkline');
    if (!canvas) return;
    const w = canvas.clientWidth || 300;
    const h = 54;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    const ranges = candles.map((c) => c.high - c.low);
    const maxR = Math.max(...ranges, 1);
    const step = w / Math.max(1, ranges.length - 1);

    ctx.beginPath();
    ranges.forEach((r, idx) => {
      const x = idx * step;
      const y = h - 6 - (r / maxR) * (h - 12);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#00D4FF';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  /* ------------------------------------------------------------------------
     2. MULTI-TIMEFRAME TABLE & ECONOMIC EVENT MONITOR
     ------------------------------------------------------------------------ */
  function renderMtfTable() {
    const tbody = document.getElementById('mtf-table-body');
    const engine = AOKIRA.modules.dataEngine;
    const indEngine = AOKIRA.modules.indicators;
    if (!tbody || !engine || !indEngine) return;

    const tfs = ['M5', 'M15', 'H1', 'H4', 'D1'];
    tbody.innerHTML = tfs
      .map((tf) => {
        const data = indEngine.computeAll(engine.getCandles(tf));
        if (!data) return '';
        const bull = data.price >= data.ema20 && data.macd.histogram >= 0;
        const bear = data.price < data.ema20 && data.macd.histogram < 0;
        const trend = bull ? 'BULLISH' : bear ? 'BEARISH' : 'NEUTRAL';
        const mom = data.adx >= 25 ? 'STRONG' : 'MODERATE';
        const bias = bull ? 'BUY BIAS' : bear ? 'SELL BIAS' : 'NEUTRAL';
        const cls = bull ? 'text-up' : bear ? 'text-down' : 'text-cyan';
        return `<tr><td><strong>${tf}</strong></td><td class="${cls}">${trend}</td><td>${mom}</td><td class="${cls}">${bias}</td></tr>`;
      })
      .join('');
  }

  function renderEconomicEvents() {
    const tbody = document.getElementById('econ-table-body');
    if (!tbody) return;
    const events = [
      { name: 'US CPI (YoY) [SIM]', ccy: 'USD', impact: 'HIGH', time: '19:30', pfa: '2.6% / 2.5% / --' },
      { name: 'Non-Farm Payrolls [SIM]', ccy: 'USD', impact: 'HIGH', time: '19:30', pfa: '185K / 190K / --' },
      { name: 'FOMC Rate Decision [SIM]', ccy: 'USD', impact: 'HIGH', time: '01:00', pfa: '4.50% / 4.50% / --' },
      { name: 'Core PCE Price Index [SIM]', ccy: 'USD', impact: 'MED', time: '19:30', pfa: '2.7% / 2.6% / --' },
      { name: 'Unemployment Claims [SIM]', ccy: 'USD', impact: 'MED', time: '19:30', pfa: '218K / 220K / --' },
    ];
    tbody.innerHTML = events
      .map((ev) => {
        const impCls = ev.impact === 'HIGH' ? 'text-down' : 'text-cyan';
        return `<tr><td>${ev.name}</td><td>${ev.ccy}</td><td class="${impCls}">${ev.impact}</td><td>${ev.time}</td><td>${ev.pfa}</td></tr>`;
      })
      .join('');
  }

  /* ------------------------------------------------------------------------
     3. INTERACTIVE RISK ANALYTICS CALCULATOR
     ------------------------------------------------------------------------ */
  function calculateRisk() {
    const balance = Math.max(0, Number(document.getElementById('risk-balance')?.value) || 0);
    const riskPct = Math.max(0, Number(document.getElementById('risk-pct')?.value) || 0);
    const entry = Number(document.getElementById('risk-entry')?.value) || 0;
    const sl = Number(document.getElementById('risk-sl')?.value) || 0;
    const tp = Number(document.getElementById('risk-tp')?.value) || 0;

    const riskAmount = balance * (riskPct / 100);
    const slDist = Math.abs(entry - sl);
    const tpDist = Math.abs(tp - entry);

    // XAUUSD: 1.00 standard lot = 100 troy oz -> $1 move = $100
    const lots = slDist > 0 ? riskAmount / (slDist * 100) : 0;
    const rr = slDist > 0 ? tpDist / slDist : 0;
    const rewardAmount = riskAmount * rr;

    setText('risk-lots', `${lots.toFixed(2)} Lots`);
    setText('risk-rr', `1 : ${rr.toFixed(2)}`);
    setText('risk-amount', `$${riskAmount.toFixed(2)}`);
    setText('risk-reward', `$${rewardAmount.toFixed(2)}`);
    setText('risk-equity', `$${balance.toLocaleString('en-US')} / 1.4%`);
    setText('risk-exposure', `${riskPct.toFixed(1)}%`);
  }

  function bindRiskCalculator() {
    ['risk-balance', 'risk-pct', 'risk-entry', 'risk-sl', 'risk-tp'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', calculateRisk);
    });
    calculateRisk();
  }

  /* ------------------------------------------------------------------------
     4. EQUITY CURVE & DECISION TRACE LOG
     ------------------------------------------------------------------------ */
  function drawEquityCurve() {
    const canvas = document.getElementById('equity-curve-canvas');
    if (!canvas) return;
    const w = canvas.clientWidth || 320;
    const h = 120;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    const points = [10000, 10180, 10090, 10340, 10620, 10510, 10890, 11240, 11180, 11650, 12090, 12480];
    const minP = Math.min(...points);
    const maxP = Math.max(...points);
    const span = Math.max(1, maxP - minP);
    const step = w / (points.length - 1);

    ctx.beginPath();
    points.forEach((p, i) => {
      const x = i * step;
      const y = h - 14 - ((p - minP) / span) * (h - 28);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#00D69A';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function addTraceLog(message) {
    const list = document.getElementById('decision-trace-log');
    if (!list) return;
    const timeStr = new Date().toLocaleTimeString('en-GB', { hour12: false });
    const li = document.createElement('li');
    li.textContent = `${timeStr} — ${message}`;
    list.prepend(li);
    while (list.children.length > 14) {
      list.removeChild(list.lastChild);
    }
  }

  /* ------------------------------------------------------------------------
     5. AI QUANT NEURAL CORE CANVAS
     ------------------------------------------------------------------------ */
  const NeuralCanvas = (() => {
    let rafId = null;
    let angle = 0;

    function renderLoop() {
      const canvas = document.getElementById('ai-quant-canvas');
      if (!canvas) return;
      const w = canvas.clientWidth || 320;
      const h = 220;
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;

      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const nodes = [];
      const rings = [38, 72];

      // Core node
      nodes.push({ x: cx, y: cy, r: 6 });

      rings.forEach((radius, rIdx) => {
        const count = rIdx === 0 ? 6 : 10;
        for (let i = 0; i < count; i += 1) {
          const theta = angle * (rIdx === 0 ? 1 : -0.6) + (i * Math.PI * 2) / count;
          nodes.push({
            x: cx + Math.cos(theta) * radius,
            y: cy + Math.sin(theta) * radius,
            r: rIdx === 0 ? 3.5 : 2.5,
          });
        }
      });

      // Connections
      ctx.strokeStyle = 'rgba(0, 212, 255, 0.22)';
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i += 1) {
        for (let j = i + 1; j < nodes.length; j += 1) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          if (dx * dx + dy * dy < 6800) {
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
      }

      // Nodes
      nodes.forEach((n, idx) => {
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = idx === 0 ? '#EAF4FF' : '#00D4FF';
        ctx.fill();
      });

      if (AOKIRA.state.animationsEnabled) {
        angle += 0.008;
        rafId = window.requestAnimationFrame(renderLoop);
      }
    }

    function start() {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      renderLoop();
    }

    return { start };
  })();

  /* ------------------------------------------------------------------------
     6. INITIALIZE FASE 7
     ------------------------------------------------------------------------ */
  let phase7Ready = false;
  const TRACE_MESSAGES = [
    'XAUUSD OHLC BUFFER SYNCED',
    'VOLATILITY REGIME RE-EVALUATED',
    'MARKET STRUCTURE SWING CHECK COMPLETE',
    'LIQUIDITY POOL DENSITY UPDATED',
    'SIGNAL ENGINE CALIBRATED (SIM MODE)',
  ];

  window.addEventListener('aokira:dashboard-entered', () => {
    if (phase7Ready) return;
    phase7Ready = true;

    renderEconomicEvents();
    bindRiskCalculator();
    drawEquityCurve();
    NeuralCanvas.start();
    AOKIRA.modules.neuralCanvas = NeuralCanvas;

    addTraceLog('SYSTEM INITIALIZED — SIMULATION MODE');
    addTraceLog('QUANT ENGINE READY');

    window.setInterval(() => {
      if (AOKIRA.state.simulationRunning) {
        const msg = TRACE_MESSAGES[Math.floor(Math.random() * TRACE_MESSAGES.length)];
        addTraceLog(msg);
      }
    }, 5500);
  });

  window.addEventListener('aokira:indicators-updated', (event) => {
    const candles = AOKIRA.modules.dataEngine?.getCandles();
    updateQuantPanels(candles, event.detail);
    renderMtfTable();
  });
})();
/* ==========================================================================
   FASE 8: SEARCH, NOTIFICATIONS, SETTINGS & THEME CONTROLLER
   ========================================================================== */

(() => {
  'use strict';

  const AOKIRA = window.AOKIRA;
  if (!AOKIRA) return;

  const THEME_PRESETS = {
    cyan: {
      accent: '#00D4FF',
      glow: 'rgba(0, 212, 255, 0.35)',
    },
    electric: {
      accent: '#1677FF',
      glow: 'rgba(22, 119, 255, 0.42)',
    },
    ice: {
      accent: '#78CFFF',
      glow: 'rgba(120, 207, 255, 0.38)',
    },
  };

  function openLayer(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('is-hidden');
  }

  function closeLayer(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('is-hidden');
  }

  function closeAllLayers() {
    ['modal-search', 'modal-settings', 'drawer-notifications'].forEach(closeLayer);
  }

  function highlightAndScroll(panelId) {
    const panel = document.getElementById(panelId);
    if (!panel) return;
    panel.classList.remove('is-collapsed');
    panel.scrollIntoView({ behavior: AOKIRA.state.animationsEnabled ? 'smooth' : 'auto', block: 'center' });
    panel.classList.add('is-highlighted');
    window.setTimeout(() => panel.classList.remove('is-highlighted'), 1400);
  }

  /* ------------------------------------------------------------------------
     1. QUICK PANEL SEARCH
     ------------------------------------------------------------------------ */
  function initSearchModal() {
    const btnSearch = document.getElementById('btn-search');
    const input = document.getElementById('panel-search-input');
    const resultsList = document.getElementById('panel-search-results');

    function renderResults(query = '') {
      if (!resultsList) return;
      const q = query.trim().toLowerCase();
      const panels = Array.from(document.querySelectorAll('.panel[id]'));
      const matched = panels.filter((p) => {
        const title = p.querySelector('.panel-title')?.textContent || '';
        return !q || title.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
      });

      if (!matched.length) {
        resultsList.innerHTML = '<li style="color: var(--text-muted); padding: 8px;">Panel tidak ditemukan.</li>';
        return;
      }

      resultsList.innerHTML = '';
      matched.forEach((p) => {
        const title = p.querySelector('.panel-title')?.textContent?.trim() || p.id;
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = title;
        btn.addEventListener('click', () => {
          closeLayer('modal-search');
          highlightAndScroll(p.id);
        });
        li.appendChild(btn);
        resultsList.appendChild(li);
      });
    }

    if (btnSearch) {
      btnSearch.addEventListener('click', () => {
        openLayer('modal-search');
        renderResults('');
        if (input) {
          input.value = '';
          input.focus();
        }
      });
    }

    if (input) {
      input.addEventListener('input', () => renderResults(input.value));
    }
  }

  /* ------------------------------------------------------------------------
     2. NOTIFICATIONS DRAWER
     ------------------------------------------------------------------------ */
  function initNotifications() {
    const btnNotif = document.getElementById('btn-notifications');
    const drawer = document.getElementById('drawer-notifications');
    const list = document.getElementById('notification-list');

    function populateNotifications() {
      if (!list) return;
      const items = [
        'SIMULATION ENGINE: XAUUSD internal feed active.',
        'VOLATILITY WATCH: ATR(14) calibrated to active timeframe.',
        'CALENDAR NOTICE [SIM]: US CPI & FOMC schedule loaded.',
        'RISK GUARD: Position size calculator ready (100 oz/lot).',
      ];
      list.innerHTML = items.map((msg) => `<li>${msg}</li>`).join('');
    }

    if (btnNotif && drawer) {
      btnNotif.addEventListener('click', () => {
        const willOpen = drawer.classList.contains('is-hidden');
        if (willOpen) {
          populateNotifications();
          openLayer('drawer-notifications');
        } else {
          closeLayer('drawer-notifications');
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     3. SETTINGS MODAL (ANIMATION TOGGLE & THEME ACCENT)
     ------------------------------------------------------------------------ */
  function initSettings() {
    const btnSettings = document.getElementById('btn-settings');
    const chkAnim = document.getElementById('setting-animations');
    const selTheme = document.getElementById('setting-theme');

    if (btnSettings) {
      btnSettings.addEventListener('click', () => openLayer('modal-settings'));
    }

    if (chkAnim) {
      chkAnim.checked = AOKIRA.state.animationsEnabled;
      chkAnim.addEventListener('change', () => {
        AOKIRA.state.animationsEnabled = chkAnim.checked;
        document.body.classList.toggle('no-animations', !chkAnim.checked);
        if (chkAnim.checked) {
          AOKIRA.modules.neuralCanvas?.start();
        }
      });
    }

    if (selTheme) {
      selTheme.addEventListener('change', () => {
        const preset = THEME_PRESETS[selTheme.value] || THEME_PRESETS.cyan;
        document.documentElement.style.setProperty('--accent-cyan', preset.accent);
        document.documentElement.style.setProperty('--border-glow', preset.glow);
      });
    }
  }

  /* ------------------------------------------------------------------------
     4. MODAL CLOSE HANDLERS & SIDEBAR ACTIVE LINK SYNC
     ------------------------------------------------------------------------ */
  function initGlobalModalHandlers() {
    document.querySelectorAll('.modal-close-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-close');
        if (target) closeLayer(target);
      });
    });

    ['modal-search', 'modal-settings'].forEach((modalId) => {
      const modal = document.getElementById(modalId);
      if (!modal) return;
      modal.addEventListener('click', (event) => {
        if (event.target === modal) closeLayer(modalId);
      });
    });

    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeAllLayers();
      }
    });

    // Tutup sidebar mobile otomatis setelah klik link navigasi
    const sidebar = document.getElementById('dashboard-sidebar');
    const btnSidebar = document.getElementById('btn-sidebar-toggle');
    document.querySelectorAll('.sidebar-nav .nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        document.querySelectorAll('.sidebar-nav .nav-link').forEach((l) => l.classList.remove('is-active'));
        link.classList.add('is-active');
        if (sidebar?.classList.contains('is-open')) {
          sidebar.classList.remove('is-open');
          btnSidebar?.setAttribute('aria-expanded', 'false');
        }
      });
    });
  }

  window.addEventListener('aokira:dashboard-entered', () => {
    initSearchModal();
    initNotifications();
    initSettings();
    initGlobalModalHandlers();
  });
})();
/* ==========================================================================
   TURBO LIVE SIMULATION PATCH: FAST TICKS, NEW CANDLES & LIVE EQUITY CURVE
   ========================================================================== */

(() => {
  'use strict';

  const AOKIRA = window.AOKIRA;
  if (!AOKIRA) return;

  const TF_SECONDS = {
    M1: 60,
    M5: 300,
    M15: 900,
    M30: 1800,
    H1: 3600,
    H4: 14400,
    D1: 86400,
    W1: 604800,
  };

  let turboTimer = null;
  let traceTimer = null;
  let tickCounter = 0;
  let momentumBias = 0.04;

  // State simulasi Performance Analytics yang bergerak dinamis
  const perfState = {
    totalTrades: 48,
    wins: 30,
    losses: 18,
    pnl: 2480,
    maxDd: 4.2,
    equityPoints: [10000, 10180, 10090, 10340, 10620, 10510, 10890, 11240, 11180, 11650, 12090, 12480],
  };

  function drawLiveEquityCurve() {
    const canvas = document.getElementById('equity-curve-canvas');
    if (!canvas) return;
    const w = canvas.clientWidth || 320;
    const h = 120;
    canvas.width = w;
    canvas.height = h;

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    const pts = perfState.equityPoints;
    const minP = Math.min(...pts) - 80;
    const maxP = Math.max(...pts) + 80;
    const span = Math.max(1, maxP - minP);
    const step = w / Math.max(1, pts.length - 1);

    // Area gradient di bawah kurva
    ctx.beginPath();
    pts.forEach((p, i) => {
      const x = i * step;
      const y = h - 14 - ((p - minP) / span) * (h - 28);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(0, 214, 154, 0.28)');
    grad.addColorStop(1, 'rgba(0, 214, 154, 0.0)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Garis utama equity curve
    ctx.beginPath();
    pts.forEach((p, i) => {
      const x = i * step;
      const y = h - 14 - ((p - minP) / span) * (h - 28);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#00D69A';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function updateLivePerformance() {
    const isWin = Math.random() < 0.62;
    const delta = isWin
      ? Math.round(95 + Math.random() * 140)
      : -Math.round(55 + Math.random() * 80);

    perfState.totalTrades += 1;
    if (isWin) perfState.wins += 1;
    else perfState.losses += 1;

    perfState.pnl += delta;
    const lastEq = perfState.equityPoints[perfState.equityPoints.length - 1];
    perfState.equityPoints.push(Math.max(8500, lastEq + delta));
    if (perfState.equityPoints.length > 28) {
      perfState.equityPoints.shift();
    }

    const winRate = ((perfState.wins / perfState.totalTrades) * 100).toFixed(1);
    const pf = (1.55 + (perfState.wins / Math.max(1, perfState.losses)) * 0.24).toFixed(2);

    const setVal = (id, text, cls = null) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = text;
      if (cls) el.className = cls;
    };

    setVal('perf-total', String(perfState.totalTrades));
    setVal('perf-winrate', `${winRate}%`, 'metric-val text-up');
    setVal('perf-pf', pf, 'metric-val text-cyan');
    setVal('perf-pnl', `${perfState.pnl >= 0 ? '+' : '-'}$${Math.abs(perfState.pnl).toLocaleString('en-US')}`, perfState.pnl >= 0 ? 'metric-val text-up' : 'metric-val text-down');

    drawLiveEquityCurve();
  }

  function pushNewCandleIfNeeded() {
    const engine = AOKIRA.modules.dataEngine;
    if (!engine) return;

    Object.keys(TF_SECONDS).forEach((tf) => {
      const list = engine.getCandles(tf);
      if (!list || !list.length) return;
      const last = list[list.length - 1];
      const nextTime = last.time + TF_SECONDS[tf];
      const open = last.close;
      list.push({
        time: nextTime,
        open,
        high: open,
        low: open,
        close: open,
        volume: Math.floor(350 + Math.random() * 400),
      });
      if (list.length > 180) {
        list.shift();
      }
    });
  }

  function runFastTick() {
    if (!AOKIRA.state.simulationRunning) return;
    const engine = AOKIRA.modules.dataEngine;
    if (!engine) return;

    tickCounter += 1;

    // Ubah gelombang momentum secara berkala agar chart membentuk tren & swing nyata
    if (tickCounter % 18 === 0) {
      momentumBias = (Math.random() - 0.48) * 0.42;
    }

    // Setiap 10 tick (~2.8 detik), bentuk candle baru di chart
    if (tickCounter % 10 === 0) {
      pushNewCandleIfNeeded();
    }

    // Update harga lebih dinamis
    const snap = engine.getSnapshot();
    const candles = engine.getCandles();
    if (snap && candles.length) {
      const last = candles[candles.length - 1];
      const wave = (Math.random() - 0.5) * 2.1 + momentumBias;
      const nextPrice = Number(Math.max(1800, last.close + wave).toFixed(2));

      Object.keys(TF_SECONDS).forEach((tf) => {
        const arr = engine.getCandles(tf);
        const c = arr[arr.length - 1];
        if (!c) return;
        c.close = nextPrice;
        if (nextPrice > c.high) c.high = nextPrice;
        if (nextPrice < c.low) c.low = nextPrice;
        c.volume += Math.floor(Math.random() * 90 + 25);
      });
    }

    // Trigger stepTick agar Market Overview, Chart, Indicators & Quant Panels langsung ter-render
    engine.stepTick();

    // Update Equity Curve & Performance setiap 6 tick (~1.7 detik)
    if (tickCounter % 6 === 0) {
      updateLivePerformance();
    }
  }

  function pushFastTrace() {
    if (!AOKIRA.state.simulationRunning) return;
    const list = document.getElementById('decision-trace-log');
    const engine = AOKIRA.modules.dataEngine;
    if (!list || !engine) return;

    const snap = engine.getSnapshot();
    if (!snap) return;

    const timeStr = new Date().toLocaleTimeString('en-GB', { hour12: false });
    const li = document.createElement('li');
    li.textContent = `${timeStr} — XAUUSD ${snap.price.toFixed(2)} | ${snap.condition} | VOL ${snap.volatilityLabel}`;
    list.prepend(li);
    while (list.children.length > 14) {
      list.removeChild(list.lastChild);
    }
  }

  window.addEventListener('aokira:dashboard-entered', () => {
    // Hentikan timer lambat 1500ms dari Fase 4 setelah initPhase4 berjalan
    window.setTimeout(() => {
      AOKIRA.modules.dataEngine?.stop();

      if (turboTimer) window.clearInterval(turboTimer);
      if (traceTimer) window.clearInterval(traceTimer);

      turboTimer = window.setInterval(runFastTick, 280);
      traceTimer = window.setInterval(pushFastTrace, 1800);
    }, 100);
  });
})();
