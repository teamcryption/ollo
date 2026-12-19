/**
 * Speed camera: a rounded camera housing with a lens hood, on a sleeve atop
 * a pole standing in a square foot. The pointer is what it watches: the
 * housing swivels on its own spring to aim at the pointer, held at its own
 * height, and the read-out gives a speed from how far off the pointer is.
 * At rest it looks down the road, askew, bright. The slider is how quickly
 * it follows (a stiffer or softer spring).
 */
const {
  Cam, circ, clamp, fit, hull, poly, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.61, 0.61, 0.5], HZ = 62, REST = rad(118);
function tsolid(P, [ring, inner], z0, z1, T) {
  const at = (z) => ring.map((q) => P(...T([q.u, q.v, z])));
  const a = T([0, 0, z0]), b = T([0, 0, z1]);
  const up = (b[0] - a[0]) * V[0] + (b[1] - a[1]) * V[1] + (b[2] - a[2]) * V[2] >= 0;
  return { sil: poly(hull(at(z0).concat(at(z1)))), crease: inner ? poly(inner.map((q) => P(...T([q.u, q.v, up ? z1 : z0])))) : "", up };
}
const ID = (p) => p;
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.3);
  const ext = [[-10, -10, 0], [10, 10, 0], [10, -10, 0], [-10, 10, 0]];
  for (let k = 0; k < 12; k++) { const t = (k / 12) * Math.PI * 2; ext.push([28 * Math.cos(t), 28 * Math.sin(t), HZ], [28 * Math.cos(t), 28 * Math.sin(t), HZ + 16]); }
  fit(C, ext, 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  put(solid(g), tsolid(P, rings(-10, -10, 10, 10, 4, 1.5), 0, 3, ID));
  put(solid(g), tsolid(P, [circ(2.2, 16), null], 3, HZ - 4, ID));
  put(solid(g), tsolid(P, [circ(3.6, 20), circ(2.6, 20)], HZ - 4, HZ, ID));

  const head = mk("g", {}, g), box = solid(head), lens = solid(head);
  box.sil.classList.add("hi");
  const BOX = rings(-9, -7.5, 21, 7.5, 4, 1.6), LENS = [circ(5.2, 28), circ(3.6, 28)];
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, lensFirst = null;
  function draw(a) {
    if (Math.abs(a - last) < 1e-4) return;
    last = a;
    const c = Math.cos(a), s = Math.sin(a);
    const R = (u, v, z) => [u * c - v * s, u * s + v * c, z];
    put(box, tsolid(P, BOX, HZ, HZ + 15, ([u, v, w]) => R(u, v, w)));
    const p = tsolid(P, LENS, 0, 5, ([u, v, w]) => R(21 + w, u, HZ + 7.5 + v));
    put(lens, p);
    // the lens is painted behind the housing when it points away
    if (p.up === lensFirst) { lensFirst = !p.up; if (lensFirst) box.g.before(lens.g); else box.g.after(lens.g); }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(over) {
    let t = REST, txt = "rest";
    if (over) {
      const d = Math.hypot(over[0], over[1]);
      t = d < 5 ? sp.t : Math.atan2(over[1], over[0]);
      txt = Math.round(clamp(20 + d * 0.9, 20, 120)) + "km/h";
    }
    sp.t = sp.t + wrap(t - sp.t);
    read.textContent = txt;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], HZ + 7.5); aim(Math.hypot(x, y) > 100 ? null : [x, y]); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "speedcamera",
  means: "A speed camera on its pole: the housing swivels on a spring to aim at the pointer, and the read-out gives a speed.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 110], [110, 120], [200, 160], null],
  mount,
});
