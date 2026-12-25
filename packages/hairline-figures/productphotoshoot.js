/**
 * Product photo shoot: a light tent with a pump bottle on a turntable, a
 * softbox on a stand at either side and a camera on its tripod in front. The
 * pointer goes round the turntable and the bottle turns to face it, the
 * softboxes swinging and changing height with it. At rest the bottle stands at a three
 * quarter turn, bright. The slider is how quickly the table follows.
 *
 * The pattern: a continuous angle on a spring (officechairs), taken the
 * short way round; the hit is the turntable's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, mk, place, poly, prism, proj, rad, rings, rrect, seg, spring, stepS, unproj,
  disposer, pointer, put, register, solid,
} = HL;

const TX = 47, TY = 25, T = 69, TH = 76, RT = 21, ZT = 5, REST = rad(62);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-22, -8, -4], [104, 112, -4], [104, -8, -4], [-22, 112, -4], [0, 0, TH + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const pts = (a) => a.map((p) => P(...p)), path = (cls, d) => mk("path", { class: cls, d }, g);
  const box = (x0, y0, x1, y1, z0, z1, r, b, par = g) => { const [a, i] = rings(x0, y0, x1, y1, r, b), s = solid(par); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const tube = (a, b, r) => poly(hull([a, b].flatMap((q) => circ(r * 1.7, 10).map((s) => [P(...q)[0] + s.u, P(...q)[1] + s.v]))));
  const rod = (a, b, r = 1.1) => path("sil", tube(a, b, r));
  box(-22, -8, 104, 112, -4, 0, 9, 1.6);

  // the tent: two back walls, a floor, and a backdrop sweeping down from the far wall
  box(0, 0, T, 2.5, 0, TH, 1, 0.8);
  box(0, 0, 2.5, T, 0, TH, 1, 0.8);
  const sweep = [[4, 68], [4, 22], [5, 14], [8, 8], [13, 4], [20, 2.5], [T + 2, 2.5]];
  path("", poly(sweep.map(([y, z]) => P(8, y, z)).concat(sweep.slice().reverse().map(([y, z]) => P(62, y, z)))));
  box(0, T - 1, T, T + 1.5, 0, 2.5, 1, 0.6);

  // the turntable, its rim marks and the bottle turn together
  put(solid(g), prism(P, front, circ(RT, 56).map((q) => ({ ...q, u: q.u + TX, v: q.v + TY })), circ(RT - 1.8, 56).map((q) => ({ ...q, u: q.u + TX, v: q.v + TY })), 2.5, ZT));
  const marks = mk("path", { class: "nf lo" }, g);
  const bottle = solid(g), label = mk("path", { class: "nf" }, g), neck = solid(g), noz = mk("path", { class: "sil" }, g), cap = solid(g);
  bottle.sil.classList.add("hi");

  // the tent's open frame, in front of the bottle
  rod([T, 1, TH], [T, T, TH]); rod([1, T, TH], [T, T, TH]); rod([T, T, 2], [T, T, TH]);

  const lamps = [[-12, 88, 48], [92, 10, 50]].map(([x, y, z]) => {
    for (const a of [0.5, 2.6, 4.7]) path("nf sil", seg(P(x, y, 11), P(x + 9 * Math.cos(a), y + 9 * Math.sin(a), 0)));
    return { x, y, z, pole: mk("path", { class: "sil" }, g), hood: mk("path", { class: "sil" }, g), face: mk("path", { class: "nf lo" }, g) };
  });

  // the camera, side on: body, hump, lens toward the tent, screen at the back
  const kx = 46, ky = 99;
  for (const [dx, dy] of [[-9, -8], [12, -3], [-1, 11]]) rod([kx, ky, 18], [kx + dx, ky + dy, 0], 0.9);
  const lens = (y0, y1, r) => { const c = (y) => circ(r, 28).map((q) => P(kx + q.u, y, 28 + q.v)); path("sil", poly(hull(c(y0).concat(c(y1))))); return c; };
  lens(ky - 19, ky - 14, 6.6); lens(ky - 15, ky - 4, 5.4);
  box(kx - 11, ky - 5, kx + 11, ky + 6, 18, 36, 2.4, 1);
  box(kx - 5, ky - 4, kx + 5, ky + 5, 36, 41, 1.8, 0.8);
  path("nf lo", poly(pts([[kx - 8, ky + 6, 21], [kx + 4, ky + 6, 21], [kx + 4, ky + 6, 32], [kx - 8, ky + 6, 32]])));
  place(mk("circle", { class: "dot m", r: 1.6 }, g), P(kx + 7.5, ky + 6, 30));

  const t = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function turned(x0, y0, x1, y1, r, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return rrect(x0, y0, x1, y1, r, 5).map((q) => ({ u: TX + q.u * c - q.v * s, v: TY + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
  }
  function stand(el, x0, y0, x1, y1, r, a, z0, z1) { put(el, prism(P, front, turned(x0, y0, x1, y1, r, a), turned(x0 + 1, y0 + 1, x1 - 1, y1 - 1, r - 0.8, a), z0, z1)); }
  function draw(a) {
    if (a === last) return;
    last = a;
    const c = Math.cos(a), s = Math.sin(a), q = (u, v, z) => P(TX + u * c - v * s, TY + u * s + v * c, z);
    let d = "";
    for (let i = 0; i < 16; i++) { const b = (i / 16) * Math.PI * 2, r0 = i ? RT - 5 : RT - 9; d += seg(q(r0 * Math.cos(b), r0 * Math.sin(b), ZT), q((RT - 2.6) * Math.cos(b), (RT - 2.6) * Math.sin(b), ZT)); }
    marks.setAttribute("d", d);
    // the bottle's broad face looks along +u: a label on it, the pump's spout over it
    stand(bottle, -6, -13, 6, 13, 4, a, ZT, ZT + 33);
    const side = c + s > 0 ? 1 : -1;
    label.setAttribute("d", Math.abs(c + s) < 0.25 ? "" : poly([q(6 * side, -7, ZT + 7), q(6 * side, 7, ZT + 7), q(6 * side, 7, ZT + 24), q(6 * side, -7, ZT + 24)]) + (side > 0 ? seg(q(6, -4, ZT + 15.5), q(6, 4, ZT + 15.5)) : ""));
    stand(neck, -2.6, -2.6, 2.6, 2.6, 2.5, a, ZT + 33, ZT + 39);
    const bar = [[0, -1.6], [0, 1.6], [13, 1.2], [13, -1.2]];
    noz.setAttribute("d", poly(hull(bar.map(([u, v]) => q(u, v, ZT + 39)).concat(bar.map(([u, v]) => q(u, v, ZT + 42)), [q(13, 0, ZT + 37)]))));
    stand(cap, -3.6, -3.6, 3.6, 3.6, 3.4, a, ZT + 39, ZT + 43);
    // the softboxes look at the table and rise or sink as it turns
    lamps.forEach((l, k) => {
      const b = Math.atan2(TY + 30 * s - l.y, TX + 30 * c - l.x), bc = Math.cos(b), bs = Math.sin(b), z = l.z + 12 * (k ? -1 : 1) * Math.cos(a - REST);
      l.pole.setAttribute("d", tube([l.x, l.y, 10], [l.x, l.y, z - 4], 1.1));
      const sq = (off, h, drop) => [[-h, -h], [h, -h], [h, h], [-h, h]].map(([v, w]) => P(l.x + off * bc - v * bs, l.y + off * bs + v * bc, z + w - drop));
      const back = sq(-6, 4, 0), open4 = sq(9, 13, 2);
      l.hood.setAttribute("d", poly(hull(back.concat(open4))));
      l.face.setAttribute("d", bc + bs > 0 ? poly(sq(9, 11.4, 2)) : poly(back) + back.map((p, i) => seg(p, open4[i])).slice(1, 3).join(""));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(t.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let to = REST;
    if (p) { const [x, y] = unproj(C, p[0], p[1], ZT); to = Math.hypot(x - TX, y - TY) < 3 ? t.t : Math.atan2(y - TY, x - TX); }
    const two = Math.PI * 2;
    t.t += ((((to - t.t) % two) + two * 1.5) % two) - Math.PI;
    read.textContent = p ? (Math.round((to * 180) / Math.PI) % 360 + 360) % 360 + "°" : "rest";
    B.wake();
  }
  draw(REST); aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { t.k = 100 * v; t.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "productphotoshoot",
  means: "A light tent, two softboxes and a camera: the turntable turns the bottle to face the pointer and the lights swing and rise.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[270, 100], [311, 198], [128, 192], null],
  mount,
});
