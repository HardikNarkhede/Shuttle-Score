/* Badminton rally-scoring engine. Pure logic, no DOM. Players: 0 = YOU, 1 = THEM.
   A match is GAMES_TO_WIN games (1 = single game for now; set 2 for best of 3). */
(function (root) {
  'use strict';
  var DEFAULT_LIMIT = 21, GAMES_TO_WIN = 1;

  function fresh(firstServer, limit) {
    return { limit: limit || DEFAULT_LIMIT, games: [], cur: [0, 0], server: firstServer || 0,
             matchWinner: null, lastPoint: null, undo: [], redo: [] };
  }
  function lim(s) { return s.limit || DEFAULT_LIMIT; }
  function cap(s) { return lim(s) + 9; }            // 21 -> 30, 15 -> 24, 11 -> 20

  function snap(s) {
    return JSON.stringify({ games: s.games, cur: s.cur, server: s.server,
      matchWinner: s.matchWinner, lastPoint: s.lastPoint });
  }
  function restore(s, json) {
    var o = JSON.parse(json);
    s.games = o.games; s.cur = o.cur; s.server = o.server;
    s.matchWinner = o.matchWinner; s.lastPoint = o.lastPoint;
  }

  function gameWinner(s) {
    var a = s.cur[0], b = s.cur[1], L = lim(s), C = cap(s);
    if (a >= C) return 0;
    if (b >= C) return 1;
    if (a >= L && a - b >= 2) return 0;
    if (b >= L && b - a >= 2) return 1;
    return null;
  }

  function wins(s, p) {
    var n = 0;
    for (var i = 0; i < s.games.length; i++) if (s.games[i][p] > s.games[i][1 - p]) n++;
    return n;
  }

  function addPoint(s, p) {
    if (s.matchWinner !== null) return s;
    s.undo.push(snap(s));
    s.redo = [];
    s.cur[p] += 1;
    s.server = p;                     // rally winner serves next
    s.lastPoint = p;
    var gw = gameWinner(s);
    if (gw !== null) {
      s.games.push([s.cur[0], s.cur[1]]);
      s.cur = [0, 0];
      s.server = gw;                  // game winner serves first next game
      if (wins(s, gw) >= GAMES_TO_WIN) s.matchWinner = gw;
    }
    return s;
  }

  function undo(s) {
    if (!s.undo.length) return false;
    s.redo.push(snap(s));
    restore(s, s.undo.pop());
    return true;
  }
  function redo(s) {
    if (!s.redo.length) return false;
    s.undo.push(snap(s));
    restore(s, s.redo.pop());
    return true;
  }

  /* Server's court: even own score = right, odd = left. */
  function serveSide(s) { return s.cur[s.server] % 2 === 0 ? 'RIGHT' : 'LEFT'; }

  /* Single game or deciding game: change ends when the first side reaches the midpoint (11 of 21). */
  function changeEndsNow(s) {
    if (s.lastPoint === null) return false;
    if (GAMES_TO_WIN > 1 && !(s.games.length === 2 * (GAMES_TO_WIN - 1))) return false;
    var mid = Math.ceil(lim(s) / 2);
    return s.cur[s.lastPoint] === mid && s.cur[1 - s.lastPoint] < mid;
  }

  var api = { fresh: fresh, addPoint: addPoint, undo: undo, redo: redo,
    serveSide: serveSide, changeEndsNow: changeEndsNow, wins: wins,
    gameWinner: gameWinner, cap: cap, limit: lim };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Engine = api;
})(this);
