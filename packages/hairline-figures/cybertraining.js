/**
 * Security awareness class: an open-top classroom cutaway, two back walls on
 * one slab, a wall screen showing a padlock, two windows on the side wall,
 * and six desks with swivel chairs facing the screen. The pointer picks a
 * seat: its chair rolls out and the desk lights, and the chairs round it
 * ease out less, staggered by distance. At rest the padlock on the screen is
 * bright and the chairs sit unevenly. The slider is the stagger.
 *
 * The pattern: a small grid of parts; the hit is on a fixed plane at desk
 * height, nearest resting seat.
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XS = [32, 64, 96], YD = [40, 72], WH = 46, REST = [0.2, 0.6, 0.05, 0.4, 0.1, 0.7], OUT = 15;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-4, -4, -4], [124, 108, -4], [124, -4, -4], [-4, 108, -4], [0, 0, WH], [124, 0, WH], [0, 104, WH]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.7, parent = g) => { const s = solid(parent); const [rr, ii] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, rr, ii, z0, z1)); return s; };

  box(-4, -4, 124, 108, -4, 0, 5, 2);
  box(0, 0, 124, 5, 0, WH, 1.2, 0.6);
  const side = box(0, 5, 5, 104, 0, WH, 1.2, 0.6);
  const win = (y0, y1) => poly([P(5, y0, 18), P(5, y1, 18), P(5, y1, 38), P(5, y0, 38)]) + seg(P(5, (y0 + y1) / 2, 18), P(5, (y0 + y1) / 2, 38)) + seg(P(5, y0, 28), P(5, y1, 28));
  mk("path", { class: "nf lo", d: win(30, 52) + win(66, 88) }, side.g);

  // the screen and its padlock: the rest mark
  box(38, 5, 90, 7.5, 16, 42, 1.5, 0.7);
  const sh = [];
  for (let s = 0; s <= 12; s++) { const a = (s / 12) * Math.PI; sh.push(P(64 + 4.5 * Math.cos(a), 7.5, 29 + 5.5 * Math.sin(a))); }
  const lock = mk("path", { class: "nf", d: poly([P(57, 7.5, 20), P(71, 7.5, 20), P(71, 7.5, 30), P(57, 7.5, 30)]) + open(sh) + seg(P(64, 7.5, 23), P(64, 7.5, 26)) }, g);

  // seats, far to near: two desk panels and a top, then a chair (post, seat, back) behind it
  const seats = [];
  YD.forEach((yd, r) => XS.forEach((xc, c) => {
    box(xc - 13, yd, xc - 11, yd + 11, 0, 13, 0.8, 0.4);
    box(xc + 11, yd, xc + 13, yd + 11, 0, 13, 0.8, 0.4);
    const top = box(xc - 14, yd - 1, xc + 14, yd + 12, 13, 15.5, 2, 1);
    box(xc - 7, yd + 1, xc + 7, yd + 10, 15.5, 16.6, 1.2, 0.5);
    const lid = mk("path", { class: "sil" }, g), cg = mk("g", {}, g);
    const k = seats.length;
    seats.push({ k, r, c, xc, yd, top, lid, parts: [solid(cg), solid(cg), solid(cg)], y: tween(REST[k]), last: NaN });
  }));
  function draw(s, t) {
    if (t === s.last) return;
    s.last = t;
    const th = t * 1.85, hy = s.yd + 1.5, ly = hy + 8.5 * Math.cos(th), lz = 16.8 + 8.5 * Math.sin(th);
    s.lid.setAttribute("d", poly([P(s.xc - 6.5, hy, 16.8), P(s.xc + 6.5, hy, 16.8), P(s.xc + 6.5, ly, lz), P(s.xc - 6.5, ly, lz)]));
    const dy = t * OUT, y = s.yd + 13 + dy * 0.45, x = s.xc + dy * 0.6, f = (x0, y0, x1, y1, z0, z1, rr, b, el) => { const [a, i] = rings(x0, y0, x1, y1, rr, b); put(el, prism(P, front, a, i, z0, z1)); };
    f(x - 1.2, y + 3.4, x + 1.2, y + 5.8, 0, 8, 0.8, 0.4, s.parts[0]);
    f(x - 6, y, x + 6, y + 9, 8, 10.5, 2.5, 1, s.parts[1]);
    f(x - 6, y + 8, x + 6, y + 10.5, 10.5, 24, 1.8, 0.7, s.parts[2]);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    seats.forEach((s) => { draw(s, tval(s.y, now)); if (!tdone(s.y, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 12);
    let best = -1, bd = 22;
    seats.forEach((s) => { const d = Math.hypot(x - s.xc, (y - s.yd - 12) * 1.3); if (d < bd) { bd = d; best = s.k; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? seats[a] : act >= 0 ? seats[act] : null;
    act = a;
    seats.forEach((s, k) => {
      const d = a < 0 ? 0 : Math.abs(s.r - seats[a].r) + Math.abs(s.c - seats[a].c);
      const y = a < 0 ? REST[k] : d === 0 ? 1 : clamp(0.7 - 0.25 * d, 0, 1);
      tset(s.y, y, now, from ? (Math.abs(s.r - from.r) + Math.abs(s.c - from.c)) * stag : 0);
      s.top.sil.classList.toggle("hi", k === a);
    });
    lock.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : "seat " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "cybertraining",
  means: "A classroom with a padlock on the wall screen and six desks: the chair at the seat under the pointer rolls out, the others ease after.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[168, 158], [242, 194], [205, 213], null],
  mount,
});
