/**
 * User research: a two-walled interview lab. Two chairs face each other over
 * a table with a recorder on it; on one wall is the one-way window with two
 * observers dim behind the glass, on the other a wall of notes. The pointer
 * picks a note: it comes off the wall, and the notes round it follow, less
 * with distance, staggered from it. At rest the notes sit unevenly, one out
 * and bright. The slider is the stagger.
 *
 * The pattern: a grid on a face (deposit boxes). The hit is read on the notes
 * wall, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 106, D = 84, T = 3, H = 70, WT = 4, NC = 6, NR = 3, OUT = 26, FAV = 7;
const LIFT = [1, 0.62, 0.34, 0.16];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[0, 0, H], [W, 0, 0], [0, D, 0], [W, D, 0], [W, 0, H], [0, D, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const line = (d, cls = "nf lo") => mk("path", { class: cls, d }, g);

  box(0, 0, W, D, 3, 1.4, 0, T);
  box(0, 0, W, WT, 1.2, 0.8, T, H);
  box(0, WT, WT, D, 1.2, 0.8, T, H);
  // the one-way window: frame, glass, two observers behind it, the glare
  const onX = (y, z) => P(WT, y, z);
  line(poly(rrect(15, 25, 77, 60, 1.6, 4).map((q) => onX(q.u, q.v))), "nf");
  line(poly(rrect(17.5, 27.5, 74.5, 57.5, 1, 4).map((q) => onX(q.u, q.v))));
  const who = (y, z) => {
    const s = [];
    for (let i = 0; i <= 16; i++) { const a = Math.PI * (i / 16); s.push(onX(y - 9 * Math.cos(a), 27.5 + (z - 34.5) * Math.pow(Math.sin(a), 0.6))); }
    return open(s) + poly(circ(4.4, 24).map((q) => onX(y + q.u, z + q.v)));
  };
  line(who(33, 47) + who(54, 45) + seg(onX(65, 30), onX(72, 41)) + seg(onX(66, 38), onX(72, 47.5)));

  // the notes, left to right, bottom to top
  const notes = [];
  for (let c = 0; c < NC; c++) for (let r = 0; r < NR; r++) {
    const i = notes.length, x = 18 + c * 15.4 + ((r * 5 + c * 3) % 4) * 0.5, z = 26.5 + r * 14.6 + ((c * 7 + r * 2) % 5) * 0.5;
    const grp = mk("g", {}, g);
    notes.push({ i, c, r, x, z, rest: i === FAV ? 13 : [0.8, 2.6, 1, 4.5, 0.8][(i * 3) % 5], sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), last: NaN });
  }
  for (const n of notes) n.tw = tween(n.rest);
  function draw(n, s) {
    const y = WT + s, sag = Math.min(3.4, s * 0.16), f = (u, v) => P(n.x + u, y + (v < 0 ? sag * (-v / 5.6) : 0), n.z + v);
    const o = rrect(-6.4, -5.8, 6.4, 5.8, 0.8, 3);
    n.sil.setAttribute("d", poly(hull(o.map((q) => f(q.u, q.v)).concat(o.map((q) => P(n.x + q.u, y - 0.8, n.z + q.v))))));
    const w = [3.6, 1, 2.4][(n.i * 2) % 3];
    n.cr.setAttribute("d", seg(f(-3.8, 2), f(3.8, 2)) + seg(f(-3.8, -1.4), f(w, -1.4)));
  }

  // a chair: four legs, a seat, a backrest on the side away from the table
  const chair = (x, y, s) => {
    let d = "";
    for (const [a, b] of [[-7, -7], [-7, 7], [7, -7], [7, 7]]) d += seg(P(x + a * 1.15, y + b * 1.15, T), P(x + a, y + b, 16));
    line(d, "nf sil");
    const back = () => box(x - s * 9 - 1.6, y - 8.5, x - s * 9 + 1.6, y + 8.5, 1.5, 0.6, 20, 37), seat = () => box(x - 9, y - 9, x + 9, y + 9, 4, 1.2, 15, 19);
    if (s > 0) { back(); seat(); } else { seat(); back(); }
  };
  chair(25, 54, 1);
  // the table, and on it a recorder with two reels and a little microphone, and a pad
  box(50, 49, 60, 59, 3, 1, T, 5);
  box(53.4, 52.4, 56.6, 55.6, 1.6, 0.6, 5, 20);
  box(39, 40, 71, 68, 5, 1.4, 20, 23);
  box(58, 43, 67, 50, 0.8, 0.6, 23, 24);
  box(43, 52, 60, 62, 1.6, 0.9, 23, 27.5);
  const disc = (x, y, z, r) => poly(circ(r, 20).map((q) => P(x + q.u, y + q.v, z)));
  line(disc(47.6, 57, 27.5, 2.9) + disc(55.4, 57, 27.5, 2.9) + disc(47.6, 57, 27.5, 0.9) + disc(55.4, 57, 27.5, 0.9));
  chair(88, 54, -1);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const n of notes) {
      const s = tval(n.tw, now);
      if (s !== n.last) { draw(n, s); n.last = s; }
      if (!tdone(n.tw, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  /** The note nearest the pointer, read on the wall's own plane, which never moves. */
  function hit([sx, sy]) {
    const c = Math.SQRT1_2, zf = Math.sqrt(1 - C.k * C.k), x = ((sx - C.ox) / C.S + WT * c) / c, z = ((x + WT) * c * C.k - (sy - C.oy) / C.S) / zf;
    if (x < 4 || x > W + 6 || z < 8 || z > H + 8) return -1;
    let b = -1, bd = Infinity;
    for (const n of notes) { const d = Math.hypot(x - n.x, z - n.z); if (d < bd) { bd = d; b = n.i; } }
    return b;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = notes[a >= 0 ? a : act >= 0 ? act : FAV];
    act = a;
    let k = 0;
    for (const n of notes) {
      const d = Math.max(Math.abs(n.c - from.c), Math.abs(n.r - from.r)), s = a < 0 ? n.rest : OUT * (LIFT[d] ?? 0.04);
      if (a >= 0 && d < 3) k++;
      tset(n.tw, s, now, d * stag);
      n.sil.classList.toggle("hi", n.i === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : k + " notes";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "userresearch",
  means: "An interview lab with a one-way window and a wall of notes: the note under the pointer comes off the wall and its neighbours follow.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[202, 58], [281, 132], [332, 181], null],
  mount,
});
