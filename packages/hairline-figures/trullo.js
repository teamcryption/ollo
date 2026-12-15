/**
 * Trullo: a round whitewashed house under a cone of dry-laid stone, with an
 * arched door, a small window and a ball on its tip, and a smaller trullo
 * grown on to its side. The pointer picks a course of the cone by its height:
 * the cone parts there, and everything above rides up, the gaps closing
 * toward the tip, staggered from the pick. The small cone answers half as
 * far. At rest the cone stands slightly parted, one course bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a stack. The tweens are the gaps, not the
 * heights, so no course can ever sink into another.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 7, CH = 7, FAV = 4, REST = [0, 0, 0, 0, 9, 0, 3], AX = 40, AY = -40, R = 35, Z0 = 4;
const disc = (x, y, r, n = 56) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  const pads = disc(0, 0, R + 9).concat(disc(AX, AY, 29));
  fit(C, pads.map((q) => [q.u, q.v, 0]).concat([[0, 0, 110]]), 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the stone pad both houses stand on
  mk("path", { class: "sil", d: poly(hull(ringAt(P, pads, 0).concat(ringAt(P, pads, Z0)))) }, g);
  mk("path", { class: "nf lo", d: poly(hull(ringAt(P, disc(0, 0, R + 7).concat(disc(AX, AY, 27)), Z0))) }, g);

  // one house: its wall, its openings, and its courses, each a ring of stones
  function house(cx, cy, r, zw, n, ch, openings) {
    const w = solid(g);
    put(w, prism(P, front, disc(cx, cy, r), disc(cx, cy, r - 2), Z0, zw));
    mk("path", { class: "nf lo", d: poly(ringAt(P, disc(cx, cy, r - 5), zw)) }, g);
    for (const [deg, hw, zb, zt] of openings) {
      const on = (u, z) => P(cx + r * Math.cos(deg * Math.PI / 180 + u / r), cy + r * Math.sin(deg * Math.PI / 180 + u / r), z);
      const arch = (h, z0, z1) => { const a = [on(h, z0)]; for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI; a.push(on(h * Math.cos(t), z1 - h + h * Math.sin(t))); } a.push(on(-h, z0)); return a; };
      mk("path", { d: poly(arch(hw, zb, zt)) }, g);
      mk("path", { class: "nf lo", d: poly(arch(hw - 1.7, zb, zt - 1.7)) + (hw > 5 ? seg(on(0, zb), on(0, zt - 2)) : "") }, g);
    }
    const step = (r + 4 - 5) / n, cs = [];
    for (let k = 0; k < n; k++) {
      const s = solid(g);
      cs.push({ k, s, rb: r + 4 - k * step, rt: r + 4 - k * step - step * 0.72, z: zw + k * ch, hole: mk("path", { class: "nf lo" }, s.g), m: mk("path", { class: "nf lo" }, s.g), last: NaN });
    }
    return { cx, cy, n, ch, cs, ball: solid(g) };
  }
  const small = house(AX, AY, 19, 20, 5, 5.4, [[52, 2.8, 10, 16.5]]);
  const big = house(0, 0, R, 28, N, CH, [[62, 7, Z0, 23], [18, 3.4, 12, 20.5]]);
  // the doorstep, a half-round stone
  const st = solid(g);
  const door = [(R + 3) * Math.cos(62 * Math.PI / 180), (R + 3) * Math.sin(62 * Math.PI / 180)];
  st.g.parentNode.insertBefore(st.g, big.cs[0].s.g);
  put(st, prism(P, front, disc(door[0], door[1], 7.5, 28), disc(door[0], door[1], 6.2, 28), Z0, Z0 + 1.8));

  function drawCourse(h, c, up) {
    if (up === c.last) return;
    c.last = up;
    const z = c.z + up, b = disc(h.cx, h.cy, c.rb), t = disc(h.cx, h.cy, c.rt);
    const lip = ringAt(P, b, z).concat(ringAt(P, b, z + 1.6), ringAt(P, t, z + h.ch));
    put(c.s, { sil: poly(hull(lip)), crease: open(ringAt(P, run(b, front), z + 1.6)) });
    c.hole.setAttribute("d", poly(ringAt(P, disc(h.cx, h.cy, Math.max(1.5, c.rt - 3.4)), z + h.ch)));
    // the joints between the stones, half a stone over on each course
    let d = "";
    const m = Math.max(5, Math.round(c.rb * 0.42));
    for (let i = 0; i < m; i++) {
      const a = (-45 + 180 * (i + (c.k % 2 ? 0.75 : 0.25)) / m) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
      d += seg(P(h.cx + c.rb * ca, h.cy + c.rb * sa, z + 1.8), P(h.cx + c.rt * ca, h.cy + c.rt * sa, z + h.ch - 0.4));
    }
    c.m.setAttribute("d", d);
    if (c.k === h.n - 1) {
      // the pinnacle: a whitewashed neck and a ball
      const q = h.ch / CH, pts = [], zt = z + h.ch, br = 4.2 * q;
      for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI; pts.push(...ringAt(P, disc(h.cx, h.cy, br * Math.cos(a) + 0.01, 20), zt + 2.5 * q + br + br * Math.sin(a))); }
      put(h.ball, { sil: poly(hull(pts)), crease: open(ringAt(P, run(disc(h.cx, h.cy, c.rt - 0.2, 24), front), zt)) });
    }
  }

  const gaps = REST.map((v) => tween(v));
  const B = register(stage, (_dt, now) => {
    let sum = 0, moving = false;
    const up = gaps.map((t) => { if (!tdone(t, now)) moving = true; return (sum += tval(t, now)); });
    big.cs.forEach((c, k) => drawCourse(big, c, up[k]));
    small.cs.forEach((c, k) => drawCourse(small, c, up[k + 1] * 0.5));
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the courses' resting heights on the cone's axis, which never move
  let acc = 0;
  const mids = big.cs.map((c, k) => P(0, 0, c.z + (acc += REST[k]) + CH / 2)[1] + c.rb * 0.4 * C.S);
  const left = P(-R / 1.4, R / 1.4, 0)[0] - 18, right = P(AX, AY, 0)[0] + 46, foot = P(0, 0, 0)[1] + 92;
  function hit([sx, sy]) {
    if (sx < left || sx > right || sy > foot || sy < mids[N - 1] - 46) return -1;
    let best = 0;
    mids.forEach((m, k) => { if (Math.abs(m - sy) < Math.abs(mids[best] - sy)) best = k; });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    gaps.forEach((t, k) => {
      const v = a < 0 ? REST[k] : k === a ? 17 : k === a + 1 ? 5 : k === a + 2 ? 2 : 0;
      tset(t, v, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      big.cs[k].s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : clamp(N - a, 1, N) + (a === N - 1 ? " course" : " courses");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "trullo",
  means: "A round white trullo: its cone of dry-laid stone parts at the course under the pointer, and all the courses above ride up.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[165, 190], [165, 140], [165, 110], null],
  mount,
});
