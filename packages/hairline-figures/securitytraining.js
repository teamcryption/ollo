/**
 * Security drill: a round paved pad with an assembly-point sign on a post,
 * a marked gathering ring round it, and seven people scattered on the pad,
 * each a body and a head. The pointer picks a person: they walk in to the
 * sign, the people beside them follow after, less far. At rest one warden
 * already stands at the sign, bright. The slider is the stagger.
 */
const { Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid } = HL;

const PX = -10, PY = -10, N = 7, FAV = 3, S = 3.0;
const TH = [-18, 4, 24, 44, 64, 86, 106], RR = [30, 25, 33, 12, 31, 26, 29], HT = [13, 12, 14, 13.5, 12.5, 14, 12];
const IN = 13, REST = [0, 0, 0, 1, 0, 0, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[2 - 38, 2, -3], [2 + 38, 2, -3], [2, 2 - 38, -3], [2, 2 + 38, -3], [PX, PY, 54]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the pad and its gathering ring
  const pad = solid(g);
  put(pad, prism(P, front, rrect(-36, -36, 40, 40, 38, 14), rrect(-34.6, -34.6, 38.6, 38.6, 36.6, 14), -3, 0));
  mk("path", { class: "nf lo", d: poly(Array.from({ length: 32 }, (_, i) => P(PX + 18 * Math.cos(i * Math.PI / 16), PY + 18 * Math.sin(i * Math.PI / 16), 0))) }, pad.g);

  const items = [];
  // the sign: a post and a board facing the viewer, a gathering mark on it
  const sg = mk("g", {}, g);
  { const s = solid(sg), [r, i] = rings(PX - 1.6, PY - 1.6, PX + 1.6, PY + 1.6, 1.6, 0.6); put(s, prism(P, front, r, i, 0, 40)); }
  const B2 = (u, z, t) => P(PX + u * 0.707 + t * 0.707, PY - u * 0.707 + t * 0.707, z);
  const outline = fillet([[-11, 36], [11, 36], [11, 54], [-11, 54]], [2, 2, 2, 2], 3);
  const board = solid(sg);
  board.sil.setAttribute("d", poly(hull(outline.map(([u, z]) => B2(u, z, 0.6)).concat(outline.map(([u, z]) => B2(u, z, 2))))));
  let md = poly(outline.map(([u, z]) => B2(u, z, 2)));
  const circle = (cu, cz, r) => poly(Array.from({ length: 12 }, (_, i) => B2(cu + r * Math.cos(i * Math.PI / 6), cz + r * Math.sin(i * Math.PI / 6), 2)));
  md += circle(0, 45, 5.5);
  [[-6.5, 49.5], [6.5, 49.5], [-6.5, 40.5], [6.5, 40.5]].forEach(([u, z]) => { md += circle(u, z, 1.4); });
  board.cr.setAttribute("d", md);
  items.push({ g: sg, key: () => PX + PY + 1 });

  const people = TH.map((th, k) => {
    const grp = mk("g", {}, g), s = solid(grp), head = mk("path", { class: "sil" }, grp);
    const a = th * Math.PI / 180, p = { k, grp, s, head, h: HT[k], a, t: tween(REST[k]), last: NaN };
    p.pos = (t) => { const r = lerp(RR[k], IN, t); return [PX + r * Math.cos(a), PY + r * Math.sin(a)]; };
    items.push({ g: grp, key: () => { const [x, y] = p.pos(p.cur); return x + y; } });
    return p;
  });

  function draw(p, t) {
    p.cur = t;
    if (t === p.last) return;
    p.last = t;
    const [x, y] = p.pos(t), foot = rrect(x - 2.4, y - 2.4, x + 2.4, y + 2.4, 2.4, 4);
    const top = rrect(x - 3.3, y - 3.3, x + 3.3, y + 3.3, 3.3, 4), inner = rrect(x - 2.5, y - 2.5, x + 2.5, y + 2.5, 2.5, 4);
    put(p.s, { sil: poly(hull(ringAt(P, foot, 0).concat(ringAt(P, top, p.h)))), crease: open(ringAt(P, run(inner, front), p.h)) });
    const [hx, hy] = P(x, y, p.h + 4.2);
    p.head.setAttribute("d", poly(Array.from({ length: 16 }, (_, i) => [hx + 2.9 * S * Math.cos(i * Math.PI / 8), hy + 2.9 * S * Math.sin(i * Math.PI / 8)])));
  }

  let order = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of people) { draw(p, tval(p.t, now)); if (!tdone(p.t, now)) moving = true; }
    const sorted = items.slice().sort((u, v) => u.key() - v.key()), o = sorted.map((it) => items.indexOf(it)).join();
    if (o !== order) { order = o; sorted.forEach((it) => g.appendChild(it.g)); }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the person whose resting middle is nearest the pointer
  const mids = people.map((p) => { const [x, y] = p.pos(REST[p.k]); return P(x, y, p.h / 2 + 2); });
  function hit([sx, sy]) {
    let best = -1, bd = 20;
    mids.forEach((m, k) => { const d = Math.hypot(m[0] - sx, m[1] - sy); if (d < bd) { bd = d; best = k; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    people.forEach((p, k) => {
      const d = Math.abs(k - a), t = a < 0 ? REST[k] : d === 0 ? 1 : d === 1 ? 0.55 : d === 2 ? 0.2 : REST[k];
      tset(p.t, t, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      const on = k === (a < 0 ? FAV : a);
      p.s.sil.classList.toggle("hi", on); p.head.classList.toggle("hi", on);
    });
    read.textContent = a < 0 ? "rest" : "person " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = clamp(v, 0, 90); }, destroy: bag.dispose };
}

hairline({
  name: "securitytraining",
  means: "An evacuation drill at an assembly-point sign: the person under the pointer walks in to the sign, their neighbours follow.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[123, 197], [174, 221], [279, 197], null],
  mount,
});
