/**
 * Parcel sorting line: a looping belt on legs with a scanner arch over its far
 * lane and four chutes off its near side. The pointer picks a chute: the belt
 * runs on, carrying its parcels round the loop, and every chute up to that one
 * drops its parcel to the landing, staggered from the pointer. At rest one
 * parcel is halfway down, bright. The slider is the stagger.
 *
 * The pattern: one of many in a row; the hit is the chute whose fixed bed
 * lies under the pointer.
 */
const {
  Cam, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 140, D = 56, R = 20, ZB = 17, ZT = 22, STR = L - D, PER = 2 * STR + 2 * Math.PI * R;
const CHX = [25, 55, 85, 115], CW = 9, Y0 = 57, Y1 = 90, Y2 = 106, Z2 = 5, ARCH = 74;
const REST = [1, 0.48, 0, 0.12], FAV = 1, SIZE = [[7, 5, 9], [5, 5, 7], [8, 6, 6], [6, 5, 11], [7, 6, 8], [5, 4, 8], [7, 5, 7]];
const slope = (y) => (y <= Y0 ? ZT : y >= Y1 ? Z2 : ZT + ((Z2 - ZT) * (y - Y0)) / (Y1 - Y0));

/** The belt's middle line at length s: [x, y, heading]. */
function track(s) {
  s = ((s % PER) + PER) % PER;
  const h = D / 2, q = Math.PI * R;
  if (s < STR) return [h + s, h + R, 0];
  if ((s -= STR) < q) { const a = Math.PI / 2 - s / R; return [L - h + R * Math.cos(a), h + R * Math.sin(a), a - Math.PI / 2]; }
  if ((s -= q) < STR) return [L - h - s, h - R, Math.PI];
  s -= STR; const a = -Math.PI / 2 - s / R; return [h + R * Math.cos(a), h + R * Math.sin(a), a - Math.PI / 2];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[-7, -7, -5], [L + 7, Y2 + 6, -5], [L + 7, -7, -5], [-7, Y2 + 6, -5], [ARCH, -4, 46]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, par = g, el = solid(par)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };
  // a box whose underside follows the chute
  const ride = (el, x0, y0, x1, y1, lo, hi, b = 0.9) => {
    const pts = [];
    for (const x of [x0, x1]) for (const y of [y0, y1]) pts.push(P(x, y, slope(y) + lo), P(x, y, slope(y) + hi));
    const h = hull(pts), T = (x, y) => P(x, y, slope(y) + hi);
    put(el, { sil: poly(fillet(h, h.map(() => 1.6))), crease: open([T(x0 + b, y1 - b), T(x1 - b, y1 - b), T(x1 - b, y0 + b)]) });
    return el;
  };

  block(-7, -7, L + 7, Y2 + 6, 8, 2, -5, 0);
  for (const [x, y] of [[26, 4], [112, 4], [4, 26], [26, 47], [L - 8, 26], [112, 47]]) block(x, y, x + 5, y + 5, 1, 0.5, 0, ZB);
  const ringO = rrect(0, 0, L, D, D / 2, 16), ringI = rrect(1.8, 1.8, L - 1.8, D - 1.8, D / 2 - 1.8, 16), hole = rrect(16, 16, L - 16, D - 16, 12, 12);
  put(solid(g), prism(P, front, ringO, ringI, ZB, ZT));
  mk("path", { d: poly(ringAt(P, hole, ZT)) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(hole, (q) => !front(q)), ZT - 3)) }, g);
  const slats = mk("path", { class: "nf lo" }, g);
  block(ARCH - 4, -4, ARCH + 4, 0, 1, 0.6, ZB, 42);
  const far = mk("g", {}, g), arch = mk("g", {}, g), near = mk("g", {}, g);
  block(ARCH - 4, 16, ARCH + 4, 20, 1, 0.6, ZT, 42, arch);
  block(ARCH - 6, -5, ARCH + 6, 21, 2, 1, 38, 46, arch);

  const parcels = SIZE.map((s, k) => ({ s, at: (k + 0.35 + (k % 2) * 0.22) * (PER / 7), el: solid(far), ord: 0 }));
  const chutes = CHX.map((x, k) => {
    const grp = mk("g", {}, g);
    const land = block(x - CW, Y1 - 2, x + CW, Y2, 2, 1, 0, Z2, grp);
    const bed = ride(solid(grp), x - CW, Y0, x + CW, Y1, -3, 0, 1.6);
    ride(solid(grp), x - CW, Y0, x - CW + 1.6, Y1, 0, 4, 0.4);
    const box = solid(grp);
    ride(solid(grp), x + CW - 1.6, Y0, x + CW, Y1, -3, 4, 0.4);
    return { k, x, land, bed, box, t: tween(REST[k]), last: NaN };
  });

  // a small stack waiting beside the last chute
  block(129, 78, 143, 94, 1.4, 1, 0, 10);
  block(131, 81, 141, 91, 1.4, 1, 10, 18);

  const phase = tween(0);
  let drawn = NaN, order = "";
  function belt(ph) {
    let d = "";
    for (let i = 0; i < 24; i++) {
      const [x, y, a] = track(ph + (i * PER) / 24), nx = -Math.sin(a) * 6, ny = Math.cos(a) * 6;
      d += seg(P(x - nx, y - ny, ZT), P(x + nx, y + ny, ZT));
    }
    slats.setAttribute("d", d);
    for (const p of parcels) {
      const [x, y, a] = track(ph + p.at), c = Math.cos(a), s = Math.sin(a), [w, h, z] = p.s;
      const T = (r) => r.map((q) => ({ u: x + q.u * c - q.v * s, v: y + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
      const [o, i] = rings(-w, -h, w, h, 1.2, 0.9);
      put(p.el, prism(P, front, T(o), T(i), ZT, ZT + z));
      p.ord = x + y; p.far = y < 24 && x < ARCH + 12;
    }
    const list = parcels.slice().sort((p, q) => p.ord - q.ord), key = list.map((p) => parcels.indexOf(p) + (p.far ? "f" : "n")).join();
    if (key !== order) { order = key; for (const p of list) (p.far ? far : near).appendChild(p.el.g); }
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(phase, now);
    const ph = tval(phase, now);
    if (ph !== drawn) belt(drawn = ph);
    for (const c of chutes) {
      const t = tval(c.t, now);
      if (t !== c.last) { c.last = t; const y = Y0 + 5 + t * (Y2 - Y0 - 11.5); ride(c.box, c.x - 6, y - 5, c.x + 6, y + 5, 0, 8); }
      if (!tdone(c.t, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  /** The chute under the point, found on the chutes' own sloping beds, which never move. */
  function hit([sx, sy]) {
    let x = 0, y = 0, z = 14;
    for (let i = 0; i < 6; i++) { [x, y] = unproj(C, sx, sy, z); z = slope(y); }
    if (x < -12 || x > L + 12 || y < -14 || y > Y2 + 14) return -1;
    return Math.max(0, Math.min(3, Math.round((x - CHX[0]) / 30)));
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    tset(phase, a < 0 ? 0 : 22 + a * 42, now, 0);
    for (const c of chutes) {
      tset(c.t, a < 0 ? REST[c.k] : c.k <= a ? 1 : 0, now, from < 0 ? 0 : Math.abs(c.k - from) * stag);
      const on = c.k === (a < 0 ? FAV : a);
      for (const e of [c.box, c.bed]) e.sil.classList.toggle("hi", on);
    }
    read.textContent = a < 0 ? "rest" : a + 1 + (a ? " parcels" : " parcel");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "sortingline",
  means: "A looping parcel sorter: the belt runs round, and each chute up to the pointer drops its parcel in turn.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[110, 160], [165, 195], [192, 215], null],
  mount,
});
