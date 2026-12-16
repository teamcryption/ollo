/**
 * Mountain tunnel: two peaks behind a stone portal wall with two arches, a
 * railway through one and a road through the other. The train runs out of its
 * arch as far as the pointer along the line, and the lorry on the road drives
 * the other way. At rest the nose of the train is just out, and bright. The slider is
 * how quickly the train follows.
 *
 * The pattern: a continuous position (one spring); the hit is on the ground's
 * plane. Whatever is still inside the hill is cut at the wall's face.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XW = 4, X1 = 112, YT = -17, YR = 18, LEN = 32, REST = 34, LO = XW + 14, HI = X1 - 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-76, -50, -5], [X1, -50, -5], [-76, 48, -5], [X1, 48, -5], [-42, -20, 92]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.2, b = 1) => { const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ln = (cls, d, par = g) => mk("path", { class: cls, d }, par);
  box(g, -76, -50, X1, 48, -5, 0, 5, 1.5);

  // a peak: a blunt cone, and the jagged hem of its snow
  const at = (x, y, r) => circ(r, 56).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cone = (x, y, r, h, tip, snow) => {
    ln("sil", poly(hull(ringAt(P, at(x, y, r), 0).concat(ringAt(P, at(x, y, tip), h)))));
    if (!snow) return;
    const pts = [];
    for (let k = 0; k <= 8; k++) {
      const a = (-38 + (k / 8) * 166) * (Math.PI / 180), z = h * (snow + (k % 2 ? -0.09 : 0.05)), q = r + (tip - r) * (z / h);
      pts.push(P(x + q * Math.cos(a), y + q * Math.sin(a), z));
    }
    ln("nf", open(pts));
  };
  cone(-40, -16, 34, 94, 2.5, 0.68);
  cone(-34, 18, 29, 66, 2.5, 0.7);
  cone(-62, 34, 8, 24, 0.8); cone(-44, 40, 7, 20, 0.8); cone(-10, -44, 5, 18, 0.8);

  // the portal wall, its coping, and the two arches with their linings
  box(g, XW - 10, -38, XW, 38, 0, 34, 1, 0.8);
  box(g, XW - 12, -40, XW + 2, 40, 34, 38, 1.2, 1);
  const arch = (y, w, zs, x) => { const p = [P(x, y - w, 0)]; for (let k = 0; k <= 20; k++) { const a = Math.PI - (k / 20) * Math.PI; p.push(P(x, y + w * Math.cos(a), zs + w * Math.sin(a))); } p.push(P(x, y + w, 0)); return p; };
  for (const y of [YT, YR]) {
    ln("sil", poly(arch(y, 13.5, 14, XW)));
    ln("", poly(arch(y, 11, 14, XW)));
    ln("nf lo", open(arch(y + 1.5, 8, 13, XW)));
  }

  // the railway and the road
  let ties = "";
  for (let x = XW + 4; x < X1 - 2; x += 6) ties += seg(P(x, YT - 6.5, 0), P(x, YT + 6.5, 0));
  ln("nf lo", ties);
  ln("nf", seg(P(XW, YT - 4, 0), P(X1, YT - 4, 0)) + seg(P(XW, YT + 4, 0), P(X1, YT + 4, 0)));
  ln("nf", seg(P(XW, YR - 11, 0), P(X1, YR - 11, 0)) + seg(P(XW, YR + 11, 0), P(X1, YR + 11, 0)));
  ln("nf dash", seg(P(XW + 2, YR, 0), P(X1 - 2, YR, 0)));

  const cars = [2, 1, 0].map((k) => { const s = solid(g); return { k, s, win: mk("path", { class: "nf" }, s.g) }; });
  const head = cars[2], glass = mk("path", { class: "nf" }, head.s.g);
  const autoB = solid(g), cabWin = ln("nf", ""), autoT = solid(g);
  box(g, XW + 4, 40, XW + 10, 46, 0, 3, 1, 0.6); cone(XW + 7, 43, 5.5, 18, 0.8);

  const quad = (pts, r) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));
  function coach(c, h) {
    const x1 = h - c.k * (LEN + 1.6), x0 = Math.max(XW + 0.1, x1 - LEN), hide = x1 - x0 < 1.5;
    const y0 = YT - 7, y1 = YT + 7;
    if (hide) { put(c.s, { sil: "", crease: "" }); c.win.setAttribute("d", ""); return; }
    const nose = c.k ? 0.6 : Math.min(11, (x1 - x0) * 0.6);
    const foot = rrect(x0, y0, x1, y1, Math.min(c.k ? 1 : 3.5, (x1 - x0) / 2), 5), top = rrect(x0, y0 + 1.2, x1 - nose, y1 - 1.2, 1, 5), inn = rrect(x0 + 0.7, y0 + 2.2, x1 - nose - 0.9, y1 - 2.2, 0.5, 5);
    put(c.s, { sil: poly(hull(ringAt(P, foot, 1.5).concat(ringAt(P, foot, 9), ringAt(P, top, 19)))), crease: open(ringAt(P, run(inn, front), 19)) });
    let d = seg(P(x0 + 0.5, y1, 6.5), P(x1 - (c.k ? 0.5 : 4), y1, 6.5));
    for (let q = 0; q < 4; q++) { const a = x1 - LEN + 2.5 + q * 6.4; if (a > x0 + 0.5 && a + 4.4 < x1 - nose) d += quad([[a, y1 - 0.3, 10], [a + 4.4, y1 - 0.3, 10], [a + 4.4, y1 - 0.8, 15.5], [a, y1 - 0.8, 15.5]], 1.4); }
    c.win.setAttribute("d", d);
    if (!c.k) { const u = (z) => x1 - nose * ((z - 9) / 10); glass.setAttribute("d", quad([[u(10.5), y0 + 2, 10.5], [u(10.5), y1 - 2, 10.5], [u(17), y1 - 2.8, 17], [u(17), y0 + 2.8, 17]], 2.4)); }
  }
  const pos = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw(h) {
    if (Math.abs(h - drawn) < 0.02) return;
    drawn = h;
    for (const c of cars) coach(c, h);
    const x = XW + 15 + (1 - (h - LO) / (HI - LO)) * (X1 - XW - 30), y = YR + 5.4;
    const [a, ai] = rings(x - 13, y - 4, x - 5, y + 4, 1.8, 0.8), [b, bi] = rings(x - 4, y - 4.6, x + 13, y + 4.6, 1, 0.8);
    put(autoB, prism(P, front, a, ai, 0.8, 9)); put(autoT, prism(P, front, b, bi, 2, 14));
    cabWin.setAttribute("d", quad([[x - 11.4, y + 4, 4.8], [x - 7, y + 4, 4.8], [x - 7, y + 4, 8], [x - 11.4, y + 4, 8]], 0.8));
  }
  const B = register(stage, (dt) => { const m = stepS(pos, dt); draw(pos.x); return m; });
  bag.add(B.unregister);
  head.s.sil.classList.add("hi");

  function aim(h) { pos.t = h === null ? REST : h; read.textContent = h === null ? "rest" : Math.round(h - XW) + " m"; B.wake(); }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(clamp(unproj(C, p[0], p[1], 0)[0], LO, HI)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { pos.k = 100 * v; pos.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "tunnelroad",
  means: "A mountain tunnel: the train runs out of its arch as far as the pointer, while a lorry on the road heads for the other.",
  rules: [1, 3, 6, 8],
  range: [0.4, 1, 2.5],
  tour: [[230, 215], [319, 251], [190, 195], null],
  mount,
});
