/**
 * Sorghum mill: three upright rollers in a frame on a base, a hub on top of
 * the middle roller and a long sweep pole running out from it. The pointer is
 * where the mule walks: the pole swings round to point at it on a spring, the
 * middle roller turns with it and the two outer rollers turn the other way.
 * At rest the pole lies out to the right, bright. The slider is how quickly
 * the pole follows.
 *
 * The pattern: a continuous aim on an angle; the hit is the ground plane.
 */
const {
  Cam, circ, fit, facing, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 74, RR = 8, RZ = 40, PZ = 50, REST = -0.35;
const rot = (ring, a) => { const c = Math.cos(a), s = Math.sin(a); return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c })); };
const at = (ring, x) => ring.map((q) => ({ ...q, u: q.u + x }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  const ext = [];
  for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; ext.push([L * Math.cos(t), L * Math.sin(t), PZ + 4]); }
  fit(C, ext.concat([[-34, -16, -4], [34, 16, -4], [0, 0, PZ + 8]]), 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-34, -16, 34, 16, 7, 2);
  put(solid(g), prism(P, front, br, bi, -4, 0));
  const rollers = [-19, 0, 19].map((x, k) => {
    put(solid(g), prism(P, front, at(circ(RR, 28), x), at(circ(RR - 1.2, 28), x), 0, RZ));
    return { x, dir: k === 1 ? 1 : -1, groove: mk("path", { class: "nf lo" }, g) };
  });
  const [tr, ti] = rings(-30, -10, 30, 10, 5, 1.6);
  put(solid(g), prism(P, front, tr, ti, RZ, RZ + 4));
  const hub = solid(g);
  put(hub, prism(P, front, circ(4.5, 20), circ(3.3, 20), RZ + 4, PZ + 7));
  const pole = solid(g);
  pole.sil.classList.add("hi");

  const a = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;
  function draw() {
    const v = Math.round(a.x * 500) / 500;
    if (v === last) return;
    last = v;
    put(pole, prism(P, front, rot(rrect(4, -2.4, L, 2.4, 2, 4), v), rot(rrect(4.9, -1.5, L - 0.9, 1.5, 1.1, 4), v), PZ, PZ + 4));
    // near half of the circle: the pole is painted over the hub, far half under it
    if (Math.cos(v) + Math.sin(v) > 0) g.append(pole.g); else g.insertBefore(pole.g, hub.g);
    for (const r of rollers) {
      const p = r.dir * v * 2.2, q = { nu: Math.cos(p), nv: Math.sin(p) };
      const x = r.x + RR * Math.cos(p), y = RR * Math.sin(p);
      r.groove.setAttribute("d", front(q) ? seg(P(x, y, 3), P(x, y, RZ - 3)) : "");
    }
    const deg = Math.round(((v * 180) / Math.PI % 360 + 360) % 360);
    read.textContent = over ? deg + "°" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) { let d = t - a.t; d = Math.atan2(Math.sin(d), Math.cos(d)); a.t += d; last = NaN; B.wake(); }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, PZ + 2), r = Math.hypot(x, y);
      over = r > 12 && r < L + 40;
      aim(over ? Math.atan2(y, x) : REST);
    },
    leave: () => { over = false; aim(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  return { set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "sorghummill",
  means: "A three-roller sorghum mill: the long sweep pole circles round to point at the pointer, turning the rollers.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[313, 162], [283, 94], [84, 78], null],
  mount,
});
