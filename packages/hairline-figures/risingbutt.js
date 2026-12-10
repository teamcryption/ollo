/**
 * Rising butt hinge: two leaves on one pin, the fixed leaf with the lower
 * knuckle, the free leaf with the upper one, their meeting cut as a helix. The
 * pointer is where the door should open to: the free leaf swings round the pin
 * on a spring, and as it opens it climbs the helix, a gap opening between the
 * knuckles. At rest the leaf stands part open, its knuckle bright. The slider
 * is how quickly the leaf follows.
 *
 * The pattern: a continuous aim (straphinge's spring, on one angle); the hit
 * is on the plane through the knuckles' meeting, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 54, R = 4.2, W = 30, FA = -112, REST = 70, O0 = 12, O1 = 180, RISE = 9;
const deg = Math.PI / 180;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.9);
  const ext = [];
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ext.push([(W + 2) * Math.cos(a), (W + 2) * Math.sin(a), 0], [(W + 2) * Math.cos(a), (W + 2) * Math.sin(a), H + RISE]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const LEAF = rings(R - 0.6, -0.9, W, 0.9, 0.8, 0.3)[0];
  const holes = (a, z0, el) => {
    let d = "";
    for (const [u, z] of [[11, z0 + 12], [22, z0 + 22], [11, z0 + 42], [22, z0 + 52]]) {
      const c = Math.cos(a), s = Math.sin(a), q = P(u * c - 1 * s, u * s + 1 * c, z);
      d += seg([q[0] - 1, q[1]], [q[0] + 1, q[1]]);
    }
    el.setAttribute("d", d);
  };
  const fixed = solid(g);
  put(fixed, prism(P, front, turn(LEAF, FA * deg), null, 0, H));
  holes(FA * deg, 0, mk("path", { class: "nf lo" }, g));
  const pinG = mk("g", {}, g);
  put(solid(pinG), prism(P, front, circ(R, 32), circ(R - 0.9, 32), 0, H / 2));
  put(solid(pinG), prism(P, front, circ(1.6, 20), null, H / 2, H / 2 + RISE + 1));
  const upper = solid(pinG);
  const leafG = mk("g", {}, g), leaf = solid(leafG), lh = mk("path", { class: "nf lo" }, leafG);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, after = null;

  function draw() {
    const o = sp.x;
    if (Math.abs(o - drawn) < 1e-3) return;
    drawn = o;
    const a = (FA + o) * deg, z = (o / 180) * RISE;
    put(upper, prism(P, front, circ(R, 32), circ(R - 0.9, 32), H / 2 + z, H + z));
    put(leaf, prism(P, front, turn(LEAF, a), null, z, H + z));
    holes(a, z, lh);
    const nearer = Math.cos(a) + Math.sin(a) > 0;
    if (nearer !== after) { after = nearer; if (nearer) pinG.after(leafG); else pinG.before(leafG); }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over ?? REST;
    upper.sil.classList.toggle("hi", over === null);
    leaf.sil.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : ((over / 180) * RISE).toFixed(1) + " mm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H / 2), r = Math.hypot(x, y);
      if (r < 6 || r > W + 30) over = null;
      else { let o = Math.atan2(y, x) / deg - FA; o = ((o % 360) + 360) % 360; over = clamp(o > 270 ? O0 : o, O0, O1); }
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "risingbutt",
  means: "A rising butt hinge: the free leaf swings round the pin toward the pointer and climbs its helix as it opens.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[194, 239], [263, 136], [156, 234], null],
  mount,
});
