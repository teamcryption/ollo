/**
 * Palace: a symmetrical palace on one slab, its domed central pavilion behind
 * a columned portico, two ranges and two roofed end pavilions, and before it a
 * forecourt with a drive, closed by a railing with three pairs of gates. The
 * pair nearest the pointer swings wide open and the others follow a little. At
 * rest the middle gates stand ajar, bright. The slider is how far they open.
 *
 * The pattern: a single row picked by its resting screen x; a tween per pair,
 * staggered by distance.
 */
const {
  Cam, circ, facing, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 152, D = 106, GY = 100;
const GATES = [{ x: 27, w: 14, h: 24, rest: 4 }, { x: 76, w: 19, h: 31, rest: 24 }, { x: 125, w: 14, h: 24, rest: 4 }], FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[0, 0, -4], [W, 0, -4], [0, D, -4], [W, D, -4], [76, 22, 76]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (to, d, cls = "nf lo") => mk("path", { d, class: cls }, to);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 0.8) => {
    const s = solid(to), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, (x1 - x0) * 0.25, (y1 - y0) * 0.25));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const disc = (x, y, r) => circ(r, 36).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (x, y, r, z0, z1) => put(solid(g), prism(P, front, disc(x, y, r), disc(x, y, r * 0.86), z0, z1));
  const roof = (x0, y0, x1, y1, z0, i, j, z1) => {
    const R = (a, b, c, d, z) => ringAt(P, rrect(a, b, c, d, 0.6, 3), z);
    line(g, poly(hull(R(x0, y0, x1, y1, z0).concat(R(x0 + i, y0 + j, x1 - i, y1 - j, z1)))), "sil");
    line(g, seg(P(x1, y1, z0), P(x1 - i, y1 - j, z1)) + open([P(x0 + i, y1 - j, z1), P(x1 - i, y1 - j, z1), P(x1 - i, y0 + j, z1)]));
  };
  const winY = (y, x, z, w, h) => line(g, poly(rrect(x - w / 2, z, x + w / 2, z + h, w * 0.45, 5).map((q) => P(q.u, y, q.v))));
  const winX = (x, y, z, w, h) => line(g, poly(rrect(y - w / 2, z, y + w / 2, z + h, w * 0.45, 5).map((q) => P(x, q.u, q.v))));

  box(g, 0, 0, W, D, -4, 0, 3);
  const range = (x0, x1, xs) => {
    box(g, x0, 8, x1, 30, 0, 29);
    for (const x of xs) { winY(30, x, 4, 4.6, 9); winY(30, x, 17, 4.6, 8); }
    roof(x0 - 0.5, 7, x1 + 0.5, 32, 29, 0.5, 7, 37);
  };
  const pavilion = (x0, x1) => {
    box(g, x0, 6, x1, 46, 0, 33);
    for (const x of [x0 + 7, x1 - 7]) { winY(46, x, 4, 5.4, 10); winY(46, x, 19, 5.4, 9); }
    for (const y of [13, 21.5, 30, 38.5]) { winX(x1, y, 4, 4.8, 10); winX(x1, y, 19, 4.8, 9); }
    roof(x0 - 1.4, 4.6, x1 + 1.4, 47.4, 33, 8, 14, 50);
  };
  // west to east: each block stands nearer than the one before it
  pavilion(6, 32);
  range(32, 56, [38, 46]);
  // the central pavilion: body, dome, steps, columns, pediment
  box(g, 56, 6, 96, 38, 0, 37);
  drum(76, 20, 15, 37, 46);
  for (let i = 0; i < 7; i++) { const a = i * Math.PI / 3.5; if (Math.cos(a) + Math.sin(a) > 0.2) line(g, seg(P(76 + 15 * Math.cos(a), 20 + 15 * Math.sin(a), 38), P(76 + 15 * Math.cos(a), 20 + 15 * Math.sin(a), 44))); }
  const dome = [];
  for (let i = 0; i <= 10; i++) { const a = i * Math.PI / 20.5; dome.push(...ringAt(P, disc(76, 20, 14 * Math.cos(a)), 46 + 17 * Math.sin(a))); }
  line(g, poly(hull(dome)), "sil");
  for (const a of [5, 45, 85]) line(g, open(Array.from({ length: 11 }, (_, i) => { const t = i * Math.PI / 22, r = 14 * Math.cos(t); return P(76 + r * Math.cos(rad(a)), 20 + r * Math.sin(rad(a)), 46 + 17 * Math.sin(t)); })));
  drum(76, 20, 3, 62.5, 69);
  line(g, poly(hull(ringAt(P, disc(76, 20, 3.4), 69).concat([P(76, 20, 76)]))), "sil");
  for (const [k, z] of [[0, 1.6], [1, 3.2]]) box(g, 56 + k, 38, 96 - k, 54 - k * 3.5, z - 1.6, z, 1);
  winY(38, 76, 3.2, 8, 17);
  for (let i = 0; i < 6; i++) box(g, 58 + i * 6.6, 43, 61.2 + i * 6.6, 46.2, 3.2, 31, 1.5);
  box(g, 55, 37, 97, 48, 31, 37);
  const tri = (y) => [P(55, y, 37), P(97, y, 37), P(76, y, 50)];
  line(g, poly(hull(tri(48).concat(tri(30)))), "sil");
  line(g, poly(tri(48)));
  line(g, poly([P(62, 48, 38.6), P(90, 48, 38.6), P(76, 48, 47)]));
  range(96, 120, [106, 114]);
  pavilion(120, 146);
  // the carriage drive, from the middle gates to the steps
  for (const x of [62, 90]) line(g, seg(P(x, 58, 0), P(x, GY, 0)));

  // the gates swing into the court, so they are painted before the piers and the railing
  const gates = GATES.map((q) => ({ ...q, sx: P(q.x, GY, 0)[0], a: tween(q.rest), last: NaN, leaves: [-1, 1].map((s) => { const el = mk("g", {}, g); return { s, sil: line(el, "", "sil"), bars: line(el, "") }; }) }));
  const rail = (x0, x1) => {
    line(g, poly([P(x0, GY, 0), P(x1, GY, 0), P(x1, GY, 13), P(x0, GY, 13)]), "");
    const n = Math.round((x1 - x0) / 4);
    let d = seg(P(x0, GY, 3), P(x1, GY, 3));
    for (let i = 1; i < n; i++) d += seg(P(lerp(x0, x1, i / n), GY, 3), P(lerp(x0, x1, i / n), GY, 13));
    line(g, d);
  };
  let from = 3;
  for (const q of GATES) {
    const a = q.x - q.w - 4, b = q.x + q.w;
    rail(from, a);
    for (const x of [a, b]) { box(g, x, GY - 2, x + 4, GY + 2, 0, q.h - 2, 0.6); box(g, x - 0.8, GY - 2.8, x + 4.8, GY + 2.8, q.h - 2, q.h + 1, 0.8); }
    from = b + 4;
  }
  rail(from, W - 3);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const q of gates) {
      const a = tval(q.a, now);
      if (!tdone(q.a, now)) moving = true;
      if (a === q.last) continue;
      q.last = a;
      for (const l of q.leaves) {
        const at = (u, z) => P(q.x + l.s * q.w - l.s * u * q.w * Math.cos(rad(a)), GY - u * q.w * Math.sin(rad(a)), z), top = (u) => q.h * (0.74 + 0.26 * Math.sin(u * Math.PI / 2));
        l.sil.setAttribute("d", poly([at(0, 1), at(1, 1), ...Array.from({ length: 9 }, (_, i) => at(1 - i / 8, top(1 - i / 8)))]));
        l.bars.setAttribute("d", [0.25, 0.5, 0.75].map((u) => seg(at(u, 1), at(u, top(u)))).join("") + seg(at(0, q.h * 0.36), at(1, q.h * 0.36)));
      }
    }
    return moving;
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), o = a < 0 ? Math.max(act, 0) : a;
    act = a;
    gates.forEach((q, i) => {
      const d = Math.abs(i - o);
      tset(q.a, a < 0 ? q.rest : wide * [1, 0.6, 0.35][d], now, d * 60);
      for (const l of q.leaves) l.sil.classList.toggle("hi", i === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : Math.round(wide) + "°";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, {
    move: (p) => setActive(gates.reduce((m, q, i) => (Math.abs(p[0] - q.sx) < Math.abs(p[0] - gates[m].sx) ? i : m), 0)),
    leave: () => setActive(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wide = v; const a = act; if (a >= 0) { act = -2; setActive(a); } }, destroy: bag.dispose };
}

hairline({
  name: "palacefacade",
  means: "A palace behind its railing: the pair of gates nearest the pointer swings wide into the forecourt, the others follow a little.",
  rules: [1, 2, 3, 5],
  range: [60, 88, 100],
  tour: [[120, 190], [190, 225], [260, 260], null],
  mount,
});
