/**
 * Patcher machine: a shoe-repair sewing machine on a round base and pedestal,
 * its column carrying the upper arm and needle head, the long horn under it
 * and the handwheel at the back. The pointer is where the work is: the whole
 * machine swivels on its pedestal to bring the head round to face it. At rest
 * it stands turned to the right and the needle is bright. The slider is how
 * quickly it follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (office chairs' spring, on one angle); the
 * hit is on the plane at the head's height, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const REST = rad(-40), RA = 52;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  const ext = [];
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ext.push([RA * Math.cos(a), RA * Math.sin(a), 40], [RA * Math.cos(a), RA * Math.sin(a), 84], [17 * Math.cos(a), 17 * Math.sin(a), 0]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(17, 48), circ(15.6, 48), 0, 5));
  put(solid(g), prism(P, front, circ(5, 24), null, 5, 22));
  const dyn = mk("g", {}, g);
  const wheelG = mk("g", {}, dyn), colG = mk("g", {}, dyn), armG = mk("g", {}, dyn);
  const wheel = mk("path", { class: "sil" }, wheelG);
  put(solid(colG), prism(P, front, circ(5.5, 24), circ(4.4, 24), 22, 80));
  const horn = solid(armG), needle = mk("path", { class: "nf sil" }, armG), arm = solid(armG), head = solid(armG);
  const HORN = rings(2, -3, 50, 3, 2.5, 1), ARM = rings(0, -4.5, 46, 4.5, 3, 1.2), HEAD = rings(38, -5.5, 50, 5.5, 2.5, 1);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, nearSide = null;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const T = (r) => turn(r, a), c = Math.cos(a), s = Math.sin(a);
    put(horn, prism(P, front, T(HORN[0]), T(HORN[1]), 40, 46));
    put(arm, prism(P, front, T(ARM[0]), T(ARM[1]), 72, 81));
    put(head, prism(P, front, T(HEAD[0]), T(HEAD[1]), 58, 81));
    needle.setAttribute("d", seg(P(44 * c, 44 * s, 58), P(44 * c, 44 * s, 51)));
    const disc = (x) => Array.from({ length: 28 }, (_, i) => {
      const t = (i / 28) * Math.PI * 2, y = 12 * Math.cos(t), z = 72 + 12 * Math.sin(t);
      return P(x * c - y * s, x * s + y * c, z);
    });
    wheel.setAttribute("d", poly(hull(disc(-6).concat(disc(-10)))));
    const ns = c + s > 0;
    if (ns !== nearSide) {
      nearSide = ns;
      if (ns) { dyn.append(wheelG, colG, armG); armG.append(horn.g, needle, arm.g, head.g); }
      else { dyn.append(armG, colG, wheelG); armG.append(horn.g, needle, head.g, arm.g); }
    }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const aim = over === null ? REST : over;
    sp.t = sp.t + wrap(aim - sp.t);
    head.sil.classList.toggle("hi", over !== null);
    arm.sil.classList.toggle("hi", over !== null);
    needle.classList.toggle("hi", over === null);
    const deg = Math.round(((over * 180) / Math.PI + 360) % 360);
    read.textContent = over === null ? "rest" : deg + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 60), r = Math.hypot(x, y);
      if (r > RA + 50) over = null;
      else if (r > 6) over = Math.atan2(y, x);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "patchermachine",
  means: "A shoe patcher sewing machine: it swivels on its pedestal to bring the arm and needle head round to face the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[297, 107], [110, 140], [200, 230], null],
  mount,
});
