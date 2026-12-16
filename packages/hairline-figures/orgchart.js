/**
 * Organisation chart: one desk on the top step, three lead desks on the step
 * below and their reports on the lowest, all joined by lines on the floor.
 * Each branch is its own stepped plinth: the one under the pointer rises with
 * everyone on it, its neighbours follow less and later. At rest the branches
 * stand unevenly and the top desk is bright. The slider is how high they rise.
 *
 * The pattern: which one (a tween per branch, staggered by distance); the hit
 * is on each step's own resting top.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, unproj, tween, tset, tval, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.04, X = [-41, 0, 41], HW = 18.5, T0 = 25, T1 = 14, T2 = 4, REST = [0, 5, 1], STAFF = [2, 1, 2], KZ = Math.sqrt(0.75) * S;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-63, 51, -5], [63, -51, -5], [63, 51, -5], [-60, -46, T0], [0, -38, T0 + 34]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1) => { const s = solid(to), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1.2, (y1 - y0) * 0.3)); put(s, prism(P, front, a, b, z0, z1)); return s; };
  const line = (to, ...pts) => mk("path", { class: "nf", d: open(pts.map((q) => P(...q))) }, to);
  // a person behind a desk: shoulders, head, then the desk over them
  const person = (to, x, y, z, k) => {
    const ring = (R) => circ(R * k, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + y - 8 * k }));
    mk("path", { class: "sil", d: poly(hull([...ringAt(P, ring(5), z), ...ringAt(P, ring(5), z + 11 * k), ...ringAt(P, ring(2.6), z + 15 * k)])) }, to);
    const [hx, hy] = P(x, y - 8 * k, z + 20 * k);
    mk("path", { class: "sil", d: poly(circ(4.1 * k * S, 32).map((q) => [hx + q.u, hy + q.v])) }, to);
    box(to, x - 8.5 * k, y - 2.5 * k, x + 8.5 * k, y + 2.5 * k, z, z + 8 * k, 0.6);
    return box(to, x - 10 * k, y - 4 * k, x + 10 * k, y + 4 * k, z + 8 * k, z + 10 * k, 1);
  };

  box(g, -64, -52, 64, 51, -5, 0, 4);
  box(g, -60, -48, 60, -17, 0, T0, 2);
  line(g, [0, -28, T0], [0, -21, T0]);
  line(g, [X[0], -17, T0], [X[0], -21, T0], [X[2], -21, T0], [X[2], -17, T0]);
  line(g, [0, -21, T0], [0, -17, T0]);
  const boss = person(g, 0, -31, T0, 1.25);

  const drops = mk("path", { class: "nf" }, g);
  const branch = X.map((x, i) => {
    const b = mk("g", {}, g), upper = solid(b), one = mk("g", {}, b), lower = solid(b), two = mk("g", {}, b);
    line(one, [x, -15.5, T1], [x, -2, T1]); line(one, [x, 6, T1], [x, 11.5, T1]);
    const lead = person(one, x, 2, T1, 1);
    const xs = STAFF[i] === 2 ? [x - 9, x + 9] : [x];
    line(two, [x, 12, T2], [x, 17, T2]);
    if (xs.length > 1) line(two, [xs[0], 24, T2], [xs[0], 17, T2], [xs[1], 17, T2], [xs[1], 24, T2]); else line(two, [x, 17, T2], [x, 24, T2]);
    for (const u of xs) person(two, u, 35, T2, 0.8);
    return { upper, lower, one, two, lead, up: rings(x - HW, -15.5, x + HW, 12, 2, 1.2), low: rings(x - HW, 12, x + HW, 47, 2, 1.2), tw: tween(REST[i]), h: NaN };
  });

  function draw(now) {
    let changed = false;
    for (const b of branch) {
      const h = tval(b.tw, now);
      if (Math.abs(h - b.h) < 1e-3) continue;
      b.h = h; changed = true;
      put(b.upper, prism(P, front, ...b.up, 0, T1 + h));
      put(b.lower, prism(P, front, ...b.low, 0, T2 + h));
      for (const e of [b.one, b.two]) e.setAttribute("transform", "translate(0 " + (-h * KZ).toFixed(2) + ")");
    }
    if (changed) drops.setAttribute("d", branch.map((b, i) => open([P(X[i], -17, T0), P(X[i], -17, Math.min(T0, T1 + b.h))])).join(""));
  }
  const B = register(stage, (_, now) => { draw(now); return branch.some((b) => !tdone(b.tw, now)); });
  bag.add(B.unregister);

  let pick = -1;
  function aim(k) {
    pick = k;
    const now = performance.now();
    branch.forEach((b, i) => {
      const d = Math.abs(i - k);
      tset(b.tw, k < 0 ? REST[i] : value * [1, 0.3, 0][d], now, k < 0 ? 0 : d * 50);
      b.lead.sil.classList.toggle("hi", i === k);
    });
    boss.sil.classList.toggle("hi", k < 0);
    read.textContent = k < 0 ? "rest" : STAFF[k] + 1 + " people";
    B.wake();
  }
  function hit([sx, sy]) {
    let best = 14, k = -1;
    X.forEach((x, i) => [[T1 + REST[i] + 8, -15, 12], [T2 + REST[i] + 6, 12, 47]].forEach(([z, y0, y1]) => {
      const [u, v] = unproj(C, sx, sy, z), d = Math.hypot(Math.max(0, Math.abs(u - x) - HW), v - clamp(v, y0, y1));
      if (d < best || (d === best && k < 0)) { best = d; k = i; }
    }));
    return k;
  }
  bag.add(pointer(stage, { move: (p) => aim(hit(p)), leave: () => aim(-1) }));
  bag.add(() => svg.replaceChildren());
  draw(performance.now());
  aim(-1);
  return { set: (v) => { value = v; aim(pick); }, destroy: bag.dispose };
}

hairline({
  name: "orgchart",
  means: "An organisation chart of desks on steps: the branch at the pointer rises with its lead and everyone who reports to them.",
  rules: [1, 2, 4, 5],
  range: [12, 24, 32],
  tour: [[83, 177], [190, 205], [259, 173], null],
  mount,
});
