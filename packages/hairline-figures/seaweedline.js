/**
 * Seaweed line: a farm rope strung between two floating buoys, with kelp
 * fronds hanging from it at uneven lengths. The pointer picks the frond whose
 * resting middle is nearest on screen: it grows longest, and its neighbours
 * grow less, staggered out from it. At rest one frond is bright. The slider is
 * how far a frond can grow.
 *
 * The pattern: one of many in a single row (bookshelf); the pick reads the
 * rest pose, never the grown one.
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rings, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 72, RB = 9, N = 9, XS = Array.from({ length: N }, (_, k) => -56 + k * 14);
const REST = [22, 30, 18, 34, 26, 38, 20, 28, 16], FAV = 5, SAG = 5;
const ropeZ = (x) => 4 - SAG * (1 - (x / BX) ** 2);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let grow = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-BX - RB, -RB, -6], [BX + RB, RB, -6], [-BX, 0, 16], [BX, 0, 16], [-60, 0, -66], [60, 0, -66]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const buoy = (cx) => {
    const [r, i] = rings(cx - RB, -RB, cx + RB, RB, RB, 1.4);
    put(solid(g), prism(P, front, r, i, -6, 10));
    const [r2, i2] = rings(cx - 3.5, -3.5, cx + 3.5, 3.5, 3.5, 0.8);
    put(solid(g), prism(P, front, r2, i2, 10, 15));
  };
  buoy(-BX);
  const rope = mk("path", { class: "nf sil" }, g);
  rope.setAttribute("d", open(Array.from({ length: 25 }, (_, i) => { const x = -BX + RB - 1 + (i / 24) * (2 * BX - 2 * RB + 2); return P(x, 0, ropeZ(x)); })));

  const fronds = XS.map((x, k) => {
    const el = mk("path", { class: "sil" }, g), rib = mk("path", { class: "nf lo" }, g);
    return { k, x, el, rib, L: tween(REST[k]), last: "" };
  });
  buoy(BX);

  /** A kelp blade hanging from the rope: a leaf outline that sways a little in x and y. */
  function draw(f, L) {
    const key = L.toFixed(2);
    if (key === f.last) return false;
    f.last = key;
    const z0 = ropeZ(f.x), n = 14, l = [], r = [], mid = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, w = 0.7 + 4.4 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15)), 0.7) * (1 - 0.6 * t);
      const cx = f.x + 2.6 * Math.sin(t * Math.PI * 1.6 + f.k), cy = 1.8 * Math.sin(t * Math.PI * 2 + f.k * 0.7), z = z0 - t * L;
      l.push(P(cx - w, cy, z)); r.push(P(cx + w, cy, z)); mid.push(P(cx, cy, z));
    }
    f.el.setAttribute("d", poly(l.concat(r.reverse())));
    f.rib.setAttribute("d", open(mid.slice(1, n - 1)));
    return true;
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const f of fronds) { draw(f, tval(f.L, now)); if (!tdone(f.L, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = fronds.map((f) => P(f.x, 0, ropeZ(f.x) - REST[f.k] / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 14 && Math.abs(mids[best][1] - sy) < 60 ? best : -1;
  }

  let act = -2;
  const target = (k, a) => a < 0 ? REST[k] : REST[k] + grow * clamp(Math.exp(-((k - a) ** 2) / 3), 0.08, 1);
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    fronds.forEach((f, k) => {
      tset(f.L, target(k, a), now, from < 0 ? 0 : Math.abs(k - from) * 40);
      f.el.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : `${Math.round(target(a, a) * 2)} cm`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { grow = v; setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "seaweedline",
  means: "A kelp farm line between two buoys: the frond under the pointer grows longest, and its neighbours grow in turn.",
  rules: [1, 2, 3, 5, 8],
  range: [10, 22, 30],
  tour: [[150, 135], [221, 154], [275, 195], null],
  mount,
});
