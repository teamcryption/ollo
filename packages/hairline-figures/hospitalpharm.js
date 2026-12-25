/**
 * Medicine trolley: a ward drug trolley on four casters, a tray rim round
 * its top with two pill bottles and a capsule on it, a push bar at one end
 * and four drawers down its front, each with a pull. The pointer picks a
 * drawer on the front face: it slides out, and the drawers beside it come
 * out a little, staggered from it. At rest one drawer stands half open,
 * bright, and another sits a touch proud. The slider is the stagger.
 *
 * The pattern: one of many on a face (lockers). Tweens per drawer; the hit is
 * read on the front face plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 46, D = 28, Z0 = 9, NR = 4, RH = 11, TOPZ = Z0 + NR * RH + 2, OUT = 20, M = 3;
const REST = [1.2, 10, 1.2, 3], FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[0, 0, 0], [W + 5, D, 0], [W + 5, 0, TOPZ + 14], [0, D + OUT, Z0], [0, 0, TOPZ + 8], [0, D + OUT, TOPZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // casters and their forks, under the body
  for (const [cx, cy] of [[5, 5], [W - 5, 5], [5, D - 5], [W - 5, D - 5]]) {
    box(g, cx - 2.6, cy - 2.6, cx + 2.6, cy + 2.6, 0, 4.4, 2.6, 0.8);
    box(g, cx - 1, cy - 1, cx + 1, cy + 1, 4.4, Z0 - 2, 1, 0.4);
  }
  box(g, 0, 0, W, D, Z0 - 2, TOPZ, 3, 1.4);
  // the tray: a rim round the top, its well a dim line
  const tray = box(g, -1, -1, W + 1, D + 1, TOPZ, TOPZ + 3, 3.4, 1.2);
  mk("path", { class: "nf lo", d: poly(rrect(1.5, 1.5, W - 1.5, D - 1.5, 2, 3).map((q) => P(q.u, q.v, TOPZ + 1))) }, tray.g);
  // two bottles with caps and a capsule lying in the tray
  for (const [bx, by, h] of [[10, 8, 11], [18, 7, 8]]) {
    const ring = circ(3.4, 16), inn = circ(2.6, 16);
    put(solid(g), prism(P, front, ring.map((q) => ({ ...q, u: q.u + bx, v: q.v + by })), inn.map((q) => ({ ...q, u: q.u + bx, v: q.v + by })), TOPZ + 1, TOPZ + 1 + h));
    box(g, bx - 2.2, by - 2.2, bx + 2.2, by + 2.2, TOPZ + 1 + h, TOPZ + 3.4 + h, 2.2, 0.6);
  }
  const cap = box(g, 26, 16, 38, 21, TOPZ + 1, TOPZ + 4.6, 2.5, 0.7);
  mk("path", { class: "nf lo", d: seg(P(32, 16, TOPZ + 4.6), P(32, 21, TOPZ + 4.6)) }, cap.g);
  // the drawer mouths, painted before any drawer comes out over them
  const onFace = (y) => (q) => P(q.u, y, q.v);
  const drawers = [];
  for (let r = 0; r < NR; r++) {
    const z0 = Z0 + r * RH + 0.7, z1 = Z0 + (r + 1) * RH - 0.7;
    mk("path", { class: "nf lo", d: poly(rrect(M - 0.5, z0 - 0.5, W - M + 0.5, z1 + 0.5, 1, 2).map(onFace(D))) }, g);
    drawers.push({ r, z0, z1, rest: REST[r] });
  }
  for (const d of drawers) { d.el = solid(g); d.pull = mk("path", { class: "nf" }, d.el.g); d.s = tween(d.rest); d.last = NaN; }
  // the push bar on the near end
  for (const py of [5, D - 5]) box(g, W, py - 1.2, W + 3, py + 1.2, TOPZ - 12, TOPZ + 11, 1.2, 0.4);
  box(g, W + 1.5, 2.5, W + 4.5, D - 2.5, TOPZ + 9, TOPZ + 12, 1.5, 0.5);

  function draw(d, s) {
    const y = D + s, zm = (d.z0 + d.z1) / 2;
    const [o, i] = rings(M, D, W - M, y, 1.2, Math.min(0.9, s * 0.4));
    put(d.el, prism(P, front, o, i, d.z0, d.z1));
    d.pull.setAttribute("d", poly(rrect(W / 2 - 7, zm - 1.4, W / 2 + 7, zm + 1.4, 1.2, 3).map(onFace(y))));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const d of drawers) {
      const s = tval(d.s, now);
      if (s !== d.last) { draw(d, s); d.last = s; }
      if (!tdone(d.s, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  /** The drawer under the point, read on the front face plane (y = D), which never moves. */
  function hit([sx, sy]) {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    const x = ((sx - C.ox) / C.S + D * s) / c, Y = x * s + D * c, z = (Y * C.k - (sy - C.oy) / C.S) / zf;
    if (x < M - 2 || x > W - M + 2 || z < Z0 - 1 || z > Z0 + NR * RH + 1) return -1;
    return clamp(Math.floor((z - Z0) / RH), 0, NR - 1);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    drawers.forEach((d) => {
      const dist = Math.abs(d.r - a);
      tset(d.s, a < 0 ? d.rest : dist === 0 ? OUT : dist === 1 ? 5 : 1.6, now, from < 0 ? 0 : Math.abs(d.r - from) * stag);
      d.el.sil.classList.toggle("hi", d.r === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "drawer " + (NR - a);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "hospitalpharm",
  means: "A ward medicine trolley: the drawer under the pointer slides out, and the drawers beside it come out a little after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[183, 125], [185, 196], [183, 228], null],
  mount,
});
