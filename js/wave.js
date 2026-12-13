/* ==========================================================================
   Live 2-D wave equation:  u_tt = c² Δu   (finite differences, leapfrog,
   first-order Mur absorbing boundaries), rendered as a 3-D wireframe
   surface in perspective on a plain <canvas>. No dependencies.

   Usage:  <canvas id="wave"></canvas>            — full hero surface
           <canvas id="wave" data-variant="banner"> — smaller page banner
   Move the pointer across the surface to disturb the membrane.
   Line colours are read from the --wave-* variables in css/style.css.
   ========================================================================== */

(function () {
  "use strict";

  var canvas = document.getElementById("wave");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var banner = canvas.dataset.variant === "banner";
  var motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var paused = motion.matches, visible = true;
  var clock = 0, lastFrame = 0, rafId = 0;

  /* ---------------- simulation state ---------------- */

  var N = banner ? 64 : 88;         // grid points per side
  var K = 0.19;                     // c²·Δt²/Δx²  (CFL: must be < 0.5)
  var DAMP = 0.9975;                // per-step energy loss
  var MUR = (Math.sqrt(K) - 1) / (Math.sqrt(K) + 1);

  var u0 = new Float32Array(N * N); // u at t-1
  var u1 = new Float32Array(N * N); // u at t
  var u2 = new Float32Array(N * N); // u at t+1

  function drop(ci, cj, amp, r) {
    var r2 = r * r;
    var i0 = Math.max(1, Math.floor(ci - r * 2)), i1e = Math.min(N - 2, Math.ceil(ci + r * 2));
    var j0 = Math.max(1, Math.floor(cj - r * 2)), j1e = Math.min(N - 2, Math.ceil(cj + r * 2));
    for (var i = i0; i <= i1e; i++) {
      for (var j = j0; j <= j1e; j++) {
        var d2 = (i - ci) * (i - ci) + (j - cj) * (j - cj);
        var g = amp * Math.exp(-d2 / r2);
        u1[i * N + j] += g;
        u0[i * N + j] += g;          // zero initial velocity
      }
    }
  }

  function step() {
    var i, j, idx;
    for (i = 1; i < N - 1; i++) {
      var row = i * N;
      for (j = 1; j < N - 1; j++) {
        idx = row + j;
        var lap = u1[idx - 1] + u1[idx + 1] + u1[idx - N] + u1[idx + N] - 4 * u1[idx];
        u2[idx] = (2 * u1[idx] - u0[idx] + K * lap) * DAMP;
      }
    }
    // first-order Mur absorbing edges (waves leave instead of bouncing)
    for (i = 1; i < N - 1; i++) {
      u2[i * N] = u1[i * N + 1] + MUR * (u2[i * N + 1] - u1[i * N]);
      u2[i * N + N - 1] = u1[i * N + N - 2] + MUR * (u2[i * N + N - 2] - u1[i * N + N - 1]);
      u2[i] = u1[N + i] + MUR * (u2[N + i] - u1[i]);
      u2[(N - 1) * N + i] = u1[(N - 2) * N + i] + MUR * (u2[(N - 2) * N + i] - u1[(N - 1) * N + i]);
    }
    var tmp = u0; u0 = u1; u1 = u2; u2 = tmp;
  }

  /* ---------------- projection ---------------- */

  var W = 0, H = 0, dpr = 1;
  var px = new Float32Array(N * N);
  var py = new Float32Array(N * N);
  var perspective = new Float32Array(N * N);

  var HEIGHT = banner ? 0.42 : 0.5;  // world height per unit of u
  var pointerX = 0, pointerY = 0;    // -1..1 parallax

  // Low "landscape" camera: eye slightly above the membrane looking toward
  // a high horizon, grid wider than the viewport so it spills past the edges.
  function project(t) {
    var yaw = -0.26 + Math.sin(t * 0.00005) * 0.07 + pointerX * 0.05;
    var cy = Math.cos(yaw), sy = Math.sin(yaw);
    var camH0 = banner ? 0.78 : 0.95;
    var camH = camH0 + pointerY * 0.06;
    var D = banner ? 2.1 : 2.35;                 // camera distance to grid centre
    var SX = 2.6, SY = banner ? 1.6 : 1.55;      // world half-extents
    var f = Math.min(W * 0.75, H * 1.15);
    var cxs = W * 0.5;
    // hero: far edge of the membrane ~18% down the canvas on any aspect
    // ratio (on phones f is set by the narrow width, which flattens depth)
    var horizon = banner ? 0 : H * 0.18 - camH0 * f / (D + SY);
    var inv = 2 / (N - 1);

    for (var i = 0; i < N; i++) {
      var Y = (i * inv - 1) * SY;
      for (var j = 0; j < N; j++) {
        var X = (j * inv - 1) * SX;
        var Z = u1[i * N + j] * HEIGHT;
        var x1 = X * cy - Y * sy;
        var y1 = X * sy + Y * cy;
        var d = y1 + D;
        if (d < 0.2) d = 0.2;
        var s = f / d;
        var idx = i * N + j;
        perspective[idx] = s;
        px[idx] = cxs + x1 * s;
        py[idx] = horizon + (camH - Z) * s;
      }
    }
  }

  /* ---------------- drawing ---------------- */

  // "r, g, b" triplets from CSS; the fallbacks match the default palette
  function readRGB(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name);
    var m = v && v.match(/(\d+)\D+(\d+)\D+(\d+)/);
    return m ? [+m[1], +m[2], +m[3]] : fallback;
  }
  var NEAR, FAR, DEPTH_STYLE;
  function palette() {
    NEAR = readRGB("--wave-near", [15, 125, 106]);
    FAR = readRGB("--wave-far", [90, 73, 201]);
    DEPTH_STYLE = "rgba(" + readRGB("--wave-depth", [60, 80, 120]).join(",") + ",0.08)";
  }

  // near colour → far colour across depth
  function rowColor(k, alpha) {
    var r = Math.round(NEAR[0] + (FAR[0] - NEAR[0]) * k);
    var g = Math.round(NEAR[1] + (FAR[1] - NEAR[1]) * k);
    var b = Math.round(NEAR[2] + (FAR[2] - NEAR[2]) * k);
    return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
  }

  // ink on paper: dark translucent lines, nearer rows stronger
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;

    var i, j, idx;
    // lines along x (rows) — the main "sheet", far to near
    for (i = N - 1; i >= 0; i--) {
      var k = i / (N - 1);                 // 0 = near, 1 = far
      ctx.strokeStyle = rowColor(k, (banner ? 0.16 : 0.10) + 0.40 * (1 - k));
      ctx.beginPath();
      idx = i * N;
      ctx.moveTo(px[idx], py[idx]);
      for (j = 1; j < N; j++) ctx.lineTo(px[idx + j], py[idx + j]);
      ctx.stroke();
    }
    // converging depth-lines
    ctx.strokeStyle = DEPTH_STYLE;
    for (j = 0; j < N; j += 4) {
      ctx.beginPath();
      ctx.moveTo(px[j], py[j]);
      for (i = 1; i < N; i++) ctx.lineTo(px[i * N + j], py[i * N + j]);
      ctx.stroke();
    }
  }

  /* ---------------- sizing ---------------- */

  function resize() {
    var rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width;
    H = rect.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    project(clock);
    draw();
  }

  /* ---------------- pointer interaction ---------------- */

  var lastPX = -1, lastPY = -1, lastMove = 0, lastAuto = 0;

  // Recover the point on the moving, projected mesh. Depth-correct
  // interpolation lets a tap land between grid nodes. If several folds
  // overlap, the one nearest the camera receives the disturbance.
  function surfacePoint(x, y) {
    var result = null, bestScale = 0, closest = 24 * 24;
    function triangle(a, b, c) {
      var bx = px[b]-px[a], by = py[b]-py[a];
      var cx = px[c]-px[a], cy = py[c]-py[a];
      var det = bx*cy - by*cx;
      if (Math.abs(det) < 1e-8) return;
      var dx = x-px[a], dy = y-py[a];
      var v = (dx*cy - dy*cx)/det;
      var w = (dy*bx - dx*by)/det;
      if (v < 0 || w < 0 || v+w > 1) return;
      var u = (1-v-w)*perspective[a];
      v *= perspective[b];
      w *= perspective[c];
      var scale = u+v+w;
      if (scale <= bestScale) return;
      bestScale = scale;
      result = {
        row: (u*Math.floor(a/N) + v*Math.floor(b/N) + w*Math.floor(c/N))/scale,
        col: (u*(a%N) + v*(b%N) + w*(c%N))/scale
      };
    }
    for (var i = 0; i < N; i++) {
      for (var j = 0; j < N; j++) {
        var k = i*N+j;
        if (!bestScale) {
          var dx = x-px[k], dy = y-py[k], distance = dx*dx+dy*dy;
          if (distance < closest) {
            closest = distance;
            result = { row:i, col:j };
          }
        }
        if (j === N-1 || i === N-1) continue;
        if (x < Math.min(px[k],px[k+1],px[k+N],px[k+N+1]) ||
            x > Math.max(px[k],px[k+1],px[k+N],px[k+N+1])) continue;
        triangle(k,k+1,k+N);
        triangle(k+N+1,k+N,k+1);
      }
    }
    return result;
  }

  function onPointerMove(e) {
    if (paused || clock-lastMove < 16) return;
    var rect = canvas.getBoundingClientRect();
    var x = e.clientX - rect.left, y = e.clientY - rect.top;
    pointerX = (x / rect.width) * 2 - 1;
    pointerY = (y / rect.height) * 2 - 1;
    var now = clock;
    var speed = 1;
    if (lastPX >= 0) {
      var dt = Math.max(now - lastMove, 1);
      speed = Math.min(Math.hypot(x - lastPX, y - lastPY) / dt, 3);
    }
    lastPX = x; lastPY = y; lastMove = now;

    var point = surfacePoint(x, y);
    if (point) {
      drop(point.row, point.col, -0.28 * (0.4 + speed * 0.4), 2.2);
    }
  }

  function onPointerDown(e) {
    if (paused || e.button !== 0) return;
    var rect = canvas.getBoundingClientRect();
    var point = surfacePoint(e.clientX - rect.left, e.clientY - rect.top);
    if (point) {
      drop(point.row, point.col, -1.4, 3.2);
      lastMove = clock;
    }
  }

  canvas.addEventListener("pointermove", onPointerMove, { passive: true });
  canvas.addEventListener("pointerdown", onPointerDown, { passive: true });

  /* ---------------- rain + main loop ---------------- */

  function randomDrop(amp) {
    var m = 10;
    drop(m + ((Math.random() * (N - 2 * m)) | 0),
         m + ((Math.random() * (N - 2 * m)) | 0),
         amp || (-0.8 - Math.random() * 1.2),
         2.6 + Math.random() * 1.8);
  }

  // Keep the live site's 60 Hz simulation speed across refresh rates.
  var interval = 1000/60, remainder = 0;
  function frame(t) {
    rafId = requestAnimationFrame(frame);
    remainder += Math.max(0, Math.min(t-lastFrame, 100));
    lastFrame = t;
    if (remainder < interval) return;
    while (remainder >= interval) {
      clock += interval;
      remainder -= interval;
      if (clock-lastMove > 2200 && clock-lastAuto > 1400 + Math.random()*1200) {
        randomDrop();
        lastAuto = clock;
      }
      step();
    }
    project(clock);
    draw();
  }

  var kk = document.documentElement.lang === "kk";
  var button = document.createElement("button");
  button.className = "motion";
  button.type = "button";
  document.querySelector(".wave-controls").append(button);

  function update() {
    cancelAnimationFrame(rafId);
    if (!paused && visible && !document.hidden) {
      lastFrame = performance.now();
      rafId = requestAnimationFrame(frame);
    }
    button.title = paused ? (kk ? "Толқынды ойнату" : "Play wave animation")
                          : (kk ? "Толқынды тоқтату" : "Pause wave animation");
    button.setAttribute("aria-label", button.title);
    var path = paused ? "M6 3L21 12L6 21Z" : "M5 4h5v16H5zM14 4h5v16h-5z";
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + path + '"/></svg>';
  }

  button.addEventListener("click", function () { paused = !paused; update(); });
  motion.addEventListener("change", function () { paused = motion.matches; update(); });
  document.addEventListener("themechange", function () { palette(); draw(); });
  document.addEventListener("visibilitychange", update);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      update();
    }).observe(canvas);
  }
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);

  palette();
  randomDrop(-1.2);
  randomDrop(-0.8);
  if (paused) {
    // Settle into a static surface for visitors requesting reduced motion.
    for (var s = 0; s < 140; s++) {
      if (s === 60) randomDrop(-0.9);
      step();
    }
  }
  resize();
  update();
})();
