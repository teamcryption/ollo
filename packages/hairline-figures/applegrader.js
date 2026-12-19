/**
 * Apple grader: two rollers on end frames diverge along their length, four
 * bins stand under them, and apples ride the rollers. The pointer picks a bin
 * by where it is along the grader: the lead apple rolls to the gap over that
 * bin and drops into it, the others roll up after it, staggered. At rest the
 * apples wait on the narrow end, the lead one bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; the hit is on the fixed plane of
 * the bins' rims.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, circ, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XB = [12, 34, 56, 78], SIZE = [62, 68, 74, 80], ZR = 34, RR = 3, X0 = -16, X1 = 92, RA = 7, ZBIN = 16;
const gap = (x) => 4 + (x - X0) * 0.075;
const REST_X = [-9, 5, 20], LEAD = 2;

function ringAround(P, c, d, r, n) {
  const ref = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
    return P(c[0] + r * (cs * u[0] + sn * v[0]), c[1] + r * (cs * u[1] + sn * v[1]), c[2] + r * (cs * u[2] + sn * v[2]));
  });
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[X0, -18, 0], [X1, 18, 0], [X1, -18, 0], [X0, 18, 0], [X0, 0, ZR + 16], [X1, 0, ZR + 8]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  function frame(x) {
    const w = gap(x) + 5, [o, i] = rings(x - 1.5, -w, x + 1.5, w, 1.2, 0.5);
    put(solid(g), prism(P, front, o, i, 0, ZR + 1));
  }
  frame(X0);
  const bins = XB.map((x) => {
    const [o, i] = rings(x - 9, -13, x + 9, 13, 3, 1.8), s = solid(g);
    put(s, prism(P, front, o, i, 0, ZBIN));
    mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(x - 5.5, -9.5, x + 5.5, 9.5, 2, 4), ZBIN - 6)) }, s.g);
    return s;
  });
  function roller(sgn) {
    const a = [X0, sgn * gap(X0), ZR], b = [X1, sgn * gap(X1), ZR], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L, 0], ra = ringAround(P, a, d, RR, 20), rb = ringAround(P, b, d, RR, 20);
    const s = solid(g);
    s.sil.setAttribute("d", poly(hull(ra.concat(rb))));
    s.cr.setAttribute("d", poly(rb) + seg(P(a[0], a[1], ZR + RR * 0.6), P(b[0], b[1], ZR + RR * 0.6)));
  }
  roller(-1);
  const apples = REST_X.map((x, k) => {
    const grp = mk("g", {}, g);
    return { k, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), stem: mk("path", { class: "nf" }, grp), x: tween(x), drop: tween(0), last: "" };
  });
  roller(1);
  frame(X1);

  const sphere = [];
  for (let la = -75; la <= 75; la += 25) circ(RA * Math.cos((la * Math.PI) / 180), 18).forEach((q) => sphere.push([q.u, q.v, RA * Math.sin((la * Math.PI) / 180)]));
  function draw(a, now) {
    const x = tval(a.x, now), dr = tval(a.drop, now);
    const zr = ZR + Math.sqrt(Math.max(0, (RA + RR) ** 2 - gap(x) ** 2)), z = zr + (ZBIN + RA - 1 - zr) * dr;
    const key = x.toFixed(2) + "," + z.toFixed(2);
    if (key === a.last) return;
    a.last = key;
    a.sil.setAttribute("d", poly(hull(sphere.map((p) => P(x + p[0], p[1], z + p[2])))));
    a.cr.setAttribute("d", poly(circ(2.2, 12).map((q) => P(x + q.u, q.v, z + RA * 0.88))));
    a.stem.setAttribute("d", seg(P(x, 0, z + RA * 0.88), P(x + 1, -0.6, z + RA + 3.5)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    apples.forEach((a) => { draw(a, now); if (!tdone(a.x, now) || !tdone(a.drop, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZBIN);
    if (Math.abs(y) > 24 || x < XB[0] - 14 || x > XB[3] + 14) return -1;
    return clamp(Math.round((x - XB[0]) / (XB[1] - XB[0])), 0, 3);
  }

  let act = -2;
  function setActive(b) {
    if (b === act) return;
    const now = performance.now();
    act = b;
    apples.forEach((a, k) => {
      const lead = k === LEAD, d = (LEAD - k) * stag;
      if (b < 0) { tset(a.x, REST_X[k], now, d); tset(a.drop, 0, now, 0); }
      else if (lead) { tset(a.drop, 0, now, 0); tset(a.x, XB[b], now, 0); tset(a.drop, 1, now, 420); }
      else tset(a.x, REST_X[k] + 7, now, d + 60);
      a.sil.classList.toggle("hi", b < 0 && lead);
    });
    bins.forEach((s, k) => s.sil.classList.toggle("hi", k === b));
    read.textContent = b < 0 ? "rest" : SIZE[b] + " mm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "applegrader",
  means: "An apple sizer: apples roll along diverging rollers and drop into the bin under the pointer, the others following.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[177, 180], [232, 196], [258, 206], null],
  mount,
});
