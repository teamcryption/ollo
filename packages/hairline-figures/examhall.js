/**
 * Exam hall: nine single desks in rows before a big wall clock, a paper on
 * every desk and a stool behind it. The papers around the pointer turn over,
 * spreading out from it, the nearest lifted highest and bright, and the
 * clock's hand moves on. At rest most lie face down and one is being lifted,
 * bright. The slider is the reach.
 *
 * The pattern: a grid on the ground with a stagger by distance; the hit is on
 * the plane of the desk tops, which never moves.
 */
const {
  Cam, circ, facing, fillet, fit, open, poly, prism, proj, rings, seg, unproj, tween, tset, tval, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const NX = 3, NY = 3, SX = 41, SY = 38, LX = 134, LY = 130, H = 68, ZD = 19, HW = 10, HV = 9, FAV = 4;
const REST = [0, 180, 0, 0, 62, 0, 180, 0, 0], CX = 66, CZ = 43, CR = 18;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[0, 0, H], [LX, 0, -6], [0, LY, -6], [LX, LY, -6], [0, LY, H], [LX, 0, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b || 0.5); put(solid(par), prism(P, front, o, b ? i : null, z0, z1)); };
  const path = (par, cls, d = "") => mk("path", { class: cls, d }, par);

  box(g, 0, 0, LX, LY, -6, 0, 4, 1.6);
  box(g, 0, 0, LX, 4, 0, H);
  box(g, 0, 0, 4, LY, 0, H);
  // tall sash windows down the left wall
  for (const y0 of [16, 54, 92]) {
    path(g, "", poly(fillet([P(4, y0, 24), P(4, y0 + 22, 24), P(4, y0 + 22, 58), P(4, y0, 58)], [1.5, 1.5, 1.5, 1.5])));
    path(g, "nf lo", seg(P(4, y0 + 11, 24), P(4, y0 + 11, 58)) + seg(P(4, y0, 42), P(4, y0 + 22, 42)));
  }
  // the clock: a thick round case, a dial ring, twelve ticks and two hands
  const face = (r, y) => circ(r, 56).map((q) => P(CX + q.u, y, CZ + q.v));
  path(g, "sil", poly(face(CR, 4))); path(g, "sil", poly(face(CR, 8)));
  path(g, "nf lo", poly(face(CR - 2.4, 8)));
  const at = (a, r) => P(CX + r * Math.sin(a), 8, CZ + r * Math.cos(a));
  path(g, "nf", Array.from({ length: 12 }, (_, k) => seg(at(k * Math.PI / 6, k % 3 ? 12.8 : 11), at(k * Math.PI / 6, 14.2))).join(""));
  path(g, "nf sil", seg(at(0, 0), at(-Math.PI / 3, 7.5)));
  const hand = path(g, "nf sil");

  const desks = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) desks.push({ k: j * NX + i, x: 26 + i * SX, y: 24 + j * SY });
  for (const d of [...desks].sort((a, b) => a.x + a.y - b.x - b.y)) {
    const G = mk("g", {}, g), { x, y } = d;
    box(G, x - 12.5, y - 9, x - 10.3, y + 9, 0, ZD - 2, 0.8, 0);
    path(G, "nf lo", seg(P(x - 10, y - 7, 10), P(x + 10, y - 7, 10)));
    box(G, x + 10.3, y - 9, x + 12.5, y + 9, 0, ZD - 2, 0.8, 0);
    box(G, x - 14, y - 11, x + 14, y + 11, ZD - 2, ZD, 1.6, 0.9);
    d.paper = path(G, "sil"); d.lines = path(G, "nf lo");
    const [post, seat, rim] = [circ(1.4, 12), circ(5.2, 28), circ(4.2, 28)].map((r) => r.map((q) => ({ ...q, u: q.u + x, v: q.v + y + 17 })));
    put(solid(G), prism(P, front, post, null, 0, 8)); put(solid(G), prism(P, front, seat, rim, 8, 10));
    d.tw = tween(REST[d.k]); d.up = tween(0); d.last = "";
  }
  const clock = tween(60);
  let lastC = NaN;

  function draw(now) {
    for (const d of desks) {
      const a = tval(d.tw, now), up = tval(d.up, now), key = a + "," + up;
      if (key === d.last) continue;
      d.last = key;
      const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), z = ZD + 0.6 + up + (HW + 1) * Math.abs(s);
      const Q = (u, v) => P(d.x + u * c, d.y - 0.5 + v, z + u * s);
      d.paper.setAttribute("d", poly(fillet([Q(-HW, -HV), Q(HW, -HV), Q(HW, HV), Q(-HW, HV)], [1, 1, 1, 1])));
      // the written side faces the viewer once the sheet is up
      const written = 0.612 * s - 0.5 * c > 0.05;
      d.lines.setAttribute("d", written ? [-4.8, -1.6, 1.6, 4.8].map((v, i) => open([Q(-6.4, v), Q(i === 3 ? 0 : 6.4, v)])).join("") : "");
    }
    const m = tval(clock, now);
    if (m !== lastC) { lastC = m; hand.setAttribute("d", seg(at(0, 0), at(m * Math.PI / 180, 12))); }
  }
  const B = register(stage, (_dt, now) => { draw(now); return !tdone(clock, now) || desks.some((d) => !tdone(d.tw, now) || !tdone(d.up, now)); });
  bag.add(B.unregister);

  function retarget() {
    const now = performance.now();
    let near = null, best = Infinity, n = 0;
    if (over) for (const d of desks) { const q = Math.hypot(over[0] - d.x, over[1] - d.y); if (q < best) { best = q; near = d; } }
    for (const d of desks) {
      const q = near ? Math.hypot(near.x - d.x, near.y - d.y) / SX : 0, turned = near && q <= reach;
      if (turned) n++;
      tset(d.tw, !near ? REST[d.k] : d === near ? 100 : turned ? 112 + 18 * q : 0, now, q * 60);
      tset(d.up, d === near ? 19 : turned ? 17 - 6 * q : 0, now, q * 60);
      d.paper.classList.toggle("hi", near ? d === near : d.k === FAV);
    }
    tset(clock, near ? 60 + n * 30 : 60, now, 0);
    read.textContent = near ? n + " papers" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], ZD); over = x > -14 && y > -14 && x < LX + 12 && y < LY + 12 ? [x, y] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(performance.now()); retarget();
  return { set: (v) => { reach = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "examhall",
  means: "An exam hall: the papers on the desks around the pointer turn over, the nearest lifted highest, and the clock moves on.",
  rules: [1, 2, 4, 5],
  range: [1, 1.5, 2.2],
  tour: [[119, 176], [287, 180], [203, 178], null],
  mount,
});
