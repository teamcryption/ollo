/**
 * Athanor: the alchemist's tower furnace, a round masonry tower on a plinth
 * under a domed top and a short flue, with an arched fire door low on its
 * front. The pointer coming near swings the fire door open on its hinge,
 * wider the closer it is, and the heat over the flue rises taller and leans
 * toward the pointer. At rest the door stands just ajar, bright. The slider
 * is how far the door can swing.
 *
 * The pattern: one continuous value from distance (terrain's falloff, clamped)
 * and a lean; the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 21, ZT = 62, A0 = rad(45), REST = 0.22, DW = 8;
const ARCH = fillet([[-DW, 10], [DW, 10], [DW, 30], [-DW, 30]], [1, 1, 7.5, 7.5], 5);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let swing = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-30, -30, 0], [30, 30, 0], [30, -30, 0], [-30, 30, 0], [0, 0, 118], [-14, 14, 112], [14, -14, 112], [36, 36, 20]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const cyl = (t, z, rr = R) => { const a = A0 + t / rr; return P(rr * Math.cos(a), rr * Math.sin(a), z); };

  // plinth, tower, its masonry bands and peep hole, the dome, the flue
  let [r, i] = rings(-30, -30, 30, 30, 7, 1.4);
  put(solid(g), prism(P, front, r, i, 0, 6));
  put(solid(g), prism(P, front, circ(R, 64), circ(R - 1.4, 64), 6, ZT));
  const band = (z) => open(ringAt(P, circ(R, 64).filter((q) => front(q)), z));
  const peep = circ(3.4, 20).map((q) => cyl(q.u, 46 + q.v));
  mk("path", { class: "nf lo", d: band(36) + band(54) + poly(peep) }, g);
  const dome = [];
  for (let k = 0; k <= 6; k++) { const t = (k / 6) * Math.PI / 2; dome.push(...ringAt(P, circ(Math.max(5, R * Math.cos(t)), 48), ZT + 15 * Math.sin(t))); }
  mk("path", { class: "sil", d: poly(hull(dome)) }, g);
  put(solid(g), prism(P, front, circ(5.5, 32), circ(4.4, 32), ZT + 12, ZT + 28));

  // the fire door's opening, the fire inside it, then the door on its hinge
  mk("path", { class: "nf lo", d: poly(ARCH.map(([t, z]) => cyl(t, z))) }, g);
  let fire = "";
  for (const [t, h] of [[-4, 9], [0, 13], [4, 8]]) fire += open([cyl(t - 2.5, 11, R - 1), cyl(t - 0.6, 11 + h * 0.6, R - 1), cyl(t + 0.4, 11 + h, R - 1), cyl(t + 2.5, 11, R - 1)]);
  mk("path", { class: "nf lo", d: fire }, g);
  const door = solid(g);
  door.sil.classList.add("hi");
  const heat = mk("path", { class: "nf lo" }, g);

  const so = spring(REST), sl = spring(-0.4);
  let last = "";
  function draw() {
    const key = so.x.toFixed(3) + sl.x.toFixed(3);
    if (key === last) return;
    last = key;
    const a = rad(swing) * so.x, ca = Math.cos(a), sa = Math.sin(a);
    const T = [-Math.sin(A0), Math.cos(A0)], N = [Math.cos(A0), Math.sin(A0)], hx = (R + 1.7) * N[0] - DW * T[0], hy = (R + 1.7) * N[1] - DW * T[1];
    const at = (t, z, d) => { const w = t + DW; return P(hx + w * (ca * T[0] + sa * N[0]) + d * (ca * N[0] - sa * T[0]), hy + w * (ca * T[1] + sa * N[1]) + d * (ca * N[1] - sa * T[1]), z); };
    const f0 = ARCH.map(([t, z]) => at(t, z, 0)), f1 = ARCH.map(([t, z]) => at(t, z, 1.4));
    door.sil.setAttribute("d", poly(hull(f0.concat(f1))));
    door.cr.setAttribute("d", seg(at(-5, 15, 1.4), at(5, 15, 1.4)) + seg(at(-5, 19, 1.4), at(5, 19, 1.4)) + seg(at(-5, 23, 1.4), at(5, 23, 1.4)));
    // heat over the flue: three wavering lines, taller with the fire, leaning to the pointer
    const hh = lerp(8, 26, so.x);
    let d = "";
    for (const off of [-3, 0, 3]) {
      const pts = [];
      for (let k = 0; k <= 10; k++) {
        const s = k / 10, wob = 1.4 * Math.sin(s * Math.PI * 3 + off), lean = sl.x * 12 * s * s;
        pts.push(P(off * 0.7 + wob * 0.7 + lean * 0.7, -off * 0.7 - wob * 0.7 - lean * 0.7, ZT + 31 + s * hh));
      }
      d += open(pts);
    }
    heat.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m1 = stepS(so, dt), m2 = stepS(sl, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  // the hit: the pointer on the ground, its distance to the door and its side
  let over = false;
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0), d = Math.hypot(x - 32, y - 32);
    over = d < 150;
    so.t = over ? Math.max(REST, clamp(1 - (d - 10) / 100, 0, 1)) : REST;
    sl.t = over ? clamp((x - y) / 60, -1, 1) : -0.4;
    read.textContent = over ? Math.round(lerp(300, 1100, so.t) / 10) * 10 + "°C" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move, leave: () => { over = false; so.t = REST; sl.t = -0.4; read.textContent = "rest"; B.wake(); } }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  draw();
  return { set: (v) => { swing = v; last = ""; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "athanor",
  means: "An alchemist's athanor: the fire door swings open as the pointer nears, and the heat over the flue rises toward it.",
  rules: [1, 3, 5, 8],
  range: [40, 70, 110],
  tour: [[150, 270], [200, 293], [260, 250], null],
  mount,
});
