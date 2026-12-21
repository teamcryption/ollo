/**
 * Cobot: a work bench with a small two-link robot arm bolted at its back and
 * a row of four parts along its front; a worker stands at the bench holding
 * the part the arm just passed. The pointer picks a part along the row: the
 * arm reaches over and lifts it, the neighbours nudge after it. At rest the
 * arm hands a part to the worker, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by screen x.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, circ, tset, tval, tdone, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XS = [-34, -22, -10, 2], PY = 8, TOP = 30, BASE = [14, -8, TOP + 6], L1 = 30, L2 = 28, HAND = [48, 0, 41];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-44, -16, 0], [44, 16, 0], [44, -16, 0], [-44, 16, 0], [14, -8, 80], [62, 6, 0], [58, 0, 66]], 200, 166);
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

  // the bench: two end panels under a thick top, a tray groove along the front
  box(g, -40, -14, -35, 14, 0, TOP - 4); box(g, 35, -14, 40, 14, 0, TOP - 4);
  box(g, -44, -16, 44, 16, TOP - 4, TOP, 3, 1.4);
  put(solid(g), prism(P, front, ...rings(-40, 3, 8, 13, 3, 1), TOP, TOP + 1.2));
  box(g, BASE[0] - 6, BASE[1] - 6, BASE[0] + 6, BASE[1] + 6, TOP, TOP + 3, 6, 1.5);
  // the parts on the tray, then the arm over them
  const parts = XS.map((x, k) => {
    const s = solid(g);
    return { k, x, s, z: tween(0), last: NaN };
  });
  const upper = mk("path", { class: "sil" }, g), elbow = mk("path", { class: "sil" }, g), fore = mk("path", { class: "sil" }, g);
  const tower = mk("path", { class: "sil" }, g), grip = mk("path", { class: "sil" }, g);
  tube(tower, [BASE[0], BASE[1], TOP + 2], BASE, 4.5);
  // the worker at the bench's end, side on, the handed part in both hands
  const wg = mk("g", {}, svg);
  const legA = mk("path", { class: "sil" }, wg), legB = mk("path", { class: "sil" }, wg), armA = mk("path", { class: "sil" }, wg);
  tube(legA, [58, -3.5, 0], [58, -3.5, 30], 3.2); tube(legB, [58, 3.5, 0], [58, 3.5, 30], 3.2);
  tube(armA, [57, -6, 50], [49, -3.5, 37], 2.2);
  const held = box(wg, HAND[0] - 3.5, HAND[1] - 3.5, HAND[0] + 3.5, HAND[1] + 3.5, HAND[2] - 6, HAND[2] - 1, 1.5, 0.8);
  const torso = mk("path", { class: "sil" }, wg), head = mk("path", { class: "sil" }, wg), armB = mk("path", { class: "sil" }, wg);
  tube(torso, [58, 0, 32], [58, 0, 50], 7); ball(head, [57, 0, 60], 5);
  tube(armB, [57, 6, 50], [49, 3.5, 37], 2.2);

  const hx = tween(HAND[0]), hy = tween(HAND[1]), hz = tween(HAND[2] + 3);
  let lastKey = "";
  function drawArm(t) {
    const key = t.map((v) => v.toFixed(2)).join();
    if (key === lastKey) return;
    lastKey = key;
    const dx = t[0] - BASE[0], dy = t[1] - BASE[1], dz = t[2] - BASE[2], d = Math.hypot(dx, dy) || 0.01, yaw = Math.atan2(dy, dx);
    const D = clamp(Math.hypot(d, dz), 8, L1 + L2 - 0.5), a = Math.atan2(dz, d) + Math.acos((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D));
    const e = [BASE[0] + Math.cos(yaw) * L1 * Math.cos(a), BASE[1] + Math.sin(yaw) * L1 * Math.cos(a), BASE[2] + L1 * Math.sin(a)];
    tube(upper, BASE, e, 3.4); ball(elbow, e, 4); tube(fore, e, t, 2.6);
    tube(grip, t, [t[0], t[1], t[2] - 5], 3.2);
  }
  function drawPart(p, z) {
    if (z === p.last) return;
    p.last = z;
    put(p.s, prism(P, front, ...rings(p.x - 3.5, PY - 3.5, p.x + 3.5, PY + 3.5, 1.5, 0.8), TOP + 1.2 + z, TOP + 6.2 + z));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    parts.forEach((p) => { drawPart(p, tval(p.z, now)); if (!tdone(p.z, now)) moving = true; });
    drawArm([tval(hx, now), tval(hy, now), tval(hz, now)]);
    return moving || !tdone(hx, now) || !tdone(hy, now) || !tdone(hz, now);
  });
  bag.add(B.unregister);

  // the hit: nearest part by its rest centre's screen x, over the bench only
  function hit([sx, sy]) {
    const top = P(0, 0, TOP)[1];
    if (sy < top - 70 || sy > top + 40) return -1;
    let best = -1, bd = 16;
    parts.forEach((p) => { const d = Math.abs(P(p.x, PY, TOP + 3)[0] - sx); if (d < bd) { bd = d; best = p.k; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    parts.forEach((p, k) => {
      const z = a < 0 ? 0 : k === a ? 12 : Math.max(0, 2.5 - Math.abs(k - a));
      tset(p.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      p.s.sil.classList.toggle("hi", k === a);
    });
    held.sil.classList.toggle("hi", a < 0);
    const t = a < 0 ? [HAND[0], HAND[1], HAND[2] + 3] : [XS[a], PY, TOP + 23];
    tset(hx, t[0], now, 0); tset(hy, t[1], now, 0); tset(hz, t[2], now, 0);
    read.textContent = a < 0 ? "rest" : "parts " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "cobot",
  means: "A cobot at a work bench: the arm reaches for the part under the pointer and lifts it; at rest it hands one to the worker.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[140, 135], [169, 147], [190, 157], null],
  mount,
});
