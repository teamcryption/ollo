/**
 * Cactus grab: a hydraulic rock grab, a round hub on a rotator with a lifting
 * lug on top, and five curved tines hinged round its rim, each a tapered claw
 * with a rib down its back. The pointer is the rock: the nearer it comes to
 * the grab's axis, the further the tines close in, each on its own spring,
 * the nearest a little ahead. At rest the tines hang half open, a little
 * uneven, one bright. The slider is how quickly the tines follow.
 *
 * The pattern: a continuous closing (terrain's spring, one angle per tine);
 * the hit is on the ground's plane, which never moves.
 */
const { Cam, circ, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const N = 5, HR = 15, HZ = 50, LEN = 52, OPEN = 52, REST = [26, 31, 24, 29, 22], FAV = 1;

function ribbon(pts, ws) {
  const n = pts.length, L = [], R = [], tan = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const m = Math.hypot(tx, ty) || 1; tx /= m; ty /= m; tan.push([tx, ty]);
    L.push([pts[i][0] - ty * ws[i], pts[i][1] + tx * ws[i]]); R.push([pts[i][0] + ty * ws[i], pts[i][1] - tx * ws[i]]);
  }
  const cap = (p, w, a0) => Array.from({ length: 5 }, (_, k) => { const th = a0 - (k + 1) * Math.PI / 6; return [p[0] + w * Math.cos(th), p[1] + w * Math.sin(th)]; });
  return poly(L.concat(cap(pts[n - 1], ws[n - 1], Math.atan2(tan[n - 1][1], tan[n - 1][0]) + Math.PI / 2), R.slice().reverse(), cap(pts[0], ws[0], Math.atan2(tan[0][1], tan[0][0]) - Math.PI / 2)));
}

/** A tine's centreline in world space, swung open by th degrees about its hinge on the rim. */
function tine(a, th) {
  const c = Math.cos(a), s = Math.sin(a), t = th * Math.PI / 180, out = [];
  for (let i = 0; i <= 14; i++) {
    const q = i / 14, r = 13 * Math.sin(Math.PI * q * 0.92) - 14 * q * q * q, z = -LEN * q;
    const rr = r * Math.cos(t) - z * Math.sin(t), zz = z * Math.cos(t) + r * Math.sin(t);
    out.push([(HR - 1 + rr) * c, (HR - 1 + rr) * s, HZ + 2 + zz]);
  }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const S = 2.4, C = Cam(45, 0.5, S);
  const ang = Array.from({ length: N }, (_, k) => (12 + k * 72) * Math.PI / 180);
  const ext = [[0, 0, HZ + 34]];
  for (const a of ang) ext.push(...tine(a, 0), ...tine(a, OPEN));
  fit(C, ext, 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const mkT = (k) => { const grp = mk("g", {}, g); return { k, a: ang[k], sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), sp: spring(REST[k], { k: 100 * value, c: 18 * Math.sqrt(value) }), last: NaN }; };
  const far = (a) => Math.cos(a) + Math.sin(a) < 0;
  const tines = [];
  ang.forEach((a, k) => { if (far(a)) tines.push(mkT(k)); });
  put(solid(g), prism(P, front, circ(HR, 48), circ(HR - 1.6, 48), HZ, HZ + 12));
  put(solid(g), prism(P, front, circ(9, 36), circ(7.8, 36), HZ + 12, HZ + 20));
  // the lifting lug: a rounded tab standing on the rotator, with its eye
  const lug = [];
  for (let i = 0; i < 24; i++) { const b = (i / 24) * Math.PI * 2; for (const y of [-1.8, 1.8]) lug.push(P(6 * Math.cos(b) * Math.SQRT1_2 + y * Math.SQRT1_2, -6 * Math.cos(b) * Math.SQRT1_2 + y * Math.SQRT1_2, HZ + 27 + 6 * Math.max(-1.2, Math.sin(b)))); }
  mk("path", { class: "sil", d: poly(hull(lug)) }, g);
  const eye = [];
  for (let i = 0; i < 20; i++) { const b = (i / 20) * Math.PI * 2; eye.push(P(2.6 * Math.cos(b) * Math.SQRT1_2 + 1.27, -2.6 * Math.cos(b) * Math.SQRT1_2 + 1.27, HZ + 28 + 2.6 * Math.sin(b))); }
  mk("path", { class: "nf lo", d: poly(eye) }, g);
  ang.forEach((a, k) => { if (!far(a)) tines.push(mkT(k)); });

  function draw(tn) {
    if (Math.abs(tn.sp.x - tn.last) < 1e-3) return;
    tn.last = tn.sp.x;
    const w = tine(tn.a, tn.sp.x), pts = w.map((p) => P(...p));
    tn.sil.setAttribute("d", ribbon(pts, pts.map((_, i) => (3.6 - 2.9 * (i / 14)) * S)));
    tn.cr.setAttribute("d", open(pts.slice(1, -2)));
  }
  const B = register(stage, (dt) => { let m = false; for (const tn of tines) { if (stepS(tn.sp, dt)) m = true; draw(tn); } return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = null, bd = Infinity;
    const d = over ? Math.hypot(over[0], over[1]) : 0, base = lerp(2, OPEN - 6, clamp(d / 70, 0, 1));
    for (const tn of tines) {
      if (over) {
        const dd = Math.hypot(over[0] - (HR + 14) * Math.cos(tn.a), over[1] - (HR + 14) * Math.sin(tn.a));
        if (dd < bd) { bd = dd; near = tn; }
        tn.sp.t = clamp(base + dd * 0.08, 0, OPEN);
      } else tn.sp.t = REST[tn.k];
    }
    for (const tn of tines) tn.sil.classList.toggle("hi", over ? tn === near : tn.k === FAV);
    read.textContent = near ? Math.round(near.sp.t) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = Math.hypot(x, y) > 100 ? null : [x, y]; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { for (const tn of tines) { tn.sp.k = 100 * v; tn.sp.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "cactusgrab",
  means: "A five-tine rock grab on a rotator: its tines swing shut the nearer the pointer comes to its axis, the nearest one first.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[198, 240], [262, 220], [138, 220], null],
  mount,
});
