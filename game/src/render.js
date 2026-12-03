// Velocity Rush — rendering: projection, road, scenery, cars, effects.
// Everything drawn is procedural canvas shapes; the game loads no images.
// renderWorld() is the single entry point; it draws the title screen or
// the race, then the player car, then the HUD (hud.js).

var particles = [];

function project(p, camX, camY, camZ) {
  p.camera.x = p.world.x - camX;
  p.camera.y = p.world.y - camY;
  p.camera.z = p.world.z - camZ;
  p.screen.scale = CFG.camDepth / Math.max(1, p.camera.z);
  p.screen.x = Math.round(W / 2 + p.screen.scale * p.camera.x * W / 2);
  p.screen.y = Math.round(H / 2 - p.screen.scale * p.camera.y * H / 2);
  p.screen.w = Math.round(p.screen.scale * CFG.roadHalf * W / 2);
}

function polygon(x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

function drawMountains(off, baseY, color, amp) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  var x = -off;
  while (x < W + 200) {
    ctx.lineTo(x + 90, baseY - amp * (0.6 + 0.4 * Math.sin(x * 0.013)));
    ctx.lineTo(x + 180, baseY);
    x += 180;
  }
  ctx.lineTo(W, baseY);
  ctx.lineTo(W, H * 0.55);
  ctx.lineTo(0, H * 0.55);
  ctx.closePath();
  ctx.fill();
}

function drawSky() {
  var pal = CFG.palette;
  var g = ctx.createLinearGradient(0, 0, 0, H * 0.55);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(0.6, pal.skyMid);
  g.addColorStop(1, pal.skyBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H * 0.55);
  // Low golden sun.
  var sunX = W * 0.78, sunY = H * 0.16;
  var sg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 95);
  sg.addColorStop(0, 'rgba(255,243,196,0.95)');
  sg.addColorStop(0.25, pal.sunGlow);
  sg.addColorStop(1, 'rgba(255,214,110,0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 95, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.sunCore;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds, lit warm from below.
  ctx.fillStyle = 'rgba(255,236,205,0.85)';
  var t = Race.frame * 0.00012;
  for (var i = 0; i < 5; i++) {
    var cx = ((i * 230 + t * W * (1 + i * 0.3)) % (W + 260)) - 130;
    var cy = 42 + i * 22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34, cy + 5, 36, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 36, cy + 6, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Two mountain layers, parallaxed by the accumulated curve.
  var off = ((-Race.camCurve * 260) % W + W) % W;
  drawMountains(off, H * 0.52, pal.mountainFar, 90);
  drawMountains((off + W * 0.45) % W, H * 0.52, pal.mountainNear, 64);
}

function renderSegment(seg) {
  var pal = CFG.palette;
  var p1 = seg.p1, p2 = seg.p2;
  var dark = seg.band === 'dark';
  ctx.fillStyle = dark ? pal.grassDark : pal.grassLight;
  ctx.fillRect(0, p2.screen.y, W, p1.screen.y - p2.screen.y);
  var x1 = p1.screen.x, y1 = p1.screen.y, w1 = p1.screen.w;
  var x2 = p2.screen.x, y2 = p2.screen.y, w2 = p2.screen.w;
  polygon(x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, dark ? pal.roadDark : pal.roadLight);
  // Rumble strips.
  var r1 = w1 / Math.max(5, CFG.lanes), r2 = w2 / Math.max(5, CFG.lanes);
  polygon(x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2, dark ? pal.rumbleDark : pal.rumbleLight);
  polygon(x1 + w1 + r1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 + r2, y2, dark ? pal.rumbleDark : pal.rumbleLight);
  // Lane dashes, only on the dark bands so they read as dashes.
  if (dark) {
    for (var l = 1; l < CFG.lanes; l++) {
      var lx1 = x1 - w1 + (2 * w1 * l) / CFG.lanes;
      var lx2 = x2 - w2 + (2 * w2 * l) / CFG.lanes;
      var lw1 = Math.max(1, w1 / 160), lw2 = Math.max(1, w2 / 160);
      polygon(lx1 - lw1, y1, lx1 + lw1, y1, lx2 + lw2, y2, lx2 - lw2, y2, pal.lane);
    }
  }
  // Chequered start/finish line on the first and last segments.
  if (seg.index < 3 || seg.index > segments.length - 3) {
    var sw = w1 * 0.92;
    ctx.fillStyle = '#fff';
    var cols = 8, c;
    for (c = 0; c < cols; c++) {
      if (c % 2 === 0) ctx.fillRect(x1 - sw + (2 * sw * c) / cols, y1 - 2, (2 * sw) / cols / 2, 4);
    }
  }
}

// One roadside prop, drawn at the segment's projected position.
function drawSprite(sprite, seg, clipY) {
  var baseScale = seg.p1.screen.scale;
  var offX = seg.p1.screen.x + baseScale * sprite.offset * CFG.roadHalf * W / 2;
  var destW, destH, destX, destY;
  if (sprite.type === 'tree' || sprite.type === 'tree2' || sprite.type === 'pine') {
    destH = baseScale * 3400 * sprite.scale;
    destW = destH * 0.7;
    destX = offX - destW / 2;
    destY = seg.p1.screen.y - destH;
    if (destY > clipY || destH < 2) return;
    ctx.save();
    if (sprite.type === 'pine') {
      ctx.fillStyle = '#1d6b33';
      ctx.beginPath();
      ctx.moveTo(offX, destY);
      ctx.lineTo(offX - destW / 2, destY + destH * 0.8);
      ctx.lineTo(offX + destW / 2, destY + destH * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#27a34a';
      ctx.beginPath();
      ctx.moveTo(offX, destY + destH * 0.25);
      ctx.lineTo(offX - destW * 0.38, destY + destH * 0.85);
      ctx.lineTo(offX + destW * 0.38, destY + destH * 0.85);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(offX - destW * 0.06, destY + destH * 0.62, destW * 0.12, destH * 0.38);
      ctx.fillStyle = sprite.type === 'tree' ? '#2fae4e' : '#8bc34a';
      ctx.beginPath();
      ctx.arc(offX, destY + destH * 0.38, destW * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(offX - destW * 0.24, destY + destH * 0.52, destW * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(offX + destW * 0.24, destY + destH * 0.52, destW * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (sprite.type === 'rock') {
    destH = baseScale * 1400 * sprite.scale;
    destW = destH * 1.2;
    destX = offX - destW / 2;
    destY = seg.p1.screen.y - destH;
    if (destY > clipY || destH < 2) return;
    ctx.fillStyle = '#8d8d94';
    ctx.beginPath();
    ctx.moveTo(destX, destY + destH);
    ctx.lineTo(destX + destW * 0.2, destY + destH * 0.25);
    ctx.lineTo(destX + destW * 0.65, destY);
    ctx.lineTo(destX + destW, destY + destH * 0.6);
    ctx.lineTo(destX + destW, destY + destH);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a9a9b0';
    ctx.beginPath();
    ctx.moveTo(destX + destW * 0.2, destY + destH * 0.25);
    ctx.lineTo(destX + destW * 0.65, destY);
    ctx.lineTo(destX + destW * 0.8, destY + destH * 0.5);
    ctx.lineTo(destX + destW * 0.45, destY + destH * 0.6);
    ctx.closePath();
    ctx.fill();
  } else if (sprite.type === 'billboard') {
    destH = baseScale * 4200 * sprite.scale;
    destW = destH * 1.8;
    destX = offX - destW / 2;
    destY = seg.p1.screen.y - destH;
    if (destY > clipY || destH < 2) return;
    ctx.fillStyle = '#333';
    ctx.fillRect(offX - 3, destY + destH * 0.55, 6, destH * 0.45);
    ctx.fillStyle = '#14213d';
    ctx.fillRect(destX, destY, destW, destH * 0.55);
    ctx.strokeStyle = '#ffb03a';
    ctx.lineWidth = Math.max(1, destH * 0.012);
    ctx.strokeRect(destX, destY, destW, destH * 0.55);
    ctx.fillStyle = '#ffb03a';
    ctx.font = 'bold ' + Math.max(6, destH * 0.16) + 'px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('VELOCITY', offX, destY + destH * 0.24);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold ' + Math.max(5, destH * 0.11) + 'px Arial';
    ctx.fillText('RUSH', offX, destY + destH * 0.42);
  } else if (sprite.type === 'gantry') {
    destH = baseScale * 5200;
    destW = baseScale * CFG.roadHalf * 2 * W / 2 * 1.08;
    destX = seg.p1.screen.x - destW / 2;
    destY = seg.p1.screen.y - destH;
    if (destH < 4) return;
    ctx.fillStyle = '#222';
    ctx.fillRect(destX, destY, destW * 0.03, destH);
    ctx.fillRect(destX + destW * 0.97, destY, destW * 0.03, destH);
    ctx.fillStyle = '#14213d';
    ctx.fillRect(destX, destY, destW, destH * 0.2);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold ' + Math.max(8, destH * 0.11) + 'px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('VELOCITY RUSH', seg.p1.screen.x, destY + destH * 0.15);
    ctx.fillStyle = '#ffb03a';
    for (var i = 0; i < 10; i++) {
      ctx.fillRect(destX + (destW * i) / 10, destY + destH * 0.2, destW / 20, destH * 0.03);
    }
  }
}

// A rear-view car: shadow, wheels, body, cabin, spoiler, taillights,
// exhaust, and a nitro flame when it is burning.
function drawCarShape(x, y, w, h, color, isPlayer, nitro) {
  ctx.save();
  ctx.translate(x, y);
  var bw = w, bh = h;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, bh * 0.06, bw * 0.52, bh * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.fillRect(-bw * 0.52, -bh * 0.28, bw * 0.14, bh * 0.5);
  ctx.fillRect(bw * 0.38, -bh * 0.28, bw * 0.14, bh * 0.5);
  var grad = ctx.createLinearGradient(0, -bh * 0.5, 0, bh * 0.5);
  grad.addColorStop(0, color);
  grad.addColorStop(1, shadeHex(color, -40));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-bw * 0.42, bh * 0.42);
  ctx.lineTo(-bw * 0.48, -bh * 0.1);
  ctx.lineTo(-bw * 0.36, -bh * 0.42);
  ctx.lineTo(bw * 0.36, -bh * 0.42);
  ctx.lineTo(bw * 0.48, -bh * 0.1);
  ctx.lineTo(bw * 0.42, bh * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(20,30,50,0.9)';
  ctx.beginPath();
  ctx.moveTo(-bw * 0.3, -bh * 0.38);
  ctx.lineTo(bw * 0.3, -bh * 0.38);
  ctx.lineTo(bw * 0.26, -bh * 0.1);
  ctx.lineTo(-bw * 0.26, -bh * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(-bw * 0.3, -bh * 0.38, bw * 0.6, bh * 0.05);
  ctx.fillStyle = shadeHex(color, -60);
  ctx.fillRect(-bw * 0.46, -bh * 0.48, bw * 0.92, bh * 0.07);
  ctx.fillRect(-bw * 0.4, -bh * 0.44, bw * 0.05, bh * 0.08);
  ctx.fillRect(bw * 0.35, -bh * 0.44, bw * 0.05, bh * 0.08);
  ctx.fillStyle = '#ff2e2e';
  ctx.fillRect(-bw * 0.4, bh * 0.28, bw * 0.26, bh * 0.09);
  ctx.fillRect(bw * 0.14, bh * 0.28, bw * 0.26, bh * 0.09);
  ctx.fillStyle = '#444';
  ctx.fillRect(-bw * 0.12, bh * 0.4, bw * 0.07, bh * 0.05);
  ctx.fillRect(bw * 0.05, bh * 0.4, bw * 0.07, bh * 0.05);
  if (nitro) {
    var fl = bh * (0.35 + Math.random() * 0.3);
    var fg = ctx.createLinearGradient(0, bh * 0.42, 0, bh * 0.42 + fl);
    fg.addColorStop(0, '#ffe259');
    fg.addColorStop(0.5, '#ff7b00');
    fg.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-bw * 0.1, bh * 0.42);
    ctx.lineTo(0, bh * 0.42 + fl);
    ctx.lineTo(bw * 0.1, bh * 0.42);
    ctx.closePath();
    ctx.fill();
  }
  if (isPlayer) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold ' + Math.max(9, bh * 0.16) + 'px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('YOU', 0, -bh * 0.58);
  }
  ctx.restore();
}

// White streaks at the screen edges when the car is flat out.
function drawSpeedLines() {
  var ratio = Race.speed / CFG.maxSpeed;
  if (ratio < 0.72 || Race.state !== 'race') return;
  var n = Math.floor((ratio - 0.7) * 40);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  var i, side, yy, len;
  for (i = 0; i < n; i++) {
    side = (Race.frame * 7 + i * 97) % 2 === 0 ? 0 : 1;
    yy = ((Race.frame * 3 + i * 53) % H);
    len = 20 + ((i * 31) % 50);
    ctx.beginPath();
    if (side === 0) { ctx.moveTo(0, yy); ctx.lineTo(len, yy); }
    else { ctx.moveTo(W, yy); ctx.lineTo(W - len, yy); }
    ctx.stroke();
  }
  ctx.restore();
}

// Dust puffs kicked up while the car is off the road.
function spawnDust() {
  if (!Race.offroad || Race.speed < 10 || Race.state !== 'race') return;
  if (particles.length > 60) return;
  particles.push({
    x: W / 2 + (Math.random() - 0.5) * 120,
    y: H - 60 + (Math.random() - 0.5) * 20,
    vx: (Math.random() - 0.5) * 2,
    vy: -0.5 - Math.random(),
    life: 1,
    size: 6 + Math.random() * 10
  });
}

function drawParticles(dt) {
  spawnDust();
  ctx.save();
  for (var i = particles.length - 1; i >= 0; i--) {
    var p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= dt * 1.4;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    ctx.fillStyle = 'rgba(217,179,128,' + (p.life * 0.5) + ')';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (1.6 - p.life * 0.6), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// The whole world: sky, road, scenery, rivals, player car, effects.
function renderWorld(dt) {
  ctx.clearRect(0, 0, W, H);
  if (Race.state === 'title') { drawTitle(); return; }
  drawSky();
  var baseSeg = findSeg(Race.playerZ);
  var basePct = (Race.playerZ % CFG.segLen) / CFG.segLen;
  var playerSeg = findSeg(Race.playerZ + CFG.playerZ);
  var playerPct = ((Race.playerZ + CFG.playerZ) % CFG.segLen) / CFG.segLen;
  var playerY = lerp(playerSeg.p1.world.y, playerSeg.p2.world.y, playerPct);
  // The camera sits on the road centre at its own z, plus the player's
  // lateral offset. The segments already carry the centre x (stitched from
  // the curves in track.js), so no extra curve accumulation is needed here:
  // adding one would shift the road twice and push it off-screen in bends.
  var camRoadX = lerp(playerSeg.p1.world.x, playerSeg.p2.world.x, playerPct);
  var camX = camRoadX + Race.playerX * CFG.roadHalf;
  var camY = playerY + CFG.camH;
  var camZ = Race.playerZ + CFG.playerZ;
  var shakeX = Race.shake ? (Math.random() * 2 - 1) * Race.shake : 0;
  var shakeY = Race.shake ? (Math.random() * 2 - 1) * Race.shake : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);

  var maxY = H;
  var n, seg;
  for (n = 0; n < CFG.drawDist; n++) {
    seg = segments[(baseSeg.index + n) % segments.length];
    seg.clip = maxY;
    seg.looped = seg.index < baseSeg.index;
    seg.fog = 1;
    project(seg.p1, camX, camY, camZ - (seg.looped ? TRACK_LEN : 0));
    project(seg.p2, camX, camY, camZ - (seg.looped ? TRACK_LEN : 0));
    if (seg.p1.camera.z <= CFG.camDepth || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
    renderSegment(seg);
    maxY = seg.p2.screen.y;
  }
  // Rivals and scenery, far to near.
  for (var m = CFG.drawDist - 1; m >= 0; m--) {
    var s2 = segments[(baseSeg.index + m) % segments.length];
    for (var c = 0; c < Race.rivals.length; c++) {
      var o = Race.rivals[c];
      if (o.finished) continue;
      var oSeg = findSeg(o.z);
      if (oSeg.index !== s2.index) continue;
      var oScale = s2.p1.screen.scale;
      var oX = s2.p1.screen.x + oScale * o.offset * CFG.roadHalf * W / 2;
      var oY = s2.p1.screen.y;
      var oW = oScale * CFG.roadHalf * W / 2 * 0.42;
      var oH = oW * 0.62;
      if (oY > s2.clip || oH < 3) continue;
      drawCarShape(oX, oY, oW, oH, o.color, false, false);
    }
    for (var s = 0; s < s2.sprites.length; s++) {
      drawSprite(s2.sprites[s], s2, s2.clip);
    }
  }
  ctx.restore();

  // Player car, fixed to the bottom centre of the screen.
  var speedRatio = Race.speed / CFG.maxSpeed;
  var pw = W * 0.16 * (1 + speedRatio * 0.08);
  var ph = pw * 0.62;
  var bounce = Race.offroad && Race.speed > 10 ? (Math.random() * 2 - 1) * 1.5 : 0;
  drawCarShape(W / 2, H - ph * 0.55 + bounce, pw, ph, PLAYER_COLOR, true, Race.nitroActive);

  drawSpeedLines();
  drawParticles(dt);
  drawHUD();
  if (Race.state === 'countdown') drawCountdown();
  if (Race.state === 'paused') drawPaused();
  if (Race.state === 'finished') drawResults();
}
