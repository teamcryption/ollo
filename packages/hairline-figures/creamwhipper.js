/**
 * Cream whipper: a siphon bottle held upside down, its head and fluted nozzle
 * pointing into a dessert cup, the trigger lever running up its side. The
 * pointer's place, high to low along it, squeezes the lever to the bottle and
 * a swirl of cream piles up in the cup, its spiral climbing to the nozzle. At
 * rest the lever stands open and is bright. The slider is the most cream.
 *
 * The pattern: one object answering the pointer with one continuous gesture.
 */
const {
  Cam, clamp, fit, hull, mk, open, poly, proj, rad, spring, stepS, unproj,
  disposer, pointer, register, solid,
} = HL;

const ring = (cx, cy, r, z, n = 32, a0 = 0, a1 = Math.PI * 2) => {
  const o = [], full = a1 - a0 > 6.28;
  for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / (full ? n : n - 1); o.push([cx + r * Math.cos(a), cy + r * Math.sin(a), z]); }
  return o;
};
const lathe = (prof) => prof.flatMap(([r, z]) => ring(0, 0, r, z));
const half = (r, z) => ring(0, 0, r, z, 18, -Math.PI / 4, (3 * Math.PI) / 4);
const RIM = 11, TIP = 30, REST = 25;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 4.15);
  fit(C, lathe([[11, 0], [11, 76]]).concat([[20, 0, 62]]), 200, 162);
  const P = proj(C), pp = (pts) => pts.map((p) => P(...p));
  const g = mk("g", {}, svg);
  const cup = solid(g);
  cup.sil.setAttribute("d", poly(hull(pp(lathe([[4.5, 0], [5.5, 1], [6, 3], [8.5, RIM]])))));
  cup.cr.setAttribute("d", poly(pp(ring(0, 0, 7.7, RIM))));
  const swirl = solid(g), nozzle = solid(g), head = solid(g), bottle = solid(g), lever = solid(g);
  nozzle.sil.setAttribute("d", poly(hull(pp(lathe([[1.3, TIP], [2, TIP + 3], [2.6, 34]])))));
  nozzle.cr.setAttribute("d", open(pp(half(1.6, TIP + 1.5))));
  head.sil.setAttribute("d", poly(hull(pp(lathe([[5.5, 34], [6.5, 35.5], [6.5, 42]])))));
  head.cr.setAttribute("d", open(pp(half(6.4, 38.5))));
  bottle.sil.setAttribute("d", poly(hull(pp(lathe([[6, 42], [7.5, 45], [7.5, 72], [6.5, 74.5], [4, 75.6]])))));
  bottle.cr.setAttribute("d", open(pp(half(7.4, 46))));
  const sp = spring(REST);
  let last = NaN;

  function draw(p) {
    if (p === last) return;
    last = p;
    const t = p / 100, h = Math.max(0.6, 17 * t * (most / 150)), w = clamp(0.4 + t * 2, 0, 1) * 7;
    const prof = [];
    for (let i = 0; i <= 6; i++) { const s = i / 6; prof.push([Math.max(0.6, w * (1 - 0.85 * s)), RIM + h * s]); }
    swirl.sil.setAttribute("d", poly(hull(pp(lathe(prof)))));
    let d = "", run = [];
    for (let i = 0; i <= 120; i++) {
      const s = i / 120, a = s * Math.PI * 2 * 3.2, r = Math.max(0.6, w * (1 - 0.85 * s)) - 0.3;
      if (Math.cos(a - Math.PI / 4) > 0.05 && s > 0.05) run.push(P(r * Math.cos(a), r * Math.sin(a), RIM + h * s));
      else { if (run.length > 1) d += open(run); run = []; }
    }
    if (run.length > 1) d += open(run);
    swirl.cr.setAttribute("d", d);
    const an = rad(20 - 16 * t), pv = [6.6, 0, 40], e = [pv[0] + 24 * Math.sin(an), 0, pv[2] + 24 * Math.cos(an)];
    const pts = [];
    for (const [q, wd] of [[pv, 1.8], [e, 1.4]]) for (const dx of [0, 1.2]) for (const s of [-1, 1]) pts.push(P(q[0] + dx, s * wd, q[2]));
    lever.sil.setAttribute("d", poly(hull(pts)));
    lever.cr.setAttribute("d", open([P(e[0] + 1.2, -1.2, e[2] - 4), P(pv[0] + 1.6 + (e[0] - pv[0]) * 0.3, 0, pv[2] + 6)]));
  }

  const R = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(R.unregister);

  let act = null;
  function aim(pt) {
    let t = null;
    if (pt) {
      const [x, y] = unproj(C, pt[0], pt[1], 40);
      if (Math.abs(x - y) < 34 && x + y > -80 && x + y < 60) t = clamp((x + y + 50) / 90, 0, 1);
    }
    sp.t = t === null ? REST : t * 100;
    const a = t !== null;
    if (a !== act) { act = a; lever.sil.classList.toggle("hi", !a); swirl.sil.classList.toggle("hi", a); }
    read.textContent = a ? Math.round(t * most) + " ml" : "rest";
    R.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; last = NaN; R.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "creamwhipper",
  means: "An upturned cream whipper over a cup: the pointer squeezes its lever and a spiral swirl of cream piles up from the nozzle.",
  rules: [1, 3, 5, 8],
  range: [60, 120, 150],
  tour: [[193, 100], [193, 169], [193, 214], null],
  mount,
});
