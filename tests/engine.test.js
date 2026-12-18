const E = require('../js/engine.js'); const assert = require('assert');
const pts = (s, p, n) => { for (let i = 0; i < n; i++) E.addPoint(s, p); };
let s = E.fresh(0);
assert.equal(E.serveSide(s), 'RIGHT');
E.addPoint(s, 0); assert.equal(E.serveSide(s), 'LEFT');
E.addPoint(s, 1); assert.equal(s.server, 1);
E.undo(s); assert.deepEqual(s.cur, [1, 0]);
E.redo(s); assert.deepEqual(s.cur, [1, 1]);
E.undo(s); E.addPoint(s, 0); assert.equal(E.redo(s), false);
// single game to 21
s = E.fresh(0); pts(s, 0, 21); assert.deepEqual(s.games, [[21, 0]]); assert.equal(s.matchWinner, 0);
// win by 2
s = E.fresh(0); for (let i = 0; i < 20; i++) { E.addPoint(s, 0); E.addPoint(s, 1); }
E.addPoint(s, 0); assert.equal(s.matchWinner, null);
E.addPoint(s, 0); assert.deepEqual(s.games, [[22, 20]]); assert.equal(s.matchWinner, 0);
// cap at 30
s = E.fresh(0); for (let i = 0; i < 29; i++) { E.addPoint(s, 0); E.addPoint(s, 1); }
E.addPoint(s, 1); assert.deepEqual(s.games, [[29, 30]]); assert.equal(s.matchWinner, 1);
// custom limits: 15 -> cap 24, 11 -> cap 20
s = E.fresh(0, 15); pts(s, 0, 15); assert.equal(s.matchWinner, 0);
s = E.fresh(0, 15); for (let i = 0; i < 23; i++) { E.addPoint(s, 0); E.addPoint(s, 1); }
assert.equal(s.matchWinner, null); E.addPoint(s, 1); assert.deepEqual(s.games, [[23, 24]]);
s = E.fresh(0, 11); pts(s, 1, 11); assert.equal(s.matchWinner, 1); assert.equal(E.cap(s), 20);
// change ends once, at the midpoint
s = E.fresh(0); pts(s, 0, 10); assert.equal(E.changeEndsNow(s), false);
E.addPoint(s, 0); assert.equal(E.changeEndsNow(s), true);
E.addPoint(s, 1); assert.equal(E.changeEndsNow(s), false);
s = E.fresh(0, 15); pts(s, 1, 8); assert.equal(E.changeEndsNow(s), true);
// locked after match; undo reopens
s = E.fresh(0); pts(s, 0, 21); E.addPoint(s, 1); assert.equal(s.cur[1], 0);
E.undo(s); assert.equal(s.matchWinner, null); assert.deepEqual(s.cur, [20, 0]);
// old saved state without limit still works
s = E.fresh(0); delete s.limit; pts(s, 0, 21); assert.equal(s.matchWinner, 0);
console.log('engine tests passed');
