/**
 * Training workshop: tables in a horseshoe, a screen on one wall, sticky notes
 * on the other, and a flip chart at the open end. The pages turn over the top
 * of the chart one after another as the pointer crosses the room, and come
 * back the same way. At rest one is just lifting. The slider is how
 * widely the turning pages fan.
 *
 * The pattern: one spring for the place in the pad, and every page reads its
 * angle from it; the hit is the pointer's own x, so nothing can move it.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** The scene's camera and its few builders: boxes, marks on a face, round things. */
function kit(svg, S, W, D, H, walls = true, pts = []) {
  const T = walls ? 4 : 0, C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], ...(walls ? [[-T, -T, H], [-T, D, H], [W, -T, H]] : [[0, 0, 0]]), ...pts], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const soft = (q, r) => fillet(q, q.map(() => r), 3), W3 = (q) => q.map((p) => P(...p));
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const pane = (q, r = 1.4) => poly(soft(W3(q), r));
  const rod = (p, q, cls = "nf") => line(p, open(W3(q)), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, b ? i : null, z0, z1));
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const ox = (x, y, z, r) => circ(r, 40).map((q) => P(x, y + q.u, z + q.v));
  const oy = (y, x, z, r) => circ(r, 40).map((q) => P(x + q.u, y, z + q.v));
  const cyl = (p, x, y, r, z0, z1, b = 0.9) => {
    const at = (R) => circ(R, 40).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), s = solid(p);
    put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1));
    return s;
  };
  const ball = (p, x, y, z, r, cls = "") => {
    const c = P(x, y, z);
    return line(p, poly(circ(r * S, 40).map((q) => [c[0] + q.u, c[1] + q.v])), cls);
  };
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  if (walls) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: pane([[-T, -T, H], [W, -T, H], [W, -T, 0], [W, 0, 0], [0, 0, 0], [0, D, 0], [-T, D, 0], [-T, D, H]], 2.4),
      crease: open(fillet(W3([[W - b, b - T, H], [W - b, i - T, H], [i - T, i - T, H], [i - T, D - b, H], [b - T, D - b, H]]), [0, 2, 2, 2, 0], 3)),
    });
  }
  return { C, P, front, g, line, pane, rod, box, fy, fx, ox, oy, cyl, ball };
}
const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
const N = 7, CX = 46, CY0 = 6, CY1 = 52, ZT = 70, LEN = 40, REST = 0.8, OVER = 340;

function mount({ stage, svg, read }, value) {
  const bag = disposer(), W = 116, D = 116;
  let fan = value;
  const { P, g, line, rod, box, fy, fx, cyl } = kit(svg, 1.74, W, D, 80);

  // the screen on one wall: a curve over bars
  box(g, 66, 0, 113, 2.4, 32, 64, 1.4, 0.8);
  line(g, fy(2.4, 68.5, 34.5, 110.5, 61.5, 1), "");
  const bars = [0, 1, 2, 3].map(() => line(g, ""));
  line(g, poly(HL.circ(6.4, 32).map((q) => P(77.5, 2.4, 48).map((c, k) => c + P(q.u, 0, q.v)[k] - P(0, 0, 0)[k]))));
  // sticky notes on the other, in three loose columns
  [[68, 58], [79, 59], [68, 47], [79, 47.5], [68, 36], [92, 58.5], [103, 57.5], [92, 47], [92, 36], [103, 46]].forEach(([y, z]) => line(g, fx(0, y, z, y + 8, z + 8, 0.5), ""));

  // the flip chart: the turned pages go behind its board, the others before it
  const back = mk("g", {}, g), easel = mk("g", {}, g), pages = mk("g", {}, g), clip = mk("g", {}, g);
  rod(back, [[CX - 2, 29, ZT], [CX - 24, 29, 0]], "nf sil");
  rod(easel, [[CX, 13, ZT - 4], [CX + 5, 9, 0]], "nf sil"); rod(easel, [[CX, 46, ZT - 4], [CX + 5, 51, 0]], "nf sil");
  box(easel, CX - 2, CY0 - 1, CX, CY1 + 1, ZT - LEN - 4, ZT, 0.8, 0.5);
  box(easel, CX - 2, CY0 + 2, CX + 4, CY1 - 2, ZT - LEN - 5, ZT - LEN - 3.4, 0.8, 0.5);
  for (const z of [44, 50, 56]) rod(easel, [[CX, 13, z], [CX, 45 - (z % 5) * 4, z]], "nf lo");
  box(clip, CX - 2.2, CY0 - 1.4, CX + 1.8, CY1 + 1.4, ZT - 1.5, ZT + 2, 1.2, 0.6);
  const leaf = [];
  for (let i = 0; i < N; i++) {
    const el = mk("g", {}, pages);
    leaf.push({ i, el, sheet: line(el, "", "sil"), ink: line(el, "") });
  }
  const angle = (i, t) => OVER * clamp((t * (N - 1 + 4.4 * fan) / N - i) / (4.4 * fan), 0, 1);
  function draw(t) {
    // the bars on the screen grow a little with every page
    bars.forEach((b, i) => b.setAttribute("d", fy(2.4, 87 + i * 5.4, 37, 90.6 + i * 5.4, 37 + lerp([13, 6, 9, 4][i], [8, 14, 12, 22][i], clamp(t / N, 0, 1)), 0.5)));
    for (const p of leaf) {
      const a = (angle(p.i, t) * Math.PI) / 180, K = 8, prof = [];
      let x = CX + 0.6, z = ZT;
      // the paper droops a little more the further it is from the clip
      for (let k = 0; k <= K; k++) {
        prof.push([x, z]);
        const b = a - 0.75 * (k / K) * Math.sin(a);
        x += (LEN / K) * Math.sin(b); z -= (LEN / K) * Math.cos(b);
      }
      p.sheet.setAttribute("d", poly([...prof.map(([u, w]) => P(u, CY0 + 1, w)), ...prof.slice().reverse().map(([u, w]) => P(u, CY1 - 1, w))]));
      const row = (k, y0, y1) => "M" + P(prof[k][0], y0, prof[k][1]).join(" ") + "L" + P(prof[k][0], y1, prof[k][1]).join(" ");
      p.ink.setAttribute("d", a < 2.3 ? row(2, 13, 28 + (p.i % 3) * 3) + row(4, 13, 36 - (p.i % 2) * 5) + row(5, 13, 33) + row(6, 13, 25 + (p.i % 4) * 2) : "");
      p.gone = a > Math.PI;
    }
    const key = leaf.filter((p) => p.gone).length;
    if (key === order) return;
    order = key;
    for (const p of leaf) if (p.gone) back.append(p.el);
    for (const p of leaf.slice().reverse()) if (!p.gone) pages.append(p.el);
  }
  let order = -1;

  // the horseshoe, open towards the chart, with a chair to every place
  const chair = (x, y, dx, dy) => {
    const sit = () => { cyl(g, x, y, 4.4, 0, 1.2, 0.6); cyl(g, x, y, 1, 1.2, 11, 0); box(g, x - 5.6, y - 5.6, x + 5.6, y + 5.6, 11, 13.6, 2, 0.9); };
    const rest = () => box(g, x + (dx ? dx * 6 - 1 : -5.6), y + (dy ? dy * 6 - 1 : -5.6), x + (dx ? dx * 6 + 1 : 5.6), y + (dy ? dy * 6 + 1 : 5.6), 14, 26, 1, 0.5);
    if (dx + dy < 0) { rest(); sit(); } else { sit(); rest(); }
  };
  const desk = (x0, y0, x1, y1) => {
    for (const [x, y] of [[x0 + 2, y1 - 2], [x1 - 2, y0 + 2], [x1 - 2, y1 - 2]]) rod(g, [[x, y, 0], [x, y, 18]], "nf sil");
    box(g, x0, y0, x1, y1, 18, 20.4, 1.4, 0.8);
  };
  const paper = (x, y) => line(g, poly(HL.rrect(x - 3, y - 4, x + 3, y + 4, 0.6, 3).map((q) => P(q.u, q.v, 20.4))));
  chair(74, 36, 0, -1); chair(92, 36, 0, -1);
  desk(64, 44, 104, 56); paper(74, 50); paper(92, 50);
  desk(92, 56, 104, 88); paper(97, 63); paper(97, 79);
  chair(110, 63, 1, 0); chair(110, 80, 1, 0);
  desk(64, 88, 104, 100); paper(74, 94); paper(90, 94);
  chair(74, 107, 0, 1); chair(90, 107, 0, 1);

  const sp = spring(REST, opt(1));
  let last = NaN, dirty = true;
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    if (sp.x !== last || dirty) { last = sp.x; dirty = false; draw(sp.x); }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    sp.t = p ? clamp((320 - p[0]) / 220, 0, 1) * N : REST;
    const near = leaf.reduce((a, b) => (Math.abs(angle(b.i, sp.t) - 115) < Math.abs(angle(a.i, sp.t) - 115) ? b : a));
    for (const l of leaf) l.sheet.classList.toggle("hi", l === near);
    const n = Math.round(sp.t);
    read.textContent = p ? n + (n === 1 ? " page" : " pages") : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { fan = v; dirty = true; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "trainingroom",
  means: "A training workshop: the flip chart's pages turn over the top, one after another, as the pointer crosses the room.",
  rules: [1, 2, 3, 5],
  range: [0.6, 1, 1.5],
  tour: [[179, 130], [240, 130], [110, 170], null],
  mount,
});
