/**
 * Standpipe: a hydrant standpipe on a square plate, a column with a collar, a
 * side outlet with its spout, and a T valve key on the cap. The pointer is
 * where the key is pulled: the bar turns on a spring to point at it, and how
 * far it has turned from shut is how open the valve stands. At rest the key is
 * a little open, bright. The slider is how quickly the key follows.
 *
 * The pattern: a continuous aim on one angle; the hit is on the ground plane.
 */
const {
  Cam, circ, fit, facing, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const B0 = 22, ZC = 64, BAR = 19, SHUT = -Math.PI / 4, REST = SHUT + 0.5;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const half = (a) => a - Math.PI * Math.round(a / Math.PI);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  const ext = [[-B0, -B0, 0], [B0, B0, 0], [B0, -B0, 0], [-B0, B0, 0]];
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ext.push([BAR * Math.cos(a), BAR * Math.sin(a), ZC + 9]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const S = (ring, inner, z0, z1) => put(solid(g), prism(P, front, ring, inner, z0, z1));
  S(...rings(-B0, -B0, B0, B0, 5, 1.6), 0, 5);
  S(circ(5.2, 32), null, 5, 44);
  S(...rings(13.5, -2.6, 18.5, 2.6, 1.6, 0.7), 22, 31);
  S(...rings(2, -2.8, 18.5, 2.8, 1.4, 0.7), 31, 36.5);
  S(circ(7.6, 40), circ(6.6, 40), 44, 49);
  S(circ(5.2, 32), null, 49, ZC);
  S(circ(6.8, 40), circ(5.8, 40), ZC, ZC + 3.5);
  S(circ(1.8, 20), null, ZC + 3.5, ZC + 7);
  const bar = solid(g);
  bar.sil.classList.add("hi");
  const [BR, BI] = rings(-BAR, -1.7, BAR, 1.7, 1, 0.6);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    put(bar, prism(P, front, turn(BR, sp.x), turn(BI, sp.x), ZC + 6.5, ZC + 10));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(a) {
    sp.t = sp.t + half((a == null ? REST : a) - sp.t);
    const open = (((sp.t - SHUT) % Math.PI) + Math.PI) % Math.PI;
    read.textContent = a == null ? "rest" : Math.round((open / Math.PI) * 100) + "%";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r > 110) return aim(null);
      if (r > 3) aim(Math.atan2(y, x));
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
  name: "standpipe",
  means: "A hydrant standpipe: the T valve key on its cap turns toward the pointer, and the turn is how open the valve is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[239, 300], [330, 240], [90, 250], null],
  mount,
});
