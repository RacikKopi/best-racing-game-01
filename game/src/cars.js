// Velocity Rush — the cars: the player and the seven rivals.
// Rivals are rear-view silhouettes told apart by colour and name. Each one
// has a pace, a staggered grid slot and a wobble it drifts on.

var PLAYER_COLOR = '#2e86ff';

var RIVALS = [
  { name: 'VEGA', color: '#e74c3c' },
  { name: 'LYRA', color: '#f39c12' },
  { name: 'KESTREL', color: '#9b59b6' },
  { name: 'MONZA', color: '#1abc9c' },
  { name: 'SABLE', color: '#e67e22' },
  { name: 'JUNO', color: '#e84393' },
  { name: 'ATLAS', color: '#00cec9' }
];

// One rival, placed on the grid just ahead of the start line. pace is a
// fraction of the player's top speed; diff scales it per difficulty.
function makeRival(i, diff) {
  var base = 0.86 + i * 0.012;
  return {
    name: RIVALS[i].name,
    color: RIVALS[i].color,
    z: (i + 1) * 900 + Math.random() * 400,
    offset: (i % 2 === 0 ? -0.45 : 0.45) + (Math.random() * 0.2 - 0.1),
    speed: 0,
    maxSpeed: CFG.maxSpeed * base * diff,
    lap: 1,
    finished: false,
    finishTime: 0,
    wobble: Math.random() * Math.PI * 2,
    wobbleSpeed: 0.4 + Math.random() * 0.5,
    targetOffset: 0
  };
}
