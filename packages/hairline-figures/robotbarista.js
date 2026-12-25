/**
 * Robot barista: a coffee kiosk, a counter with a back wall and awning, an
 * espresso machine at one end and a small arm in the middle; four cups wait
 * on the serving hatch's ledge along the front. The pointer picks a cup along
 * the ledge: the arm swings over it, and the cups up to it take their lids
 * and rise a little, spreading from the pointer. At rest the arm holds a cup
 * under the machine's spout, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by screen x.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, tset, tval, tdone, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XS = [-10, 4, 18, 32], CY = 18, TOP = 30, BASE = [8, -6, TOP + 5], L1 = 22, L2 = 22, SPOUT = [-27, 2, TOP + 12];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-42, -20, 0], [42, 22, 0], [42, -20, 0], [-42, 22, 0], [-42, -20, 74], [42, -20, 74]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const s = solid(p); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  function tube(el, a, b, r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, n = d.map((x) => x / L);
    let u = Math.abs(n[2]) < 0.95 ? [-n[1], n[0], 0] : [1, 0, 0];
    const ul = Math.hypot(...u); u = u.map((x) => x / ul);
    const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], pts = [];
    for (const c of [a, b]) for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; pts.push(P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])))); }
    el.setAttribute("d", poly(hull(pts)));
  }
  const ball = (el, c, r) => tube(el, [c[0], c[1], c[2] - r * 0.5], [c[0], c[1], c[2] + r * 0.5], r);

  // the kiosk: back wall and awning, counter, the hatch ledge along the front
  box(g, -42, -20, 42, -15, 0, 66, 2, 0.8);
  box(g, -42, -20, 42, -6, 66, 72, 3, 1);
  box(g, -40, -15, 40, 14, 0, TOP, 3, 1.4);
  box(g, -16, 14, 40, 22, TOP - 3, TOP, 2, 0.8);
  // the machine: body, group head and spout, drip tray
  box(g, -38, -13, -18, 0, TOP, TOP + 26, 3, 1.2);
  box(g, -31, -2, -23, 4, TOP + 17, TOP + 21, 2, 0.6);
  box(g, -34, 0, -20, 8, TOP, TOP + 2, 2, 0.6);
  box(g, BASE[0] - 6, BASE[1] - 6, BASE[0] + 6, BASE[1] + 6, TOP, TOP + 2, 6, 1.5);
  const cups = XS.map((x, k) => ({ k, x, s: solid(g), lid: solid(g), z: tween(0), last: NaN }));
  const tower = mk("path", { class: "sil" }, g), upper = mk("path", { class: "sil" }, g), elbow = mk("path", { class: "sil" }, g), fore = mk("path", { class: "sil" }, g);
  const grip = mk("path", { class: "sil" }, g), held = solid(g);
  tube(tower, [BASE[0], BASE[1], TOP + 1], BASE, 4);

  const hx = tween(SPOUT[0]), hy = tween(SPOUT[1]), hz = tween(SPOUT[2]);
  let lastKey = "", holding = true;
  function drawArm(t) {
    const key = t.map((v) => v.toFixed(2)).join() + holding;
    if (key === lastKey) return;
    lastKey = key;
    const dx = t[0] - BASE[0], dy = t[1] - BASE[1], dz = t[2] + 8 - BASE[2], d = Math.hypot(dx, dy) || 0.01, yaw = Math.atan2(dy, dx);
    const D = clamp(Math.hypot(d, dz), 8, L1 + L2 - 0.5), a = Math.atan2(dz, d) + Math.acos((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D));
    const e = [BASE[0] + Math.cos(yaw) * L1 * Math.cos(a), BASE[1] + Math.sin(yaw) * L1 * Math.cos(a), BASE[2] + L1 * Math.sin(a)];
    const w = [t[0], t[1], t[2] + 8];
    tube(upper, BASE, e, 3); ball(elbow, e, 3.6); tube(fore, e, w, 2.4); tube(grip, w, [t[0], t[1], t[2] + 3], 3);

    put(held, holding ? prism(P, front, ...rings(t[0] - 3, t[1] - 3, t[0] + 3, t[1] + 3, 3, 0.8), t[2] - 5, t[2] + 2) : { sil: "", crease: "" });
  }
  function drawCup(c, z) {
    if (z === c.last) return;
    c.last = z;
    const lidOn = z > 0.4, z0 = TOP + z;
    put(c.s, prism(P, front, ...rings(c.x - 3, CY - 3, c.x + 3, CY + 3, 3, 0.8), z0, z0 + 7));

    put(c.lid, lidOn ? prism(P, front, ...rings(c.x - 3.6, CY - 3.6, c.x + 3.6, CY + 3.6, 3.6, 0.8), z0 + 7, z0 + 8.6) : { sil: "", crease: "" });
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    cups.forEach((c) => { drawCup(c, tval(c.z, now)); if (!tdone(c.z, now)) moving = true; });
    drawArm([tval(hx, now), tval(hy, now), tval(hz, now)]);
    return moving || !tdone(hx, now) || !tdone(hy, now) || !tdone(hz, now);
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const y0 = P(0, CY, TOP)[1];
    if (sy < y0 - 70 || sy > y0 + 30) return -1;
    let best = -1, bd = 16;
    cups.forEach((c) => { const d = Math.abs(P(c.x, CY, TOP + 4)[0] - sx); if (d < bd) { bd = d; best = c.k; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    holding = a < 0;
    cups.forEach((c, k) => {
      tset(c.z, a >= 0 && k <= a ? 6 : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      c.s.sil.classList.toggle("hi", k === a);
    });
    held.sil.classList.toggle("hi", a < 0);
    const t = a < 0 ? SPOUT : [XS[a], CY, TOP + 16];
    tset(hx, t[0], now, 0); tset(hy, t[1], now, 0); tset(hz, t[2], now, 0);
    read.textContent = a < 0 ? "rest" : "cups " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "robotbarista",
  means: "A robot barista kiosk: the arm swings over the cup under the pointer, and the cups up to it take lids and rise.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[180, 183], [202, 194], [224, 205], null],
  mount,
});
