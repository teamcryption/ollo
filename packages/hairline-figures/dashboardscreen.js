/**
 * Analytics dashboard: a screen panel leaning back on a foot, with three cards
 * standing out of it: a tall bar chart, a ring and a line chart. The card under
 * the pointer comes further out and its chart grows: the bars swell toward the
 * pointer, the ring closes, the line climbs. At rest the bar card is bright.
 * The slider is how far a card comes out.
 *
 * The pattern: one of three on a leaning face, with springs on the bars; the
 * hit is read on the panel's own plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 156, V = 104, TH = 7, TILT = (62 * Math.PI) / 180, co = Math.cos(TILT), si = Math.sin(TILT), YB = 62, ZB = 9;
const CARDS = [[8, 8, 84, 88], [92, 46, 148, 88], [92, 8, 148, 38]];
const BARS = [0.34, 0.52, 0.42, 0.7, 0.6], LINE = [0.2, 0.42, 0.34, 0.62, 0.5, 0.86], PROUD = [7, 4, 5];
/** A point of the panel: u along it, v up its lean, n out of its face. */
const T = (u, v, n) => [u, YB - v * co + n * si, ZB + v * si + n * co];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let out = value, over = null;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-4, 0, 0], [W + 4, YB + 24, 0], [W + 4, 0, 0], [-4, YB + 24, 0], T(0, V, -TH), T(W, V, -TH)], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), Q = (u, v, n) => P(...T(u, v, n));
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  // a rounded slab lying on the panel's plane, with one crease round its face
  const slab = (el, u0, v0, u1, v1, n0, n1, r, b = 1.2) => {
    const at = (n) => rrect(u0, v0, u1, v1, r, 5).map((q) => Q(q.u, q.v, n));
    const inn = rrect(u0 + b, v0 + b, u1 - b, v1 - b, Math.max(0.3, r - b), 5);
    put(el, { sil: poly(hull(at(n0).concat(at(n1)))), crease: poly(inn.map((q) => Q(q.u, q.v, n1))) });
  };
  block(-4, 0, W + 4, YB + 24, 8, 2, 0, 5);
  slab(solid(g), 0, 0, W, V, -TH, 0, 7, 2);
  mk("path", { class: "nf lo", d: seg(Q(8, 95.5, 0), Q(50, 95.5, 0)) + seg(Q(120, 95.5, 0), Q(148, 95.5, 0)) }, g);
  block(6, YB + 4, W - 6, YB + 12, 3, 1, 5, 10);

  const cards = CARDS.map((r, k) => {
    const grp = mk("g", {}, g);
    return { r, k, grp, el: solid(grp), back: mk("path", { class: "nf lo" }, grp), n: spring(PROUD[k], { eps: 0.02 }), p: spring(k === 1 ? 0.62 : 0.5, { eps: 0.001 }), key: "" };
  });
  const [cb, cr, cl] = cards;
  const bars = BARS.map((h, i) => ({ i, h, el: solid(cb.grp), sp: spring(h, { eps: 0.002 }) }));
  cr.arc = solid(cr.grp);
  cl.path = mk("path", { class: "nf sil" }, cl.grp); cl.pt = mk("circle", { r: 2.6, class: "dot m" }, cl.grp);

  function draw() {
    for (const c of cards) {
      const n = c.n.x, p = c.p.x, key = n.toFixed(2) + "," + p.toFixed(3) + (c === cb ? bars.map((b) => b.sp.x.toFixed(3)).join() : "");
      if (key === c.key) continue;
      c.key = key;
      const [u0, v0, u1, v1] = c.r, rows = (vs) => vs.map((v) => seg(Q(u0 + 6, v0 + v, n), Q(u1 - 6, v0 + v, n))).join("");
      slab(c.el, u0, v0, u1, v1, 0, n, 4, 1.4);
      if (c === cb) {
        c.back.setAttribute("d", rows([7, 28, 49, 70]));
        for (const b of bars) slab(b.el, u0 + 7 + b.i * 13, v0 + 7, u0 + 16.5 + b.i * 13, v0 + 7 + 64 * b.sp.x, n, n + 6, 1.6, 1);
      } else if (c === cr) {
        const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, m = 48, at = (r, t, z) => Q(cu + r * Math.sin(t), cv + r * Math.cos(t), z);
        const full = (r) => poly(Array.from({ length: m }, (_, i) => at(r, (i / m) * Math.PI * 2, n)));
        c.back.setAttribute("d", full(16.5) + full(9.5));
        const a = Array.from({ length: m + 1 }, (_, i) => (i / m) * Math.PI * 2 * p);
        put(c.arc, { sil: poly(a.map((t) => at(17.5, t, n + 0.6)).concat(a.slice().reverse().map((t) => at(8.5, t, n + 0.6)))), crease: open(a.slice(2, -2).map((t) => at(13, t, n + 0.6))) });
      } else {
        const pts = LINE.map((h, i) => Q(u0 + 7 + i * 8.4, v0 + 5 + h * 20 * (0.45 + p), n));
        c.back.setAttribute("d", rows([7, 15, 23]));
        c.path.setAttribute("d", open(pts));
        c.pt.setAttribute("cx", pts[5][0]); c.pt.setAttribute("cy", pts[5][1]);
      }
    }
  }
  const all = [...cards.flatMap((c) => [c.n, c.p]), ...bars.map((b) => b.sp)];
  const B = register(stage, (dt) => {
    let m = false;
    for (const s of all) if (stepS(s, dt)) m = true;
    draw();
    return m;
  });
  bag.add(B.unregister);

  // the panel's plane on screen is an affine map of (u, v): invert it once
  const o = Q(0, 0, 5), eu = Q(1, 0, 5).map((a, i) => a - o[i]), ev = Q(0, 1, 5).map((a, i) => a - o[i]), det = eu[0] * ev[1] - eu[1] * ev[0];
  const onPanel = ([x, y]) => { x -= o[0]; y -= o[1]; return [(x * ev[1] - y * ev[0]) / det, (eu[0] * y - eu[1] * x) / det]; };

  function retarget() {
    const hit = !over ? null : over[0] < 88 ? cb : over[1] > 42 ? cr : cl;
    for (const c of cards) {
      const on = c === hit;
      c.n.t = !hit ? PROUD[c.k] : on ? out : 3;
      c.p.t = !hit ? (c === cr ? 0.62 : 0.5) : on ? (c === cr ? clamp(0.5 + (over[0] - 92) / 120, 0.5, 0.96) : 0.75) : 0.3;
      c.el.sil.classList.toggle("hi", on || (!hit && c === cb));
    }
    let best = null;
    for (const b of bars) {
      const d = hit === cb ? Math.abs(over[0] - (19.5 + b.i * 13)) / 13 : 9;
      b.sp.t = !hit ? b.h : hit === cb ? clamp(b.h * 0.55 + 0.75 * Math.max(0, 1 - d / 2.4), 0.12, 1) : b.h * 0.5;
      if (!best || d < best.d) best = { d, v: b.sp.t };
    }
    cl.pt.setAttribute("class", hit === cl ? "dot" : "dot m");
    read.textContent = !hit ? "rest" : Math.round((hit === cb ? best.v : hit === cr ? cr.p.t : 0.86) * 100) + "%";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [u, v] = onPanel(p); over = u > -6 && u < W + 6 && v > -8 && v < V + 6 ? [u, v] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { out = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "dashboardscreen",
  means: "A dashboard panel with bar, ring and line cards: the card under the pointer comes out and its chart grows.",
  rules: [1, 3, 5, 9],
  range: [12, 18, 24],
  tour: [[120, 130], [250, 160], [250, 215], null],
  mount,
});
