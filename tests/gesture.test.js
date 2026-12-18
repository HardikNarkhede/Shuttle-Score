const G = require('../js/gesture.js'); const assert = require('assert');
// taps
assert.equal(G.classify(180, 250, 184, 252), 'tap');
// swipes from the middle of the screen
assert.equal(G.classify(180, 140, 182, 230), 'down');
assert.equal(G.classify(180, 230, 175, 140), 'up');
// too short or too diagonal
assert.equal(G.classify(180, 180, 180, 210), 'none');
assert.equal(G.classify(100, 100, 200, 160), 'none');
// swipes that start at the rim are left to the watch
assert.equal(G.classify(180, 4, 180, 120), 'edge');
assert.equal(G.classify(180, 356, 180, 250), 'edge');
assert.equal(G.classify(10, 180, 12, 260), 'edge');
// default: swipe toward the side that scored (blue/YOU is the bottom half)
assert.equal(G.scorer('down', 'toward'), 0);
assert.equal(G.scorer('up', 'toward'), 1);
assert.equal(G.scorer('down'), 0);
// inverted
assert.equal(G.scorer('down', 'away'), 1);
assert.equal(G.scorer('up', 'away'), 0);
assert.equal(G.scorer('tap', 'toward'), null);
console.log('gesture tests passed');
