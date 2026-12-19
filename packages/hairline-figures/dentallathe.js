/**
 * Dental lathe: a bench motor lying on its foot, a spindle out of each end,
 * a cloth buff wheel on each spindle. The pointer spins the spindles up by
 * nearness: the wheel nearest it runs fastest, its cloth flaring out wide and
 * its folds turning; the far one less. At rest one wheel idles a little,
 * bright. The slider is the top speed.
 *
 * The pattern: a continuous aim (terrain's spring, one speed per spindle with
 * a falloff); the hit is on a fixed plane through the spindles.
 */
const {
  Cam, clamp, fit, hull, poly, proj, seg, spring, stepS, unproj,
  disposer, mk, pointer, register, solid,
} = HL;

const ZC = 26, MR = 11, MX = 17, WX = [-44, 44], WT = 6, REST = [0.12, 0.4], FAV = 1, FOLDS = 9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-50, -15, ZC - 15], [-50, 15, ZC + 15], [50, 15, ZC - 15], [50, -15, ZC + 15], [-16, -14, 0], [16, 14, 0]], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  // a cylinder lying along x: its silhouette and the circle of its +x end, which faces the camera
  const ring = (x, r, n = 40, ph = 0) => { const o = []; for (let i = 0; i < n; i++) { const a = ph + (i / n) * Math.PI * 2; o.push(P(x, r * Math.cos(a), ZC + r * Math.sin(a))); } return o; };
  const lying = (s, x0, x1, r, cr) => { s.sil.setAttribute("d", poly(hull(ring(x0, r).concat(ring(x1, r))))); s.cr.setAttribute("d", cr == null ? "" : poly(ring(x1, cr))); };

  const wheels = WX.map((x, i) => ({ x, i, sp: spring(REST[i]), drawn: NaN }));
  const make = (w) => { w.s = solid(g); w.folds = mk("path", { class: "nf lo" }, w.s.g); };
  make(wheels[0]);
  const shaftL = solid(g);
  const foot = solid(g), neck = solid(g), motor = solid(g);
  const footRing = (z) => { const o = []; for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; o.push(P(15 * Math.cos(a), 12 * Math.sin(a), z)); } return o; };
  foot.sil.setAttribute("d", poly(hull(footRing(0).concat(footRing(4)))));
  foot.cr.setAttribute("d", poly(footRing(4)));
  neck.sil.setAttribute("d", poly(hull([4, ZC - 6].flatMap((z) => Array.from({ length: 24 }, (_, i) => P(7 * Math.cos(i * 0.2618), 5.5 * Math.sin(i * 0.2618), z))))));
  lying(motor, -MX, MX, MR, MR - 1.4);
  mk("path", { class: "nf lo", d: [-9, -4, 1, 6].map((x) => seg(P(x, -MR * 0.7, ZC + MR * 0.72), P(x + 3, -MR * 0.7, ZC + MR * 0.72))).join("") + poly(ring(MX + 0.1, 3.4)) }, motor.g);
  const shaftR = solid(g);
  lying(shaftR, MX, WX[1], 1.7, null);
  lying(shaftL, WX[0] + WT, -MX, 1.7, null);
  make(wheels[1]);

  function draw(w) {
    const s = w.sp.x;
    if (Math.abs(s - w.drawn) < 1e-4) return;
    w.drawn = s;
    const r = 8 + 6.5 * s, x0 = w.x, x1 = x0 + WT;
    lying(w.s, x0, x1, r, r - 1.3);
    let d = poly(ring(x1, 2.6, 20));
    for (let k = 0; k < FOLDS; k++) {
      const a = s * 2.6 + (k / FOLDS) * Math.PI * 2;
      d += seg(P(x1, 3.4 * Math.cos(a), ZC + 3.4 * Math.sin(a)), P(x1, (r - 2.2) * Math.cos(a + 0.35 * s), ZC + (r - 2.2) * Math.sin(a + 0.35 * s)));
    }
    w.folds.setAttribute("d", d);
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const w of wheels) { if (stepS(w.sp, dt)) m = true; draw(w); }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let near = -1, f = [0, 0];
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], ZC);
      f = wheels.map((w) => clamp(1 - Math.hypot(x - (w.x + WT / 2), y) / 80, 0, 1));
      if (Math.max(...f) > 0) near = f[0] > f[1] ? 0 : 1;
    }
    wheels.forEach((w, i) => {
      w.sp.t = near < 0 ? REST[i] : f[i];
      w.s.sil.classList.toggle("hi", i === (near < 0 ? FAV : near));
    });
    read.textContent = near < 0 ? "rest" : Math.round(f[near] * top) + "k rpm";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { top = v; }, destroy: bag.dispose };
}

hairline({
  name: "dentallathe",
  means: "A dental lathe: the spindle nearest the pointer spins up fastest, its buff wheel flaring out; the far one less.",
  rules: [1, 3, 5, 8],
  range: [10, 20, 30],
  tour: [[300, 190], [200, 150], [100, 105], null],
  mount,
});
