/**
 * Cycloidal propeller: a Voith-Schneider rotor seen from under the hull, a
 * round disc in its well with five upright blades round its rim. The pointer
 * is where the thrust should go: the disc turns its marked blade toward it on
 * a spring, and every blade pitches round the steering point, which moves
 * out toward the pointer as it nears. At rest the blades sit gently pitched.
 * The slider is how quickly the rotor follows.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rrect, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const RW = 54, RD = 46, RB = 36, NB = 5, H = 30, REST = [0.4, 7];
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  const ext = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([RW * Math.cos(a), RW * Math.sin(a), 0], [(RB + 9) * Math.cos(a), (RB + 9) * Math.sin(a), 6 + H]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RW, 96), circ(RW - 2, 96), 0, 2));
  const disc = solid(g), hub = solid(g);
  const mark = flatDot(g, C, 1.4, "dot");
  const bl = mk("g", {}, g);
  const blades = Array.from({ length: NB }, (_, i) => ({ i, s: solid(bl), base: solid(bl) }));
  const opt = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const th = spring(REST[0], opt), ex = spring(REST[1], opt), ea = spring(REST[0], opt);
  let last = "", over = null;

  function draw() {
    const key = th.x.toFixed(3) + ex.x.toFixed(2) + ea.x.toFixed(3);
    if (key === last) return;
    last = key;
    put(disc, prism(P, front, circ(RD, 96), circ(RD - 1.6, 96), 2, 6));
    put(hub, prism(P, front, circ(8, 32), circ(6.8, 32), 6, 8));
    const nx = ex.x * Math.cos(ea.x), ny = ex.x * Math.sin(ea.x);
    const at = blades.map((b) => {
      const a = th.x + (b.i / NB) * Math.PI * 2, bx = RB * Math.cos(a), by = RB * Math.sin(a);
      return { b, a, bx, by };
    }).sort((p, q) => p.bx + p.by - (q.bx + q.by));
    for (const { b, a, bx, by } of at) {
      const pitch = Math.atan2(ny - by, nx - bx) + Math.PI / 2;
      put(b.base, prism(P, front, turn(circ(4.2, 20), 0, bx, by), null, 6, 7.5));
      put(b.s, prism(P, front, turn(rrect(-10, -1.8, 10, 1.8, 1.7), pitch, bx, by), turn(rrect(-9, -0.9, 9, 0.9, 0.8), pitch, bx, by), 7.5, 6 + H));
      bl.appendChild(b.base.g); bl.appendChild(b.s.g);
    }
    place(mark, P((RD - 4) * Math.cos(th.x), (RD - 4) * Math.sin(th.x), 6));
  }
  const B = register(stage, (dt) => { const a = stepS(th, dt), b = stepS(ex, dt), c = stepS(ea, dt); draw(); return a || b || c; });
  bag.add(B.unregister);

  function retarget() {
    const [a, r] = over ?? REST;
    th.t = th.t + wrap(a - th.t);
    ea.t = ea.t + wrap(a - ea.t);
    ex.t = r;
    blades[0].s.sil.classList.toggle("hi", over != null);
    mark.setAttribute("class", over ? "dot off" : "dot");
    read.textContent = over ? `${Math.round(40 + 4 * r)} rpm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 6), d = Math.hypot(x, y);
      over = d > RW + 30 || d < 3 ? null : [Math.atan2(y, x), clamp(6 + 24 * (1 - d / (RW + 30)) * 1.4, 6, 30)];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return { set: (v) => { for (const s of [th, ex, ea]) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "voithschneider",
  means: "A cycloidal propeller: the rotor turns its marked blade toward the pointer and all five blades pitch to steer its thrust there.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[276, 222], [200, 222], [124, 222], null],
  mount,
});
