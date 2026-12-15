/**
 * Pharmacy shop: a two-wall room on one slab. A dispensary cabinet of small
 * drawers fills one wall, with jars standing along its top; the other wall
 * has shelves of bottles and the green-cross sign, built as a solid. The
 * counter in front carries a till screen and a mortar with its pestle. The
 * pointer picks a drawer: it slides out, its neighbours a little, staggered
 * from it. At rest one drawer stands half open, bright. The slider is the
 * stagger.
 *
 * The pattern: one of many on a face; the hit is read on the cabinet's face.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 100, D = 84, H = 70, T = 4, NC = 5, NR = 4, X0 = 10, CW = 17, Z0 = 4, CH = 11, F = 14, OUT = 30, FAV = 5;
const REST = [1, 1, 1, 1, 1, 15, 1, 1, 1, 1, 1, 1, 1, 1, 6, 1, 1, 1, 1, 1];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-T - 2, -T - 2, H], [W + 2, -T, 0], [-T, D + 2, 0], [W + 2, D + 2, -4]], 200, 164);
  const P = proj(C), front = facing(C);
  // a rounded box, a line on it, and panels on the two kinds of upright face
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ln = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const qy = (x0, z0, x1, z1, y, r = 1) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const qx = (y0, z0, y1, z1, x, r = 1) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  // a turned thing (jar, flask, pot, stool): its outline from a profile of [radius, height]
  const turnedD = (x, y, prof) => {
    const arc = ([r, z], a0, a1) => Array.from({ length: 13 }, (_, k) => { const a = rad(a0 + (a1 - a0) * k / 12), q = P(x, y, z); return [q[0] + r * C.S * Math.cos(a), q[1] + r * C.S * C.k * Math.sin(a)]; });
    const e = prof[prof.length - 1], mid = prof.slice(1, -1), side = (s) => ([r, z]) => { const q = P(x, y, z); return [q[0] + s * r * C.S, q[1]]; };
    return [poly([...arc(prof[0], 180, 0), ...mid.map(side(1)), ...arc(e, 0, -180), ...mid.slice().reverse().map(side(-1))]), open(arc(e, 0, 180))];
  };
  const turned = (p, x, y, prof) => { const s = solid(p), [sil, crease] = turnedD(x, y, prof); put(s, { sil, crease }); return s; };
  // the room: a floor slab and two back walls with real thickness
  const g = mk("g", {}, svg);
  box(g, -T - 2, -T - 2, W + 2, D + 2, -4, 0, 3, 1.4);
  ln(g, poly(fillet([P(-T, D, 0), P(-T, D, H), P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0)], [1, 3, 3, 3, 1, 1, 1, 1], 4)), "sil");
  ln(g, open([P(W, 0, H), P(0, 0, H), P(0, D, H)]) + seg(P(0, 0, 0), P(0, 0, H)) + open([P(W, 0, 3), P(0, 0, 3), P(0, D, 3)]));
  // shelves of bottles on the left wall, under the cross
  const plus = (a, c, r, w) => [[a - w, c - r], [a + w, c - r], [a + w, c - w], [a + r, c - w], [a + r, c + w], [a + w, c + w], [a + w, c + r], [a - w, c + r], [a - w, c + w], [a - r, c + w], [a - r, c - w], [a - w, c - w]];
  for (const z of [14, 30]) {
    box(g, 0, 26, 9, 80, z - 2, z, 1, 0.7);
    for (let k = 0; k < 5; k++) {
      const h = [9, 7, 10, 8, 9][(k + (z > 20 ? 2 : 0)) % 5], y = 32 + k * 10.5;
      turned(g, 4.5, y, k % 2 ? [[3, z], [3, z + h - 2], [3.4, z + h - 2], [3.4, z + h]] : [[3.2, z], [3.2, z + h - 3], [1.6, z + h - 1.5], [1.6, z + h + 1]]);
    }
  }
  const pa = plus(53, 55, 9, 3.2), pn = pa.map(([y, z]) => P(3, y, z)), pf = pa.map(([y, z]) => P(0, y, z));
  ln(g, poly(pf), "sil");
  pa.forEach((_, i) => { const j = (i + 1) % 12; ln(g, poly([pf[i], pf[j], pn[j], pn[i]]), "fo"); });
  ln(g, pa.map((_, i) => seg(pf[i], pn[i])).join("") , "nf");
  ln(g, poly(pn), "sil");

  // the dispensary cabinet and the jars on its top
  const ZT = Z0 + NR * CH + 3;
  box(g, X0 - 3, 0, X0 + NC * CW + 3, F, 0, ZT, 1.5, 1);
  for (let k = 0; k < 6; k++) turned(g, X0 + 6 + k * 14.5, 7, k % 3 === 1 ? [[4.6, ZT], [4.6, ZT + 6], [2.4, ZT + 8.5], [2.4, ZT + 12]] : [[4, ZT], [4, ZT + 8], [4.5, ZT + 8], [4.5, ZT + 10]]);
  const boxes = [];
  for (let c = 0; c < NC; c++) for (let r = 0; r < NR; r++) {
    const x0 = X0 + c * CW + 0.9, x1 = X0 + (c + 1) * CW - 0.9, z0 = Z0 + r * CH + 0.9, z1 = Z0 + (r + 1) * CH - 0.9;
    ln(g, qy(x0 - 0.4, z0 - 0.4, x1 + 0.4, z1 + 0.4, F));
    boxes.push({ c, r, x0, x1, z0, z1, s: tween(REST[c * NR + r]), last: NaN });
  }
  for (const b of boxes) { b.el = solid(g); b.det = ln(b.el.g, ""); b.knob = ln(b.el.g, "", "nf"); }
  function draw(b, s) {
    const y = F + s, xm = (b.x0 + b.x1) / 2, [r, i] = rings(b.x0, F, b.x1, y, 0.8, Math.min(0.9, s * 0.4));
    put(b.el, prism(P, front, r, i, b.z0, b.z1));
    b.det.setAttribute("d", qy(xm - 4, b.z0 + 4.9, xm + 4, b.z1 - 1.3, y, 0.6));
    b.knob.setAttribute("d", seg(P(xm - 2, y, b.z0 + 2.6), P(xm + 2, y, b.z0 + 2.6)));
  }

  // the counter: a panelled front, a worktop, a till screen, a mortar and pestle
  box(g, 38, 56, 94, 72, 0, 20, 2, 1);
  ln(g, qy(42, 4, 58, 17, 72) + qy(60, 4, 76, 17, 72) + qy(78, 4, 90, 17, 72) + qx(59, 4, 69, 17, 94));
  box(g, 36, 54, 96, 74, 20, 23, 2.5, 1.2);
  box(g, 78, 60, 90, 68, 23, 24.4, 1.5, 0.6);
  box(g, 82.5, 63, 85.5, 65, 24.4, 28, 0.6, 0.4);
  box(g, 74, 64, 94, 66.4, 28, 40, 1, 0.5);
  ln(g, qy(76, 30, 92, 38.4, 66.4));
  ln(g, poly(hull([P(50, 64, 27), P(51.6, 64, 27), P(44, 62, 40), P(46.6, 62, 41)])), "sil");
  turned(g, 50, 64, [[3.6, 23], [2.6, 25], [5, 28], [5.8, 33]]);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of boxes) {
      const s = tval(b.s, now);
      if (s !== b.last) { draw(b, s); b.last = s; }
      if (!tdone(b.s, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the cabinet's face plane, y = F, which never moves
  function hit([sx, sy]) {
    const c = Math.SQRT1_2, x = (sx - C.ox) / C.S / c + F, z = ((x + F) * c * C.k - (sy - C.oy) / C.S) / Math.sqrt(1 - C.k * C.k);
    if (x < X0 || x > X0 + NC * CW || z < Z0 || z > Z0 + NR * CH) return -1;
    return clamp(Math.floor((x - X0) / CW), 0, NC - 1) * NR + clamp(Math.floor((z - Z0) / CH), 0, NR - 1);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = boxes[a >= 0 ? a : act], ac = boxes[a];
    act = a;
    const far = (b, o) => Math.abs(b.c - o.c) + Math.abs(b.r - o.r);
    boxes.forEach((b, i) => {
      tset(b.s, ac ? [OUT, 17, 8, 2.5][Math.min(3, far(b, ac))] : REST[i], now, from ? far(b, from) * stag : 0);
      b.el.sil.classList.toggle("hi", i === (ac ? a : FAV));
    });
    read.textContent = ac ? `drawer ${ac.c + 1}·${NR - ac.r}` : "rest";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "pharmacyshop",
  means: "A pharmacy with a wall of drawers: the drawer under the pointer slides out, and the ones around it follow a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[195, 128], [245, 153], [296, 216], null],
  mount,
});
