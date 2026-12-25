/**
 * Nursery school plan: a round slab with three round rooms about a garden
 * ring with a tree: a play room with building blocks, a nap room with cots
 * and an art room with a round table and stools. Each curved wall parts on
 * the garden side; the nearer the pointer, the wider it opens, on a spring.
 * At rest the three stand open by different amounts, the play room bright.
 * The slider is the widest opening.
 *
 * The pattern: a falloff on a spring per part (terrain); the hit is the slab.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rad, ringAt, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 69, RR = 25.5, T = 2.6, H = 15, RAD = 39, REST = [62, 34, 46];
const ROOMS = [225, 345, 105].map((a) => ({ a, x: RAD * Math.cos(rad(a)), y: RAD * Math.sin(rad(a)), door: a + 180 }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let full = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-49, 49, -5], [49, -49, -5], [49, 49, -5], [-49, -49, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const at = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (par, x, y, r, z0, z1, b = 0.8) => put(solid(par), prism(P, front, at(x, y, r), at(x, y, r - b), z0, z1));
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.2) => { const [o, i] = rings(x0, y0, x1, y1, r, 0.8); put(solid(par), prism(P, front, o, i, z0, z1)); };
  const loop = (par, x, y, r, z = 0, cls = "nf lo") => mk("path", { class: cls, d: poly(ringAt(P, at(x, y, r, 48), z)) }, par);
  const ball = (par, x, y, z, r) => mk("path", { d: poly(hull(circ(r * C.S, 28).map((q) => { const c = P(x, y, z); return [c[0] + q.u, c[1] + q.v]; }))) }, par);
  put(solid(g), prism(P, front, at(0, 0, R, 72), at(0, 0, R - 2, 72), -5, 0));

  const furnish = [
    (p, x, y) => { loop(p, x, y, 16); box(p, x - 11, y - 9, x - 2, y, 0, 8); box(p, x - 1, y - 9, x + 8, y, 0, 8); box(p, x - 6, y - 8.5, x + 2, y - 0.5, 8, 15); cyl(p, x - 6, y + 9, 3.6, 0, 5); },
    (p, x, y) => { for (const [dx, dy] of [[-15, -5], [-4.5, -8], [6, -5]]) { box(p, x + dx, y + dy, x + dx + 8.5, y + dy + 17, 0, 4, 2); box(p, x + dx + 1.4, y + dy + 1.4, x + dx + 7.1, y + dy + 5.4, 4, 5.6, 1.6); } },
    (p, x, y) => { for (const [dx, dy] of [[-12, 0], [0, -12]]) cyl(p, x + dx, y + dy, 3.4, 0, 4.5); cyl(p, x, y, 7.6, 0, 8, 1.2); for (const [dx, dy] of [[12, 0], [0, 12]]) cyl(p, x + dx, y + dy, 3.4, 0, 4.5); },
  ];
  const garden = mk("g", {}, g);
  const rooms = ROOMS.map((m, k) => {
    const grp = mk("g", {}, g);
    loop(grp, m.x, m.y, RR, 0);
    const part = () => ({ f: mk("path", { class: "fo" }, grp), c: mk("path", { class: "nf lo" }, grp), l: mk("path", { class: "nf sil" }, grp) });
    const far = part(); furnish[k](grp, m.x, m.y); const near = part();
    return { ...m, far, near, sp: spring(REST[k]), last: NaN };
  });
  // the garden ring and its tree stand in front of the far room, behind the other two
  rooms[0].far.f.parentNode.after(garden);
  cyl(garden, 0, 0, 11, 0, 3, 2.2);
  mk("path", { class: "nf sil", d: seg(P(0, 0, 3), P(0, 0, 13)) }, garden);
  ball(garden, 0, 0, 18, 7.5);

  function draw(m, gap) {
    if (gap === m.last) return;
    m.last = gap;
    const out = { far: ["", "", ""], near: ["", "", ""] }, a0 = m.door + gap, a1 = m.door + 360 - gap;
    const pt = (r, a, z) => P(m.x + r * Math.cos(rad(a)), m.y + r * Math.sin(rad(a)), z), ri = RR - T;
    const cuts = [a0]; for (let c = 135 - 360; c < 1200; c += 180) if (c > a0 + 0.01 && c < a1 - 0.01) cuts.push(c); cuts.push(a1);
    const side = (a) => (Math.cos(rad(a)) + Math.sin(rad(a)) < 0 ? "far" : "near");
    for (let i = 0; i + 1 < cuts.length; i++) {
      const s = cuts[i], e = cuts[i + 1], n = Math.max(2, Math.ceil((e - s) / 6)), w = side((s + e) / 2), o = out[w];
      const arc = (r, z) => Array.from({ length: n + 1 }, (_, j) => pt(r, s + (e - s) * j / n, z));
      const low = arc(w === "far" ? ri : RR, 0), high = arc(w === "far" ? RR : ri, H);
      o[0] += poly(low.concat(high.reverse()));
      o[1] += open(arc(w === "far" ? ri : RR, H));
      o[2] += open(low) + open(high);
      if (w === "near") for (const [a, cut] of [[s, i > 0], [e, i + 2 < cuts.length]]) if (cut) o[2] += seg(pt(RR, a, 0), pt(RR, a, H));
    }
    for (const [a, sg] of [[a0, -1], [a1, 1]]) {
      const o = out[side(a + (sg < 0 ? 1 : -1))], cap = [pt(ri, a, 0), pt(RR, a, 0), pt(RR, a, H), pt(ri, a, H)];
      if (sg * (Math.cos(rad(a)) - Math.sin(rad(a))) > 0) { o[0] += poly(cap); o[2] += poly(cap); }
      else { const r = side(a) === "far" ? ri : RR; o[2] += seg(pt(r, a, 0), pt(r, a, H)) + seg(pt(ri, a, H), pt(RR, a, H)); }
    }
    for (const w of ["far", "near"]) { m[w].f.setAttribute("d", out[w][0]); m[w].c.setAttribute("d", out[w][1]); m[w].l.setAttribute("d", out[w][2]); }
  }

  const B = register(stage, (dt) => { let mv = false; for (const m of rooms) { if (stepS(m.sp, dt)) mv = true; draw(m, m.sp.x); } return mv; });
  bag.add(B.unregister);
  function aim(p) {
    const [x, y] = p ? unproj(C, p[0], p[1], 0) : [0, 0], on = !!p && Math.hypot(x, y) < R + 8;
    const ds = rooms.map((m) => Math.hypot(x - m.x, y - m.y)), k = on ? ds.indexOf(Math.min(...ds)) : 0;
    rooms.forEach((m, i) => {
      m.sp.t = on ? 16 + (full - 16) * clamp(1.25 - ds[i] / 52, 0, 1) : REST[i];
      for (const w of ["far", "near"]) m[w].l.classList.toggle("hi", i === k);
    });
    read.textContent = on ? Math.round(2 * rooms[k].sp.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { full = v; }, destroy: bag.dispose };
}

hairline({
  name: "nurseryplan",
  means: "A nursery school plan of three round rooms about a garden ring: the curved wall nearest the pointer parts to show the room.",
  rules: [1, 3, 5, 6],
  range: [80, 125, 140],
  tour: [[255, 189], [200, 112], [94, 214], null],
  mount,
});
