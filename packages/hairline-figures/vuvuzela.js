/**
 * Vuvuzela: a long plastic stadium horn, its mouthpiece resting on the ground
 * and its straight cone opening into a wide rolled bell, a joint ring where
 * its two halves meet. The pointer is where the sound should go: the horn
 * tilts up about its mouthpiece to point at it. At rest it lies low, bell
 * just lifted, the bell's rim bright. The slider is how high it may tilt.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit
 * is the pointer's angle from the mouthpiece, which never moves.
 */
const { Cam, clamp, fit, hull, open, poly, proj, rad, spring, stepS, disposer, mk, pointer, register } = HL;

const V = [0.612, 0.612, 0.5], B = rad(25), H = [Math.cos(B), -Math.sin(B), 0], Z0 = 2.6, LEN = 120;
const PROF = [[0, 2.8], [3, 2.8], [4, 1.9], [30, 3.2], [60, 5.4], [92, 8.4], [108, 11], [116, 14], [120, 16]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
const dirOf = (e) => [H[0] * Math.cos(rad(e)), H[1] * Math.cos(rad(e)), Math.sin(rad(e))];
function ring(P, d, off, r, n = 32, only) {
  const u = nrm(cross(d, [0, 0, 1])), v = cross(u, d), out = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * 2 * Math.PI, nn = [0, 1, 2].map((j) => Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    out.push({ f: nn[0] * V[0] + nn[1] * V[1] + nn[2] * V[2] > 0, p: P(d[0] * off + r * nn[0], d[1] * off + r * nn[1], Z0 + d[2] * off + r * nn[2]) });
  }
  if (!only) return out.map((q) => q.p);
  let s = 0; while (s < n && !(!out[s].f && out[(s + 1) % n].f)) s++;
  const run = []; for (let i = 1; i <= n; i++) { const q = out[(s + i) % n]; if (!q.f) break; run.push(q.p); }
  return run;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = 24 + 24 * value;
  const C = Cam(45, 0.5, 2.45);
  const tip = (e, r) => { const d = dirOf(e); return [d[0] * LEN, d[1] * LEN, Z0 + d[2] * LEN + r]; };
  fit(C, [[0, 0, 0], tip(7, -16), tip(48, 16), tip(7, 16)], 200, 172);
  const P = proj(C), O = P(0, 0, Z0);
  const g = mk("g", {}, svg);
  const shadow = mk("path", { class: "dash nf" }, g);
  const body = mk("path", { class: "sil" }, g);
  const bands = mk("path", { class: "nf lo" }, g);
  const rim = mk("path", { class: "nf" }, g), lip = mk("path", { class: "nf lo" }, g);
  const ang = spring(18);
  let last = "";
  function draw() {
    const key = ang.x.toFixed(2);
    if (key === last) return;
    last = key;
    const d = dirOf(ang.x), pts = [];
    for (const [o, r] of PROF) pts.push(...ring(P, d, o, r));
    body.setAttribute("d", poly(hull(pts)));
    bands.setAttribute("d", open(ring(P, d, 3, 2.8, 32, 1)) + open(ring(P, d, 58, 5.9, 32, 1)) + open(ring(P, d, 62, 5.9, 32, 1)));
    rim.setAttribute("d", poly(ring(P, d, LEN, 16, 48)));
    lip.setAttribute("d", poly(ring(P, d, LEN - 0.5, 13.4, 48)));
    const e = tip(ang.x, 0);
    shadow.setAttribute("d", open([O, P(e[0], e[1], 0)]) + open([P(e[0], e[1], 0), P(e[0], e[1], e[2] - 16)]));
  }
  const L = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(L.unregister);
  const sAng = (e) => { const t = tip(e, 0), p = P(t[0], t[1], t[2]); return Math.atan2(p[1] - O[1], p[0] - O[0]); };
  let on = null;
  function aim(p) {
    let hit = false;
    if (p && p[0] > O[0] + 20) {
      const a = Math.atan2(p[1] - O[1], p[0] - O[0]);
      if (a < sAng(7) + 0.25 && a > sAng(48) - 0.25) {
        let best = 7, bd = Infinity;
        for (let e = 7; e <= top; e += 0.5) { const dd = Math.abs(sAng(e) - a); if (dd < bd) { bd = dd; best = e; } }
        ang.t = best; hit = true;
      }
    }
    if (!hit) ang.t = 18;
    if (hit !== on) { on = hit; rim.classList.toggle("hi", !hit); body.classList.toggle("hi", hit); }
    read.textContent = hit ? Math.round(ang.t) + "°" : "rest";
    L.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = 24 + 24 * v; }, destroy: bag.dispose };
}

hairline({
  name: "vuvuzela",
  means: "A vuvuzela resting on its mouthpiece: the long horn tilts up to point its wide bell at the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.2, 1, 1],
  tour: [[245, 170], [219, 60], [340, 277], null],
  mount,
});
