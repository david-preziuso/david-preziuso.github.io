// Hero background: a "constellation organized by a matrix".
//
// Each point carries a fixed feature vector phi = [u | onehot(k) (x) g | onehot(k)]:
//   u  - its uniform scatter position (3)
//   g  - a standard-normal draw (3), placed in the block of its cluster k
//   onehot(k) - which of the K clusters it belongs to (K)
// Its 3D position is one matrix times that vector: x = M(t) . phi, where M(t) goes
// linearly from M0 = [I | 0 | 0] (uniform scatter) to M1 = [0 | L_1 .. L_K | c_1 .. c_K]
// (Gaussian cluster k with shape L_k around center c_k). A plain 3x3 map can't do this:
// a linear map of a uniform cloud is one stretched box, never several clusters. Lifting
// each point into a feature space first (like an embedding) keeps the transform honestly
// linear in phi. After the intro, the clusters turn slowly under rotation matrices and
// are drawn with perspective. Purely decorative; the page is unchanged without it.
(function () {
  "use strict";

  // Tuning
  var POINT_COUNT = 320; // points on wide screens
  var POINT_COUNT_SMALL = 170; // points below SMALL_SCREEN px
  var SMALL_SCREEN = 640;
  var CLUSTERS = 6;
  var ACCENT_SHARE = 0.08; // share of points in the accent color
  var OPACITY_MIN = 0.25; // far points
  var OPACITY_MAX = 0.55; // near points
  var ROTATION_SPEED = 0.045; // radians per second around the vertical axis
  var TILT = 0.38; // fixed tilt around the horizontal axis, radians
  var INTRO_MS = 2000;
  var NEIGHBORS = 5; // cursor lines
  var LINE_OPACITY = 0.4;
  var LINE_FADE_PX = 320; // cursor lines fade out by this distance
  var CAMERA = 3.2; // perspective distance; smaller exaggerates depth
  var FPS = 30; // ambient frame cap

  var section = document.getElementById("about");
  var canvas = section && section.querySelector(".hero-constellation");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Small 3x3 matrix helpers (row-major arrays of 9)
  function mat3Mul(a, b) {
    var r = new Array(9);
    for (var i = 0; i < 3; i++)
      for (var j = 0; j < 3; j++)
        r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
    return r;
  }
  function rotX(t) {
    var c = Math.cos(t), s = Math.sin(t);
    return [1, 0, 0, 0, c, -s, 0, s, c];
  }
  function rotY(t) {
    var c = Math.cos(t), s = Math.sin(t);
    return [c, 0, s, 0, 1, 0, -s, 0, c];
  }
  var TILT_MATRIX = rotX(TILT);

  // Seeded random numbers, so the constellation looks the same on every visit
  var seed = 20261208;
  function rand() {
    seed = (seed + 0x6d2b79f5) | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function gauss() {
    return Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
  }

  var count = window.innerWidth < SMALL_SCREEN ? POINT_COUNT_SMALL : POINT_COUNT;
  var D = 3 + 4 * CLUSTERS; // feature dimension: u (3) + K blocks of g (3K) + onehot (K)

  // Final matrix M1 (3 x D): zero on u, cluster shapes L_k, then cluster centers c_k
  var M1 = new Float32Array(3 * D);
  for (var k = 0; k < CLUSTERS; k++) {
    var cx = -0.95 + (1.9 * (k + 0.5)) / CLUSTERS + (rand() - 0.5) * 0.25;
    var center = [cx, (rand() - 0.5) * 0.9, (rand() - 0.5) * 1.3];
    var spread = 0.07 + rand() * 0.09;
    // Lower-triangular L_k gives each cluster its own stretched, tilted shape
    var L = [spread * (0.8 + rand() * 0.8), 0, 0,
      (rand() - 0.5) * spread, spread * (0.6 + rand() * 0.6), 0,
      (rand() - 0.5) * spread, (rand() - 0.5) * spread, spread * (0.6 + rand() * 0.8)];
    for (var r = 0; r < 3; r++) {
      for (var c = 0; c < 3; c++) M1[r * D + 3 + 3 * k + c] = L[r * 3 + c];
      M1[r * D + 3 + 3 * CLUSTERS + k] = center[r];
    }
  }
  // Start matrix M0 = [I | 0 | 0]
  var M0 = new Float32Array(3 * D);
  M0[0] = M0[D + 1] = M0[2 * D + 2] = 1;

  // Feature vectors, one row of D per point
  var phi = new Float32Array(count * D);
  var accent = new Uint8Array(count);
  for (var p = 0; p < count; p++) {
    var row = p * D;
    var kk = Math.floor(rand() * CLUSTERS);
    phi[row] = rand() * 2 - 1;
    phi[row + 1] = rand() * 2 - 1;
    phi[row + 2] = rand() * 2 - 1;
    for (var d = 0; d < 3; d++) phi[row + 3 + 3 * kk + d] = gauss();
    phi[row + 3 + 3 * CLUSTERS + kk] = 1;
    accent[p] = rand() < ACCENT_SHARE ? 1 : 0;
  }

  var M = new Float32Array(3 * D);
  var world = new Float32Array(count * 3);
  // x = M(t) . phi for every point, with M(t) = (1 - t) M0 + t M1.
  // Skipped once t stops changing (after the intro the result is fixed).
  var lastT = -1;
  function transform(t) {
    if (t === lastT) return;
    lastT = t;
    for (var i = 0; i < 3 * D; i++) M[i] = (1 - t) * M0[i] + t * M1[i];
    for (var q = 0; q < count; q++) {
      var o = q * D;
      for (var r2 = 0; r2 < 3; r2++) {
        var sum = 0, m = r2 * D;
        for (var j = 0; j < D; j++) sum += M[m + j] * phi[o + j];
        world[q * 3 + r2] = sum;
      }
    }
  }

  function cssColor(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }
  var baseColor = cssColor("--constellation", "#94a3b8");
  var accentColor = cssColor("--accent", "#f97316");

  var width = 0, height = 0;
  var screenX = new Float32Array(count), screenY = new Float32Array(count);
  var pointer = null;
  var dpr = 0;

  function resize() {
    var nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    // Resizing the canvas clears and reallocates it, so skip it when nothing changed
    if (nextDpr === dpr && section.clientWidth === width && section.clientHeight === height) return;
    dpr = nextDpr;
    width = section.clientWidth;
    height = section.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw(t, angle) {
    transform(t);
    var R = mat3Mul(rotY(angle), TILT_MATRIX);
    var sx = width * 0.47, sy = height * 0.44;
    ctx.clearRect(0, 0, width, height);
    for (var q = 0; q < count; q++) {
      var x = world[q * 3], y = world[q * 3 + 1], z = world[q * 3 + 2];
      var rx = R[0] * x + R[1] * y + R[2] * z;
      var ry = R[3] * x + R[4] * y + R[5] * z;
      var rz = R[6] * x + R[7] * y + R[8] * z;
      var f = CAMERA / (CAMERA + rz); // perspective: nearer points (rz < 0) grow
      screenX[q] = width / 2 + rx * f * sx;
      screenY[q] = height / 2 + ry * f * sy;
      var near = Math.min(1, Math.max(0, (1 - rz) / 2));
      ctx.globalAlpha = OPACITY_MIN + (OPACITY_MAX - OPACITY_MIN) * near;
      ctx.fillStyle = accent[q] ? accentColor : baseColor;
      ctx.beginPath();
      ctx.arc(screenX[q], screenY[q], 1 + 1.4 * near * f, 0, Math.PI * 2);
      ctx.fill();
    }
    if (pointer) drawNeighbors();
    ctx.globalAlpha = 1;
  }

  // Cursor lines to the nearest projected points, faded by distance.
  // Keeps the closest NEIGHBORS in sorted fixed-size arrays (insertion shift).
  var bestIndex = new Int32Array(NEIGHBORS), bestDist = new Float32Array(NEIGHBORS);
  function drawNeighbors() {
    var found = 0;
    for (var q = 0; q < count; q++) {
      var dx = screenX[q] - pointer.x, dy = screenY[q] - pointer.y;
      var dist = dx * dx + dy * dy;
      if (found === NEIGHBORS && dist >= bestDist[NEIGHBORS - 1]) continue;
      var slot = found < NEIGHBORS ? found++ : NEIGHBORS - 1;
      while (slot > 0 && bestDist[slot - 1] > dist) {
        bestDist[slot] = bestDist[slot - 1];
        bestIndex[slot] = bestIndex[slot - 1];
        slot--;
      }
      bestDist[slot] = dist;
      bestIndex[slot] = q;
    }
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 0.75;
    for (var n = 0; n < found; n++) {
      ctx.globalAlpha = LINE_OPACITY * Math.max(0, 1 - Math.sqrt(bestDist[n]) / LINE_FADE_PX);
      ctx.beginPath();
      ctx.moveTo(pointer.x, pointer.y);
      ctx.lineTo(screenX[bestIndex[n]], screenY[bestIndex[n]]);
      ctx.stroke();
    }
  }

  function ease(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  // Animation: clock only advances while the hero is visible and the tab is shown
  var clock = reduceMotion ? INTRO_MS : 0;
  var last = 0, lastDraw = 0, frame = 0, onScreen = true;
  function render() {
    var t = Math.min(1, clock / INTRO_MS);
    var spin = Math.max(0, clock - INTRO_MS) / 1000;
    draw(ease(t), spin * ROTATION_SPEED);
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    clock += Math.min(now - (last || now), 100);
    last = now;
    // Full frame rate during the intro, capped afterwards
    if (clock > INTRO_MS && now - lastDraw < 1000 / FPS - 2) return;
    lastDraw = now;
    render();
  }
  function start() {
    if (reduceMotion || frame || !onScreen || document.hidden) return;
    last = 0;
    frame = requestAnimationFrame(tick);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  // Redraw once when nothing is animating (reduced motion, resize, pointer)
  var pending = 0;
  function redraw() {
    if (frame || pending) return;
    pending = requestAnimationFrame(function () {
      pending = 0;
      render();
    });
  }

  // Debounced resize; the hero's height also changes when fonts load or text wraps
  var resizeTimer = 0;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      resize();
      redraw();
    }, 150);
  }
  if ("ResizeObserver" in window) new ResizeObserver(onResize).observe(section);
  else window.addEventListener("resize", onResize);
  // A move to a screen with another pixel density changes no size, so watch it too
  function watchDensity() {
    var query = window.matchMedia("(resolution: " + (window.devicePixelRatio || 1) + "dppx)");
    if (!query.addEventListener) return;
    query.addEventListener("change", function () {
      onResize();
      watchDensity();
    }, { once: true });
  }
  watchDensity();
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else start();
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      onScreen = entries[0].isIntersecting;
      if (onScreen) start();
      else stop();
    }).observe(section);
  }
  if (finePointer) {
    section.addEventListener("pointermove", function (e) {
      var box = canvas.getBoundingClientRect();
      pointer = pointer || { x: 0, y: 0 };
      pointer.x = e.clientX - box.left;
      pointer.y = e.clientY - box.top;
      redraw();
    });
    section.addEventListener("pointerleave", function () {
      pointer = null;
      redraw();
    });
  }

  resize();
  render();
  start();
})();
