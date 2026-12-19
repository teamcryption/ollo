/**
 * Thickener: a large round settling tank with a low wall, a feedwell round
 * the centre pier, a drive house on the pier and a radial walkway bridge out
 * to a carriage on the rim, the rake arm hanging under it. The pointer is the
 * bearing: the bridge and rake swing round the pier to face it. At rest the
 * bridge points up and to the right, bright. The slider is how quickly it
 * follows.
 *
 * The pattern: a continuous aim (terrain's spring, on an angle); the hit is on
 * the water's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, open, poly, prism, proj, rad, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 64, H = 9, BZ = H + 12, REST = rad(-70);
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  const ext = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([(R + 4) * Math.cos(a), (R + 4) * Math.sin(a), 0], [(R + 4) * Math.cos(a), (R + 4) * Math.sin(a), BZ + 8]); }
  ext.push([0, 0, BZ + 12]);
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(R, 112), null, 0, H));
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(R - 1.8, 112), H)) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(R - 6, 112), H)) }, g);
  const rake = mk("path", { class: "nf dash" }, g);
  put(solid(g), prism(P, front, circ(13, 48), circ(11.8, 48), H - 1, H + 3));
  put(solid(g), prism(P, front, circ(4.5, 24), null, H + 3, BZ));
  const cart = solid(g), bridge = solid(g), rail = mk("path", { class: "nf lo" }, g);
  bridge.sil.classList.add("hi");
  const [hr, hi] = rings(-7.5, -7.5, 7.5, 7.5, 3, 1.1);
  put(solid(g), prism(P, front, hr, hi, BZ + 2.5, BZ + 10));
  const [cr, ci] = rings(-5, -5, 5, 5, 2.5, 1);
  put(solid(g), prism(P, front, cr, ci, BZ + 10, BZ + 13));

  const BR = rings(4, -2.8, R + 3, 2.8, 1.3, 0.7), CR = rings(R - 3, -4, R + 3, 4, 1.5, 0.7);
  const a = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(a.x - drawn) < 1e-4) return;
    drawn = a.x;
    const c = Math.cos(a.x), s = Math.sin(a.x);
    rake.setAttribute("d", seg(P(4 * c, 4 * s, H), P((R - 4) * c, (R - 4) * s, H)) + seg(P((R - 22) * c - 5 * s, (R - 22) * s + 5 * c, H), P((R - 22) * c + 5 * s, (R - 22) * s - 5 * c, H)));
    put(cart, prism(P, front, turn(CR[0], a.x), turn(CR[1], a.x), H, BZ));
    put(bridge, prism(P, front, turn(BR[0], a.x), turn(BR[1], a.x), BZ, BZ + 2.5));
    const side = (o) => [P(8 * c - o * s, 8 * s + o * c, BZ + 7), P((R + 2) * c - o * s, (R + 2) * s + o * c, BZ + 7)];
    const posts = [];
    for (let r = 8; r <= R + 2; r += (R - 6) / 6) for (const o of [-2.4, 2.4]) posts.push(seg(P(r * c - o * s, r * s + o * c, BZ + 2.5), P(r * c - o * s, r * s + o * c, BZ + 7)));
    rail.setAttribute("d", open(side(-2.4)) + open(side(2.4)) + posts.join(""));
  }

  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    a.t = a.t + wrap((t ?? REST) - a.t);
    const deg = Math.round(((a.t * 180) / Math.PI % 360 + 360) % 360);
    read.textContent = t === null ? "rest" : `brg ${deg}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H), r = Math.hypot(x, y);
      aim(r > R + 26 || r < 6 ? null : Math.atan2(y, x));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "thickener",
  means: "A thickener tank: the walkway bridge and rake arm swing round the centre pier to the pointer's bearing.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[301, 183], [26, 176], [200, 263], null],
  mount,
});
