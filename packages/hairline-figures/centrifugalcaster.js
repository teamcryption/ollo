/**
 * Centrifugal caster: a jeweller's spring-wound casting arm over a round tub,
 * a crucible and a lying flask at one end, two counterweights at the other,
 * all on a spindle. The pointer is where the throw goes: the arm swings round
 * on a spring until the flask points at it. At rest the arm lies wound back,
 * the flask bright. The slider is how quickly the arm follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit is
 * on the arm's plane, which never moves; paint order flips with the arm.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 50, TUB = 24, AZ = 32, L = 42, REST = (125 * Math.PI) / 180;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [0, -L, AZ + 18], [-L, 0, AZ + 18]], 200, 172);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(R, 72), circ(R - 2.4, 72), 0, TUB));
  put(solid(g), prism(P, front, circ(R - 10, 64), null, TUB - 0.1, TUB));
  const arm = mk("g", {}, g);
  const S = {};
  for (const k of ["halfN", "w2", "w1", "hub", "halfP", "cru", "flask"]) S[k] = solid(arm);
  const HP = rings(0, -3.5, L, 3.5, 2, 0.8), HN = rings(-L, -3.5, 0, 3.5, 2, 0.8), CRU = rings(11, -6, 23, 6, 2.6, 1);
  put(S.hub, prism(P, front, circ(5.5, 32), circ(4.4, 32), TUB, AZ + 7));

  /** A cylinder lying along the arm at distance cu, its visible end cap as the crease. */
  function cyl(el, a, cu, cz, r, len) {
    const d = [Math.cos(a), Math.sin(a)], cx = cu * d[0], cy = cu * d[1];
    const ring = (off, rr) => Array.from({ length: 28 }, (_, i) => {
      const t = (i / 28) * Math.PI * 2, w = rr * Math.cos(t);
      return P(cx + d[0] * off - d[1] * w, cy + d[1] * off + d[0] * w, cz + rr * Math.sin(t));
    });
    el.sil.setAttribute("d", poly(hull(ring(-len / 2, r).concat(ring(len / 2, r)))));
    const s = d[0] + d[1] > 0 ? 1 : -1;
    el.cr.setAttribute("d", poly(ring((s * len) / 2, r - 1.2)));
  }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, lastNear = null;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - last) < 1e-4) return;
    last = a;
    put(S.halfP, prism(P, front, turn(HP[0], a), turn(HP[1], a), AZ, AZ + 4));
    put(S.halfN, prism(P, front, turn(HN[0], a), turn(HN[1], a), AZ, AZ + 4));
    put(S.cru, prism(P, front, turn(CRU[0], a), turn(CRU[1], a), AZ + 4, AZ + 15));
    cyl(S.flask, a, 33, AZ + 11, 7, 16);
    cyl(S.w1, a, -24, AZ + 11.5, 7.5, 6);
    cyl(S.w2, a, -34, AZ + 11.5, 7.5, 6);
    // the end nearer the viewer is painted last, each end after its own half
    const near = Math.cos(a) + Math.sin(a) >= 0;
    if (near !== lastNear) {
      lastNear = near;
      const order = near ? ["halfN", "w2", "w1", "hub", "halfP", "cru", "flask"] : ["halfP", "flask", "cru", "hub", "halfN", "w1", "w2"];
      for (const k of order) arm.append(S[k].g);
    }
  }
  draw();
  S.flask.sil.classList.add("hi");
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    const to = t ?? REST;
    sp.t = sp.t + wrap(to - sp.t);
    read.textContent = t == null ? "rest" : (((Math.round((t * 180) / Math.PI) % 360) + 360) % 360) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], AZ), r = Math.hypot(x, y);
      aim(r > R + 30 || r < 4 ? null : Math.atan2(y, x));
    },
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
  name: "centrifugalcaster",
  means: "A jeweller's centrifugal caster: the spring arm swings round over its tub until the flask points at the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[265, 167], [127, 171], [135, 102], null],
  mount,
});
