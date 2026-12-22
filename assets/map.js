// The contour map on the home page: a made-up landscape where points roll downhill,
// the way training nudges a model toward lower error. Valleys are orange, peaks are blue.
//
// The landscape has a fixed shape. It is worked out once, drawn to the #map canvas, and CSS
// (object-fit: cover) crops it to the window, so resizing never squeezes or recalculates it.
// The rolling points are drawn on a second canvas on top.
{
  const map = document.querySelector("#map");
  const top = document.querySelector("#points");
  const g = top.getContext("2d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const WIDE = 1.6;              // landscape width; its height is 1, and all positions use these units
  const FOCUS = [0.78, 0.4];     // which part stays in view when cropped (same as object-position in style.css)
  const NX = 257, NY = 161, Q = 1 / (NY - 1); // sampling grid

  // Hills and valleys: x, y, height (negative is a valley), spread
  const bumps = [
    [1.25, 0.36, -1.25, 0.17], [0.8, 0.1, 0.8, 0.18], [1.63, 0.8, 0.95, 0.2], [0.88, 0.72, -0.65, 0.16],
    [1.54, 0.05, 0.55, 0.15], [0.32, 0.3, 0.5, 0.24], [0.19, 0.95, -0.5, 0.2], [1.18, 0.66, 0.3, 0.09],
  ];

  // ---------- The landscape, worked out once ----------
  const z = new Float32Array(NX * NY);
  for (const [bx, by, k, r] of bumps) {
    // A round hill is one curve across times one curve down, which keeps this quick.
    const curve = (n, at) => Float32Array.from({ length: n }, (_, i) => Math.exp(-((i * Q - at) ** 2) / (2 * r * r)));
    const across = curve(NX, bx), down = curve(NY, by);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) z[j * NX + i] += k * down[j] * across[i];
  }

  // Contour lines (marching squares): each square only looks at the levels that pass through it.
  const STEP = 0.07, contours = new Map();
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
    const a = z[j * NX + i], b = z[j * NX + i + 1], c = z[(j + 1) * NX + i + 1], d = z[(j + 1) * NX + i];
    const last = Math.ceil(Math.max(a, b, c, d) / STEP) - 1;
    for (let n = Math.ceil(Math.min(a, b, c, d) / STEP); n <= last; n++) {
      const level = n * STEP, p = [];
      if (a > level !== b > level) p.push(i + (level - a) / (b - a), j);
      if (b > level !== c > level) p.push(i + 1, j + (level - b) / (c - b));
      if (d > level !== c > level) p.push(i + (level - d) / (c - d), j + 1);
      if (a > level !== d > level) p.push(i, j + (level - a) / (d - a));
      if (!contours.has(n)) contours.set(n, new Path2D());
      const path = contours.get(n);
      for (let k = 0; k + 3 < p.length; k += 4) {
        path.moveTo(p[k] * Q, p[k + 1] * Q);
        path.lineTo(p[k + 2] * Q, p[k + 3] * Q);
      }
    }
  }

  // ---------- Drawing it ----------
  let colors, relief;
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // How far toward the valley (-1) or peak (1) color a height should go.
  const tone = (h) => Math.max(-1, Math.min(1, h < 0 ? h / 0.95 : h / 0.7));
  const side = (t) => (t < 0 ? colors.valley : colors.peak);

  // Read the theme's colors, tint low and high ground, and light the slopes from the top left.
  function paint() {
    const css = getComputedStyle(document.documentElement);
    const rgb = (name) => [1, 3, 5].map((i) => parseInt(css.getPropertyValue(name).trim().slice(i, i + 2), 16));
    colors = { valley: rgb("--map-valley"), mid: rgb("--map-mid"), peak: rgb("--map-peak"), bg: rgb("--bg"), point: rgb("--tx") };
    relief = document.createElement("canvas");
    relief.width = NX; relief.height = NY;
    const r = relief.getContext("2d"), px = r.createImageData(NX, NY);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const n = j * NX + i, t = tone(z[n]), color = side(t), tint = Math.abs(t) ** 1.4 * 0.27;
      const rise = z[i < NX - 1 ? n + 1 : n] - z[i ? n - 1 : n] + z[j < NY - 1 ? n + NX : n] - z[j ? n - NX : n];
      const light = Math.max(-1, Math.min(1, rise * 7));
      const target = light > 0 ? 255 : 0, amount = Math.abs(light) * (light > 0 ? 0.07 : 0.16);
      for (let k = 0; k < 3; k++) {
        const v = colors.bg[k] + (color[k] - colors.bg[k]) * tint;
        px.data[n * 4 + k] = v + (target - v) * amount;
      }
      px.data[n * 4 + 3] = 255;
    }
    r.putImageData(px, 0, 0);
  }

  let W, H, scale, left, topEdge, drawn = 0;
  function measure() {
    W = top.clientWidth; H = top.clientHeight;
    scale = Math.max(W / WIDE, H); // landscape units to page pixels, as object-fit: cover does it
    left = (W - WIDE * scale) * FOCUS[0];
    topEdge = (H - scale) * FOCUS[1];
  }
  function render() {
    // Sharp on high-density screens, with a ceiling so huge windows stay light on memory.
    const density = Math.min(devicePixelRatio || 1, 2, Math.sqrt(9e6 / (WIDE * scale * scale)));
    const size = scale * density;
    drawn = scale;
    map.width = Math.round(WIDE * size); map.height = Math.round(size);
    const m = map.getContext("2d");
    m.imageSmoothingQuality = "high";
    m.scale(size, size);
    m.drawImage(relief, -Q / 2, -Q / 2, NX * Q, NY * Q);
    for (const [n, path] of contours) {
      const t = tone(n * STEP);
      m.lineWidth = (n % 4 === 0 ? 2.1 : 1.1) / scale; // every fourth line is heavier, as on a real map
      m.strokeStyle = `rgb(${mix(colors.mid, side(t), Math.abs(t) ** 0.8).map(Math.round)})`;
      m.stroke(path);
    }
  }

  // ---------- The points ----------
  let points = [];
  // No limit on how many: each point comes to rest and fades out on its own, within about a minute.
  const drop = (x, y) => points.push({ x, y, u: 0, v: 0, trail: [[x, y]], rest: 0 });
  function step(p) {
    let sx = 0, sy = 0; // the slope under the point
    for (const [bx, by, k, r] of bumps) {
      const dx = p.x - bx, dy = p.y - by, pull = (k * Math.exp(-(dx * dx + dy * dy) / (2 * r * r))) / (r * r);
      sx -= dx * pull; sy -= dy * pull;
    }
    p.u = p.u * 0.965 - sx * 0.000055;
    p.v = p.v * 0.965 - sy * 0.000055;
    p.x += p.u;
    p.y += p.v;
    p.trail.push([p.x, p.y]);
    if (p.trail.length > 420) p.trail.shift();
    if (Math.hypot(p.u, p.v) < 0.00004 && p.trail.length > 60) p.rest++;
  }
  function draw() {
    const X = (x) => left + x * scale, Y = (y) => topEdge + y * scale;
    g.clearRect(0, 0, W, H);
    g.lineCap = g.lineJoin = "round";
    g.lineWidth = 2;
    for (const p of points) {
      const alpha = Math.max(0, 1 - p.rest / 240);
      g.strokeStyle = `rgba(${colors.point},${0.75 * alpha})`;
      g.beginPath();
      for (const [x, y] of p.trail) g.lineTo(X(x), Y(y));
      g.stroke();
      g.fillStyle = `rgba(${colors.point},${alpha})`;
      g.beginPath();
      g.arc(X(p.x), Y(p.y), 6, 0, 7);
      g.fill();
    }
    points = points.filter((p) => p.rest < 240);
  }
  const settle = (steps) => { for (const p of points) for (let i = 0; i < steps; i++) step(p); };

  // ---------- Reacting to the visitor ----------
  function fit() {
    measure();
    const density = Math.min(devicePixelRatio || 1, 2);
    top.width = W * density; top.height = H * density;
    g.setTransform(density, 0, 0, density, 0, 0);
    draw();
  }
  let pause;
  new ResizeObserver(() => {
    fit();
    // While the window is moving, CSS scales the finished picture. Redraw it sharp once it stops.
    clearTimeout(pause);
    if (Math.abs(scale - drawn) > 0.5) pause = setTimeout(render, 160);
  }).observe(top);
  top.addEventListener("click", (e) => {
    const box = top.getBoundingClientRect();
    drop((e.clientX - box.left - left) / scale, (e.clientY - box.top - topEdge) / scale);
    if (calm) { settle(400); draw(); }
  });
  addEventListener("themechange", () => { paint(); render(); draw(); });

  // Start mid-roll, then drop a new point every few seconds while the map is on screen.
  const starts = [[0.96, 0.2], [1.49, 0.6], [1.44, 0.16], [1.09, 0.57], [0.67, 0.34]];
  let turn = 0, visible = true, ticks = 0, last = 0, owed = 0;
  paint();
  drop(...starts[turn++]);
  drop(...starts[turn++]);
  settle(calm ? 400 : 150);
  fit();
  render();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(top);
  if (!calm) requestAnimationFrame(function loop(now) {
    // Fixed-size steps, so points move at the same speed on any display.
    owed = Math.min(owed + (now - last) / (1000 / 60), 4);
    last = now;
    if (visible && owed >= 1) {
      for (; owed >= 1; owed--) {
        if (++ticks % 260 === 0) drop(...starts[turn++ % starts.length]);
        points.forEach(step);
      }
      draw();
    }
    requestAnimationFrame(loop);
  });
}
