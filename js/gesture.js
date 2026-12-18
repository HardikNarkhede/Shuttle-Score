/* Swipe and tap classification for a round watch screen. Pure logic, no DOM.
   Screen coordinates: origin top-left, y grows downward. */
(function (root) {
  'use strict';
  var SIZE = 360;        // SM-R800 screen is 360 x 360
  var EDGE = 32;         // swipes that start this close to the rim are left to the system
  var MIN_SWIPE = 40;    // vertical travel needed to count as a swipe
  var MAX_TAP = 15;      // movement still treated as a tap
  var STEEPNESS = 1.2;   // |dy| must beat |dx| by this factor

  function nearEdge(x, y) {
    var r = SIZE / 2, dx = x - r, dy = y - r;
    return Math.sqrt(dx * dx + dy * dy) > r - EDGE;
  }

  /* Returns 'tap', 'down', 'up', 'edge' (swipe started at the rim) or 'none'. */
  function classify(x0, y0, x1, y1) {
    var dx = x1 - x0, dy = y1 - y0, ax = Math.abs(dx), ay = Math.abs(dy);
    if (ay >= MIN_SWIPE && ay > ax * STEEPNESS) {
      if (nearEdge(x0, y0)) return 'edge';
      return dy > 0 ? 'down' : 'up';
    }
    if (ax <= MAX_TAP && ay <= MAX_TAP) return 'tap';
    return 'none';
  }

  /* Who scores for a swipe. The blue (YOU) half is at the bottom, nearest the player.
     mode 'toward' (default): swipe toward the side that scored, so down = YOU.
     mode 'away': inverted, so up = YOU. Returns 0 (YOU), 1 (THEM) or null. */
  function scorer(dir, mode) {
    if (dir !== 'up' && dir !== 'down') return null;
    var downIsYou = mode !== 'away';
    return (dir === 'down') === downIsYou ? 0 : 1;
  }

  var api = { classify: classify, scorer: scorer, nearEdge: nearEdge,
    EDGE: EDGE, MIN_SWIPE: MIN_SWIPE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Gesture = api;
})(this);
