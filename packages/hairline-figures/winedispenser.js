/**
 * Wine dispenser: a cabinet of three bottles standing under one dispensing
 * head, a spout per bottle out front and a glass on the drip tray under each.
 * The pointer picks a bottle by where it is along the row: its spout pours
 * and its glass fills to that bottle's measure, the others drain back,
 * staggered from it. At rest the middle glass holds a little, bright.
 * The slider is the stagger.
 *
 * The pattern: one of many in a single row; pick by the rest centre's screen x.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XS = [-24, 0, 24], ML = [25, 75, 125], BY = -6, GY = 13, TRAY = 8, HEAD = 64, REST = [0, 0.35, 0], FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-40, -18, 0], [40, 22, 0], [40, -18, 0], [-40, 22, 0], [-40, -18, HEAD + 10], [40, -18, HEAD + 10]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, cls) => { const s = solid(g); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); if (cls) s.sil.classList.add(cls); return s; };

  // the tray, the back posts, the bottles, then the head over their necks
  box(-40, -18, 40, 22, 5, 1.6, 0, TRAY);
  mk("path", { class: "nf lo", d: poly(ringAt(P, rings(-35, 5, 35, 19, 3, 1)[0], TRAY)) }, g);
  box(-40, -18, -33, -11, 2.5, 0.8, TRAY, HEAD);
  box(33, -18, 40, -11, 2.5, 0.8, TRAY, HEAD);
  XS.forEach((x) => {
    const at = (r, z) => ringAt(P, circ(r, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + BY })), z);
    mk("path", { class: "sil", d: poly(hull(at(7.5, TRAY).concat(at(7.5, 44), at(3, 52), at(2.6, HEAD)))) }, g);
    mk("path", { class: "nf lo", d: poly(at(7.5, 44).filter((_, i) => i < 15)) }, g);
  });
  box(-40, -16, 40, 3, 4, 1.2, HEAD, HEAD + 10);
  XS.forEach((x) => { box(x - 2.6, 2, x + 2.6, 14, 2, 0.7, HEAD + 2, HEAD + 6); box(x - 1.3, 11, x + 1.3, 13.6, 1.2, 0.4, HEAD - 3, HEAD + 2); });

  // the glasses, each with its stream and its wine level
  const glasses = XS.map((x, k) => {
    const at = (r, z) => ringAt(P, circ(r, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + GY })), z);
    const stream = mk("path", { class: "nf hi" }, g), sd = seg(P(x, 12.3, HEAD - 3), P(x, GY, 32));
    const gg = mk("g", {}, g);
    mk("path", { class: "sil", d: poly(hull(at(4.5, TRAY).concat(at(4.5, TRAY + 0.8)))) }, gg);
    mk("path", { class: "nf lo", d: seg(P(x, GY, TRAY + 0.8), P(x, GY, 19)) }, gg);
    const bowl = mk("path", { class: "sil", d: poly(hull(at(1.5, 19).concat(at(5.6, 25), at(5.2, 32)))) }, gg);
    mk("path", { class: "nf lo", d: poly(at(5.2, 32)) }, gg);
    const wine = mk("path", { class: "nf lo" }, gg);
    return { k, x, at, sd, stream, bowl, wine, f: tween(REST[k]), last: NaN };
  });

  function draw(gl, f) {
    if (f === gl.last) return;
    gl.last = f;
    const z = 21 + f * 10, r = 1.5 + (5.6 - 1.5) * clamp((z - 19) / 6, 0, 1) - (z > 25 ? (z - 25) * 0.06 : 0);
    gl.wine.setAttribute("d", f > 0.02 ? poly(gl.at(r, z)) : "");
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    glasses.forEach((gl) => { draw(gl, Math.round(tval(gl.f, now) * 200) / 200); if (!tdone(gl.f, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  const cx = XS.map((x) => P(x, BY, 30)[0]);
  function hit([sx, sy]) {
    if (sx < cx[0] - 45 || sx > cx[2] + 45 || sy < 30 || sy > 300) return -1;
    let best = 0;
    cx.forEach((c, k) => { if (Math.abs(sx - c) < Math.abs(sx - cx[best])) best = k; });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    glasses.forEach((gl, k) => {
      tset(gl.f, a < 0 ? REST[k] : k === a ? ML[k] / 125 : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      gl.bowl.classList.toggle("hi", k === (a < 0 ? FAV : a));
      gl.stream.setAttribute("d", k === a ? gl.sd : "");
    });
    read.textContent = a < 0 ? "rest" : ML[a] + " ml";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "winedispenser",
  means: "A wine dispenser cabinet: the bottle under the pointer pours from its spout and the glass below fills to its measure.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[177, 130], [212, 148], [246, 165], null],
  mount,
});
