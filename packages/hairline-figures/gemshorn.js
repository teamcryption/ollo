/**
 * Gemshorn: one ox-horn flute standing on its plugged wide end, curving up to
 * a closed tip, with a fipple window by the plug, a few growth rings, and its
 * finger holes along the outer curve. The pointer is what it leans to: the
 * horn turns to face it and tilts further the nearer it comes. At rest it
 * leans a little, the window bright. The slider is how quickly it follows.
 *
 * The pattern: two springs, a yaw and a tilt; the hit is on the floor's
 * plane, which never moves.
 */
const { Cam, clamp, fit, lerp, open, poly, proj, rad, unproj, spring, stepS, disposer, mk, pointer, register } = HL;

const VW = [0.6124, 0.6124, 0.5];
const unit = (a) => { const n = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** a circle of radius r round c, square to the unit axis d: samples {p, n} */
function circle3(c, d, r, n = 28) {
  const u = unit(cross(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), v = cross(d, u);
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, m = add(u.map((x) => x * Math.cos(t)), v, Math.sin(t));
    return { p: add(c, m, r), n: m };
  });
}
/** the outline of a tube along world points pts, radius rs[i] at each, end caps included */
function tube(P, S, pts, rs) {
  const sp = pts.map((p) => P(p[0], p[1], p[2])), m = sp.length, L = [], R = [];
  for (let i = 0; i < m; i++) {
    const a = sp[Math.max(0, i - 1)], b = sp[Math.min(m - 1, i + 1)], h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (a[1] - b[1]) / h, ny = (b[0] - a[0]) / h, r = rs[i] * S;
    L.push([sp[i][0] + nx * r, sp[i][1] + ny * r]); R.push([sp[i][0] - nx * r, sp[i][1] - ny * r]);
  }
  const cap = (i, j, from) => {
    const q = circle3(pts[i], unit(add(pts[i], pts[j], -1)), rs[i], 32).map((s) => P(s.p[0], s.p[1], s.p[2]));
    const tx = sp[i][0] - sp[j][0], ty = sp[i][1] - sp[j][1];
    const out = q.map((p) => (p[0] - sp[i][0]) * tx + (p[1] - sp[i][1]) * ty > 0), k = out.indexOf(false), run = [];
    if (k < 0) return [];
    for (let s = 1; s <= q.length; s++) { const x = (k + s) % q.length; if (out[x]) run.push(q[x]); }
    if (!run.length) return run;
    const d0 = Math.hypot(run[0][0] - from[0], run[0][1] - from[1]), d1 = Math.hypot(run[run.length - 1][0] - from[0], run[run.length - 1][1] - from[1]);
    return d0 <= d1 ? run : run.reverse();
  };
  const c0 = cap(0, 1, R[0]), c1 = cap(m - 1, m - 2, L[m - 1]);
  return L.concat(c1, R.slice().reverse(), c0);
}
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** the visible half of a ring of samples, as an open line */
function half(P, ring) {
  const vis = ring.map((s) => dot3(s.n, VW) > 0), k = vis.indexOf(false), out = [];
  for (let s = 1; s <= ring.length; s++) { const i = (k + s) % ring.length; if (vis[i]) out.push(P(...ring[i].p)); }
  return out.length > 1 ? open(out) : "";
}

const N = 18, R0 = 15, HOLES = [0.36, 0.47, 0.58, 0.69], REST_A = rad(160), REST_T = 12;
const radius = (t) => 1.8 + 13.2 * Math.pow(1 - t, 1.15);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  const ext = [];
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); ext.push([70 * c, 70 * s, 50], [48 * c, 48 * s, 82], [16 * c, 16 * s, 0]); }
  fit(C, ext, 200, 160);
  const P = proj(C), g = mk("g", {}, svg);
  const horn = mk("path", { class: "sil" }, g), bands = mk("path", { class: "nf lo" }, g);
  const win = mk("path", { class: "nf" }, g), holes = mk("path", { class: "nf" }, g);
  const opts = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const sa = spring(REST_A, opts), st = spring(REST_T, opts);
  let key = "", over = null;

  function draw() {
    const k2 = sa.x.toFixed(4) + "," + st.x.toFixed(3);
    if (k2 === key) return;
    key = k2;
    const a = sa.x, th = rad(st.x), ca = Math.cos(a), s_a = Math.sin(a), ct = Math.cos(th), s_t = Math.sin(th);
    const T = (lx, lz, lift) => { const x = lx * ct + lz * s_t; return [x * ca, x * s_a, -lx * s_t + lz * ct + lift]; };
    const lift = R0 * s_t;
    const at = (t) => T(34 * t * t, 78 * t, lift);
    const axis = (t) => unit(T(68 * t, 78, 0));
    const outer = (t) => unit(T(-78, 68 * t, 0));
    const pts = [], rs = [];
    for (let i = 0; i <= N; i++) { const t = i / N; pts.push(at(t)); rs.push(radius(t)); }
    horn.setAttribute("d", poly(tube(P, C.S, pts, rs)));
    bands.setAttribute("d", [0.16, 0.24, 0.84].map((t) => half(P, circle3(at(t), axis(t), radius(t), 28))).join(""));
    const spot = (t, r, n) => {
      const nn = outer(t);
      if (dot3(nn, VW) < 0.05) return "";
      return poly(circle3(add(at(t), nn, radius(t)), nn, r, n).map((s) => P(...s.p)));
    };
    win.setAttribute("d", spot(0.07, 3.2, 16));
    holes.setAttribute("d", HOLES.map((t) => spot(t, 1.5 + 0.6 * (0.7 - t), 12)).join(""));
  }

  const B = register(stage, (dt) => { const m1 = stepS(sa, dt), m2 = stepS(st, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  function retarget() {
    if (over) {
      const d = Math.hypot(over[0], over[1]);
      if (d > 6) sa.t = sa.t + wrap(Math.atan2(over[1], over[0]) - sa.t);
      st.t = lerp(30, 6, clamp((d - 12) / 80, 0, 1));
    } else { sa.t = sa.t + wrap(REST_A - sa.t); st.t = REST_T; }
    horn.classList.toggle("hi", !!over);
    win.classList.toggle("hi", !over);
    read.textContent = over ? Math.round(st.t) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 20), r = Math.hypot(x, y);
      over = r > 110 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sa.k = st.k = 100 * v; sa.c = st.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "gemshorn",
  means: "A horn flute standing on its plug: it turns to face the pointer and tilts further toward it the nearer it comes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[161, 173], [76, 164], [76, 287], null],
  mount,
});
