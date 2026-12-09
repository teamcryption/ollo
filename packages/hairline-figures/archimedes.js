/**
 * Archimedes screw: a slanted shaft wound with a helical blade, its foot in a
 * low trough and its head over a cistern, a crank on the top end. The pointer
 * is the crank, left to right: the screw turns on a spring and the pockets of
 * water caught in the blade climb toward the cistern, the top one bright. At
 * rest the screw is still, the pocket at the foot bright. The slider is how
 * quickly the screw follows.
 *
 * The pattern: a continuous turn (a spring on one angle); the hit is the
 * pointer's screen x, inside the figure's fixed rest box.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const A = [0, 42, 16], B = [0, -40, 60], RS = 3.2, RB = 11, NT = 6, M = 240, REST = 0.9;
const V = [0.612, 0.612, 0.5];
const sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const n = Math.hypot(...a); return a.map((x) => x / n); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  const L = Math.hypot(...sub(B, A)), d = unit(sub(B, A)), u = unit([d[1], -d[0], 0]);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  const at = (t, r, phi) => [0, 1, 2].map((j) => A[j] + d[j] * L * t + r * (Math.cos(phi) * u[j] + Math.sin(phi) * v[j]));
  fit(C, [[-14, 62, 0], [14, 30, 0], [14, -58, 0], [-14, -30, 0], at(1, RB, 1.6), at(1, RB, 4.7), at(0, RB, -1.6), [-14, -58, 48], at(1.06, 10, 0), at(1.06, 10, 3.1)], 200, 166);
  const P = proj(C), front = facing(C);
  const PP = (q) => P(q[0], q[1], q[2]);
  const g = mk("g", {}, svg);
  const [tr, ti] = rings(-14, -58, 14, -30, 3, 1.4);
  put(solid(g), prism(P, front, tr, ti, 0, 48));
  const [cr, ci] = rings(-14, 30, 14, 62, 3, 1.4);
  put(solid(g), prism(P, front, cr, ci, 0, 9));
  const backH = mk("path", { class: "nf lo" }, g);
  const ring = (t) => Array.from({ length: 20 }, (_, i) => PP(at(t, RS, (i / 20) * Math.PI * 2)));
  mk("path", { class: "sil", d: poly(hull(ring(-0.04).concat(ring(1.06)))) }, g);
  const frontH = mk("path", { class: "nf sil" }, g);
  const crank = mk("path", { class: "nf sil" }, g);
  const knob = mk("circle", { r: 1.6, class: "dot off" }, g);
  // the water sits low in each pocket, on the side toward the viewer
  let w = [V[0] * 0.8, V[1] * 0.8, V[2] * 0.8 - 1];
  w = unit(sub(w, d.map((x) => x * dot(w, d))));
  const pockets = Array.from({ length: NT }, () => mk("circle", { r: 1.9, class: "dot off" }, g));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;

  function draw() {
    const th = sp.x;
    if (Math.abs(th - drawn) < 1e-4) return;
    drawn = th;
    let fd = "", bd = "", run = [], side = null;
    const flush = () => { if (run.length > 1) { if (side) fd += open(run); else bd += open(run); } };
    for (let i = 0; i <= M; i++) {
      const t = 0.02 + (0.96 * i) / M, phi = 2 * Math.PI * NT * t - th;
      const n = [0, 1, 2].map((j) => Math.cos(phi) * u[j] + Math.sin(phi) * v[j]), f = dot(n, V) > 0;
      const p = PP(at(t, RB, phi));
      if (f !== side) { flush(); run = run.length ? [run[run.length - 1]] : []; side = f; }
      run.push(p);
    }
    flush();
    frontH.setAttribute("d", fd);
    backH.setAttribute("d", bd);
    const hub = PP(at(1.06, 0, 0)), grip = PP(at(1.06, 9, -th));
    crank.setAttribute("d", seg(PP(at(1, 0, 0)), hub) + seg(hub, grip));
    place(knob, grip);
    const ph = ((th / (2 * Math.PI)) % 1 + 1) % 1;
    let top = -1, low = 2, ti = 0, li = 0;
    pockets.forEach((el, k) => {
      const t = 0.04 + (0.92 * ((k + 0.5 + ph) % NT)) / NT;
      const q = [0, 1, 2].map((j) => A[j] + d[j] * L * t + w[j] * 7);
      place(el, PP(q));
      if (t > top) { top = t; ti = k; }
      if (t < low) { low = t; li = k; }
    });
    pockets.forEach((el, k) => el.setAttribute("class", k === (over ? ti : li) ? "dot" : "dot off"));
  }

  const B2 = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B2.unregister);

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.hypot(x, y) < 110;
      const turns = over ? clamp((p[0] - 60) / 280, 0, 1) * 2 : 0;
      sp.t = REST + turns * 2 * Math.PI;
      drawn = NaN;
      read.textContent = over ? Math.round(turns * 12) + " l" : "rest";
      B2.wake();
    },
    leave: () => { over = false; sp.t = REST; drawn = NaN; read.textContent = "rest"; B2.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  draw();
  return {
    set: (v2) => { sp.k = 100 * v2; sp.c = 18 * Math.sqrt(v2); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "archimedes",
  means: "An Archimedes screw: turn it with the pointer and the pockets of water caught in its blade climb up toward the cistern.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[120, 250], [240, 250], [330, 250], null],
  mount,
});
