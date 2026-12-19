(function () {
  'use strict';
  var KEY = 'shuttlescore.v1', THEME = 'shuttlescore.theme', LIMIT = 'shuttlescore.limit',
      SWIPE = 'shuttlescore.swipe';
  var MIN_LIMIT = 5, MAX_LIMIT = 30;

  var s = null;            // current match, null before the first match
  var view = 'score';      // 'setup' or 'score' (the end screen shows on top of 'score')
  var setupLimit = 21;
  var swipeMode = 'toward'; // 'toward' = swipe toward the side that scored; 'away' = inverted

  function $(id) { return document.getElementById(id); }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function save() { if (s) set(KEY, JSON.stringify(s)); }
  function load() {
    var raw = get(KEY);
    if (raw) { try { s = JSON.parse(raw); } catch (e) { s = null; } }
    var l = parseInt(get(LIMIT), 10);
    if (l >= MIN_LIMIT && l <= MAX_LIMIT) setupLimit = l;
    if (get(SWIPE) === 'away') swipeMode = 'away';
    if (get(THEME) === 'light') document.body.classList.add('light');
    view = s ? 'score' : 'setup';
  }
  function buzz(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }
  var toastTimer;
  function toast(msg) {
    var t = $('toast'), h = $('hint'); t.textContent = msg; t.className = 'on'; h.className = 'off';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = ''; h.className = ''; }, 1400);
  }
  function hasOpenMatch() { return !!s && s.matchWinner === null; }

  /* ---------- rendering ---------- */
  function renderScore() {
    $('sYou').textContent = s.cur[0];
    $('sThem').textContent = s.cur[1];
    $('gameTag').textContent = 'FIRST TO ' + Engine.limit(s) + ' · WIN BY 2';
    var side = Engine.serveSide(s);
    $('serveYou').textContent = s.server === 0 ? '● SERVE · ' + side : '';
    $('serveThem').textContent = s.server === 1 ? '● SERVE · ' + side : '';
    $('hint').textContent = swipeMode === 'toward'
      ? 'SWIPE ↓ YOU · ↑ THEM · HOLD ↶ UNDO'
      : 'SWIPE ↑ YOU · ↓ THEM · HOLD ↶ UNDO';
  }
  function renderOver() {
    var over = view === 'score' && s && s.matchWinner !== null;
    var el = $('over');
    if (!over) { el.className = 'screen'; return; }
    var youWon = s.matchWinner === 0;
    el.className = 'screen on ' + (youWon ? 'you' : 'them');
    $('overSub').textContent = youWon ? 'GAME WON' : 'GAME LOST';
    $('overTitle').textContent = youWon ? 'YOU WIN' : 'THEY WIN';
    $('overGames').textContent = s.games.map(function (g) { return g[0] + '-' + g[1]; }).join(' · ');
  }
  function renderSetup() {
    $('setup').className = view === 'setup' ? 'screen on' : 'screen';
    $('limitVal').textContent = setupLimit;
    $('limitHint').textContent = 'TURN BEZEL · WIN BY 2 · CAP ' + (setupLimit + 9);
    var chips = $('presets').getElementsByTagName('button');
    for (var i = 0; i < chips.length; i++) {
      chips[i].className = 'chip' + (parseInt(chips[i].getAttribute('data-limit'), 10) === setupLimit ? ' on' : '');
    }
    $('swipeToggle').textContent = swipeMode === 'toward' ? 'SWIPE ↓ = ME' : 'SWIPE ↑ = ME';
    $('themeToggle').textContent = document.body.classList.contains('light') ? 'LIGHT' : 'DARK';
    $('resume').className = 'link' + (hasOpenMatch() ? ' on' : '');
    $('resume').textContent = hasOpenMatch() ? 'Resume ' + s.cur[0] + '-' + s.cur[1] : 'Resume';
  }
  function renderServe() {
    $('serve').className = view === 'serve' ? 'screen on' : 'screen';
  }
  function render() {
    if (s) renderScore();
    renderServe();
    renderOver();
    renderSetup();
    save();
  }

  /* ---------- actions ---------- */
  function point(p) {
    if (view !== 'score' || !s || s.matchWinner !== null) return;
    Engine.addPoint(s, p);
    buzz(30);
    if (s.matchWinner !== null) buzz(250);
    else if (Engine.changeEndsNow(s)) { buzz(200); toast('Change ends'); }
    render();
  }
  function undo() { if (s && Engine.undo(s)) { toast('Point removed'); buzz(40); render(); } }
  function redo() { if (s && Engine.redo(s)) { toast('Point restored'); buzz(40); render(); } }
  var pendingLimit = 21;
  /* Starting a match first asks who won the toss and serves first. */
  function startMatch(limit) {
    pendingLimit = limit;
    set(LIMIT, String(limit));
    view = 'serve';
    render();
  }
  function chooseServer(p) {
    s = Engine.fresh(p, pendingLimit);
    view = 'score';
    buzz(30);
    render();
  }
  function startOver() { startMatch(Engine.limit(s)); }
  function openSetup() { if (s) setupLimit = Engine.limit(s); view = 'setup'; render(); }
  function resume() { if (hasOpenMatch()) { view = 'score'; render(); } }
  function setLimit(v) {
    setupLimit = Math.max(MIN_LIMIT, Math.min(MAX_LIMIT, v));
    renderSetup();
  }

  /* ---------- score screen input: taps and swipes on the two halves ---------- */
  var touchStart = null;
  function pointerDown(x, y) {
    if (view !== 'score') { touchStart = null; return; }
    touchStart = { x: x, y: y };
  }
  function pointerUp(x, y, padPlayer) {
    var st = touchStart; touchStart = null;
    if (!st || view !== 'score') return;
    var kind = Gesture.classify(st.x, st.y, x, y);
    if (kind === 'tap') point(padPlayer);
    else if (kind === 'up' || kind === 'down') point(Gesture.scorer(kind, swipeMode));
    // 'edge' and 'none' do nothing: rim swipes belong to the watch, diagonal drags are ignored
  }
  function bindPad(el, player) {
    el.addEventListener('touchstart', function (e) {
      var t = e.changedTouches[0]; pointerDown(t.clientX, t.clientY);
    });
    el.addEventListener('touchend', function (e) {
      e.preventDefault();                       // stop the synthetic click / mouse events
      var t = e.changedTouches[0]; pointerUp(t.clientX, t.clientY, player);
    });
    el.addEventListener('touchcancel', function () { touchStart = null; });
    /* Mouse fallback for testing in a desktop browser. */
    el.addEventListener('mousedown', function (e) { pointerDown(e.clientX, e.clientY); });
    el.addEventListener('mouseup', function (e) { pointerUp(e.clientX, e.clientY, player); });
  }
  bindPad($('them'), 1);
  bindPad($('you'), 0);
  document.addEventListener('touchmove', function (e) { if (view === 'score') e.preventDefault(); }, { passive: false });

  /* ---------- undo chip: hold 0.6 s to undo, tap within 4 s after to redo ---------- */
  var chip = $('undoBtn'), holdT = null, held = false, redoT = null, redoOpen = false;
  function openRedo() {
    redoOpen = true; chip.classList.add('redo'); clearTimeout(redoT);
    redoT = setTimeout(function () { redoOpen = false; chip.classList.remove('redo'); }, 4000);
  }
  function holdStart(e) {
    if (e && e.preventDefault) e.preventDefault();
    held = false; chip.classList.add('hold');
    holdT = setTimeout(function () {
      held = true; chip.classList.remove('hold');
      if (s && Engine.undo(s)) { buzz(60); toast('Point removed · tap ↶ to redo'); render(); openRedo(); }
    }, 600);
  }
  function holdEnd(e) {
    if (e && e.preventDefault) e.preventDefault();
    clearTimeout(holdT); chip.classList.remove('hold');
    if (!held && redoOpen) { redoOpen = false; chip.classList.remove('redo'); redo(); }
    held = false;
  }
  chip.addEventListener('touchstart', holdStart);
  chip.addEventListener('touchend', holdEnd);
  chip.addEventListener('touchcancel', function () { clearTimeout(holdT); chip.classList.remove('hold'); });
  chip.addEventListener('mousedown', holdStart);
  chip.addEventListener('mouseup', holdEnd);

  /* ---------- setup screen ---------- */
  $('minus').addEventListener('click', function () { setLimit(setupLimit - 1); });
  $('plus').addEventListener('click', function () { setLimit(setupLimit + 1); });
  var presets = $('presets').getElementsByTagName('button');
  for (var i = 0; i < presets.length; i++) {
    presets[i].addEventListener('click', function () {
      setLimit(parseInt(this.getAttribute('data-limit'), 10));
    });
  }
  $('swipeToggle').addEventListener('click', function () {
    swipeMode = swipeMode === 'toward' ? 'away' : 'toward';
    set(SWIPE, swipeMode); render();
  });
  $('themeToggle').addEventListener('click', function () {
    var light = !document.body.classList.contains('light');
    document.body.classList.toggle('light', light);
    set(THEME, light ? 'light' : 'dark'); renderSetup();
  });
  $('startMatch').addEventListener('click', function () { startMatch(setupLimit); });
  $('resume').addEventListener('click', resume);

  /* ---------- end screen ---------- */
  $('startOver').addEventListener('click', startOver);
  $('newMatch').addEventListener('click', openSetup);
  $('undoOver').addEventListener('click', undo);

  /* ---------- who serves first ---------- */
  $('serveYouBtn').addEventListener('click', function () { chooseServer(0); });
  $('serveThemBtn').addEventListener('click', function () { chooseServer(1); });

  /* ---------- rotating bezel ---------- */
  /* Score screen: clockwise = point to YOU, counter-clockwise = point to THEM.
     Setup screen: clockwise = +1 point per game, counter-clockwise = -1. */
  var lastDetent = 0;
  document.addEventListener('rotarydetent', function (ev) {
    var d = ev.detail && ev.detail.direction;
    if (view === 'serve') return;
    if (view === 'setup') {
      if (d === 'CW') setLimit(setupLimit + 1); else if (d === 'CCW') setLimit(setupLimit - 1);
      return;
    }
    var now = Date.now();
    if (now - lastDetent < 150) return;          // ignore bounce from a fast spin
    lastDetent = now;
    if (d === 'CW') point(0); else if (d === 'CCW') point(1);
  });

  /* ---------- hardware back key ---------- */
  /* Serve picker: back to setup. Score screen: open setup (the match is kept). Setup: resume if a match is open, else exit. */
  function exitApp() { try { tizen.application.getCurrentApplication().exit(); } catch (e) {} }
  window.addEventListener('tizenhwkey', function (ev) {
    if (ev.keyName !== 'back') return;
    if (view === 'serve') { view = 'setup'; render(); return; }
    if (view === 'score' && hasOpenMatch()) openSetup();
    else if (view === 'setup' && hasOpenMatch()) resume();
    else exitApp();
  });

  /* ---------- keep the screen on while scoring ---------- */
  try { tizen.power.request('SCREEN', 'SCREEN_NORMAL'); } catch (e) {}
  document.addEventListener('visibilitychange', function () {
    try {
      if (document.hidden) tizen.power.release('SCREEN');
      else tizen.power.request('SCREEN', 'SCREEN_NORMAL');
    } catch (e) {}
  });

  load(); render();
})();
