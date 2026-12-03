// Velocity Rush — tuning constants and the golden-hour palette.
// Every number the track, physics and renderer share lives here, so a
// single edit retunes the whole game.

var CFG = {
  // Road geometry (world units).
  segLen: 200,            // length of one road segment
  rumble: 3,              // segments per rumble-strip colour band
  lanes: 3,               // driving lanes across the road
  roadHalf: 2200,         // half road width
  camH: 1080,             // camera height above the road
  fov: 100,               // field of view, degrees
  drawDist: 190,          // segments drawn ahead of the camera

  // Player physics.
  maxSpeed: 200 * 62,     // top speed, world units / second (~320 km/h feel)
  accel: 0,               // filled in below (maxSpeed / 4.2)
  brake: 0,               // filled in below (-maxSpeed * 0.9)
  decel: 0,               // filled in below (-maxSpeed / 6)
  offroadDecel: 0,        // filled in below (-maxSpeed / 1.6)
  offroadLimit: 0,        // filled in below (maxSpeed / 3.2)
  centrifugal: 0.32,      // how hard curves push the car outward
  steerRate: 2.6,         // lateral speed factor

  // Race rules.
  totalLaps: 3,
  nitroMax: 100,
  nitroDrain: 34,         // nitro spent per second while active
  nitroRefill: 3.5,       // nitro regained per second while idle
  nitroLapBonus: 25,      // nitro refunded when a lap is completed
  nitroTopBoost: 1.22,    // top-speed multiplier while nitro is active

  // Golden-hour palette.
  palette: {
    skyTop: '#2c4f9e', skyMid: '#e08a4e', skyBot: '#f7c873',
    sunCore: '#fff3c4', sunGlow: 'rgba(255,214,110,0.55)',
    mountainFar: '#6b5a8a', mountainNear: '#4a3a68',
    grassDark: '#3d9b4f', grassLight: '#46b45c',
    roadDark: '#45454e', roadLight: '#4e4e57',
    rumbleDark: '#d93939', rumbleLight: '#f0ead8',
    lane: '#ffd94a', sand: '#d9b380',
    hudPanel: 'rgba(10,14,28,0.58)',
    accent: '#ffb03a', accentSoft: '#ffd166',
    textMain: '#ffffff', textDim: '#c7d3e8', textFaint: '#9fb4d8',
    good: '#7cfc9a', bad: '#ff5a5a', nitro: '#2ec4ff', nitroHot: '#ff7b00'
  }
};

// Derived values.
CFG.camDepth = 1 / Math.tan((CFG.fov / 2) * Math.PI / 180);
CFG.playerZ = CFG.camH * CFG.camDepth;
CFG.accel = CFG.maxSpeed / 4.2;
CFG.brake = -CFG.maxSpeed * 0.9;
CFG.decel = -CFG.maxSpeed / 6;
CFG.offroadDecel = -CFG.maxSpeed / 1.6;
CFG.offroadLimit = CFG.maxSpeed / 3.2;
