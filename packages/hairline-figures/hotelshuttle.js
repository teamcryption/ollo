/**
 * Hotel shuttle: an airport minibus at the kerb, a sloped windscreen, a row
 * of side windows over a belt line, a passenger door and two wheels, its
 * two rear doors swung wide over a step, and a flat luggage trolley behind
 * it with three suitcases of different heights. The pointer picks a case by
 * its lane on the trolley: that case slides in onto the step and the one
 * loaded before slides back out, staggered from it. At rest one case is loaded, bright. The
 * slider is the stagger.
 *
 * The pattern: lanes on a fixed plane through the cases' rest pose; one
 * tween per case.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 64, BW = 28, LANE = [4, 11, 18], BH = [12, 9, 14], OUT = 80, IN = 64.6, FAV = 0;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-6, -6, -3], [100, 40, -3], [100, -6, -3], [-6, 40, -3], [L, 0, 33], [OUT + 6, LANE[2], 24]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const fy = (y, x0, z0, x1, z1, r = 1) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 1) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const discY = (x, z, r, y) => poly(Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; return P(x + r * Math.cos(a), y, z + r * Math.sin(a)); }));

  // the kerb, then the bus: a side profile with a sloped screen, given its width
  box(g, -6, -6, 100, 40, -3, 0, 3, 1.4);
  const prof = fillet([[0, 4], [L, 4], [L, 32], [15, 32], [4, 20], [0, 18]], [2, 2, 3, 3, 3, 2], 4);
  const body = solid(g), inset = fillet([[L - 1, 31], [15.4, 31], [4.8, 19.6], [1, 17.8]], [0, 2.5, 2.5, 0], 4);
  put(body, { sil: poly(hull(prof.map(([x, z]) => P(x, BW, z)).concat(prof.map(([x, z]) => P(x, 0, z))))), crease: open(inset.map(([x, z]) => P(x, BW - 1, z))) });
  line(g, [18, 30, 42, 53].map((x, k) => fy(BW, x, 20, x + (k === 3 ? 9 : 10), 29.5)).join("") + fy(BW, 6.5, 6, 14.5, 26, 1.2) + seg(P(16, BW, 18.5), P(L - 1, BW, 18.5)) + fx(L, 4, 20, 24, 29.5));
  [14, 51].forEach((x) => { mk("path", { d: discY(x, 5, 5.2, BW + 0.3) }, g); line(g, discY(x, 5, 2, BW + 0.5)); });
  box(g, L, 1, L + 3, 27, 3.5, 5.5, 0.8, 0.4);

  // a rear door leaf, hinged at hy, swung open by t degrees
  const leaf = (hy, dir) => {
    const t = rad(100), pt = (u, z) => P(L + u * Math.sin(t), hy + dir * u * Math.cos(t), z), s = mk("g", {}, g);
    mk("path", { class: "sil", d: poly(fillet([pt(0, 6), pt(12, 6), pt(12, 30), pt(0, 30)], [1.2, 1.2, 1.2, 1.2], 3)) }, s);
    line(s, poly([pt(2, 20), pt(10, 20), pt(10, 28), pt(2, 28)]));
  };
  leaf(2, 1);

  // the trolley and the cases on it
  [[72, 4], [95, 4], [72, 24], [95, 24]].forEach(([x, y]) => box(g, x - 1, y - 1, x + 1, y + 1, 0, 3, 0.9, 0.3));
  box(g, 70, 2, 97, 26, 3, 5, 1.6, 0.8);
  const cases = LANE.map((y, k) => {
    const grp = mk("g", {}, g);
    return { k, y, s: solid(grp), handle: line(grp, "", "nf"), x: tween(k === FAV ? IN : OUT + k * 2), last: NaN };
  });
  leaf(26, -1);

  function draw(c, x) {
    if (x === c.last) return;
    c.last = x;
    const [r, i] = rings(x, c.y + 0.4, x + 6, c.y + 6.4, 1.6, 0.7), h = 5.5 + BH[c.k];
    put(c.s, prism(P, front, r, i, 5.5, h));
    c.handle.setAttribute("d", open([P(x + 3, c.y + 2, h), P(x + 3, c.y + 2, h + 2.4), P(x + 3, c.y + 4.8, h + 2.4), P(x + 3, c.y + 4.8, h)]));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    cases.forEach((c) => { draw(c, tval(c.x, now)); if (!tdone(c.x, now)) m = true; });
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 14);
    if (x < 56 || x > 102 || y < -2 || y > 30) return -1;
    return clamp(Math.floor((y - 1) / 7), 0, 2);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    cases.forEach((c) => {
      const inn = c.k === (a < 0 ? FAV : a);
      tset(c.x, inn ? IN : OUT + c.k * 2, now, from < 0 ? 0 : Math.abs(c.k - from) * stag);
      c.s.sil.classList.toggle("hi", c.k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "bag " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "hotelshuttle",
  means: "An airport shuttle minibus with its rear doors open: the suitcase under the pointer slides in off the trolley.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[283, 161], [272, 167], [260, 173], null],
  mount,
});
