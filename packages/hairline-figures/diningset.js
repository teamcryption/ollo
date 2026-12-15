/**
 * Extending table: a dining table in two halves on telescoping rails, laid
 * for four, a chair at each place. The farther along the table the pointer
 * goes from its middle, the farther the halves part, their chairs with them;
 * once the gap is wide enough the spare leaf, a vase standing on it, comes up
 * from under the top and fills it. At rest the table is a hand's width open
 * and the leaf waits below, bright. The slider is how far the halves part.
 *
 * The pattern: one spring drives the whole sequence; the hit is on the table
 * top's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, poly, prism, proj, ringAt, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 46, W = 50, TT = 28, TH = 3, LEAF = 36, G0 = 10, REST = 0.12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.95);
  const E = L + LEAF / 2 + 1;
  fit(C, [[-E, -20, 42], [-E, W, 0], [E, 0, 0], [E - 8, W + 20, 0], [E, -20, 42], [-E + 12, W + 20, 0]], 200, 166);
  const P = proj(C), front = facing(C), o = P(0, 0, 0);
  const g = mk("g", {}, svg);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1, b = 0) => {
    const s = solid(to), [q, i] = rings(x0, y0, x1, y1, r, b || 0.5);
    put(s, prism(P, front, q, b ? i : null, z0, z1));
    return s.sil;
  };
  const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const shift = (el, x, z) => {
    const p = P(x, 0, z);
    el.setAttribute("transform", `translate(${(p[0] - o[0]).toFixed(2)} ${(p[1] - o[1]).toFixed(2)})`);
  };

  // a chair: side -1 stands behind the table, +1 before it; its back is on the outer side
  function chair(cx, side) {
    const c = mk("g", {}, g), y0 = side < 0 ? -19 : W + 2, y1 = y0 + 17, yb = side < 0 ? y0 : y1 - 2;
    const back = () => {
      for (const x of [cx - 8, cx + 6]) box(c, x, yb, x + 2, yb + 2, 18, 41, 0.8);
      box(c, cx - 8, yb, cx + 8, yb + 2, 34, 42, 0.9, 0.6);
      box(c, cx - 6, yb + 0.3, cx + 6, yb + 1.7, 26, 29, 0.6);
    };
    for (const y of [y0, y1 - 2]) for (const x of [cx - 8, cx + 6]) box(c, x, y, x + 2, y + 2, 0, 16, 0.8);
    if (side < 0) back();
    box(c, cx - 8.5, y0, cx + 8.5, y1, 16, 19, 2.5, 1.1);
    if (side > 0) back();
    return c;
  }
  const half = [[], []], CX = 24;
  const add = (k, el) => { half[k].push(el); return el; };
  const X = (k, u) => (k ? u : -u);                        // u runs outward from the joint
  const bx = (to, k, u0, y0, u1, y1, ...a) => box(to, Math.min(X(k, u0), X(k, u1)), y0, Math.max(X(k, u0), X(k, u1)), y1, ...a);
  const legs = (k) => {
    const s = add(k, mk("g", {}, g));
    for (const y of [4, W - 8]) bx(s, k, L - 7, y, L - 3, y + 4, 0, TT - TH, 1.2);
    bx(s, k, 2, W - 7, L - 7, W - 5, TT - TH - 4, TT - TH, 0.6);
  };
  const top = (k) => {
    const s = add(k, mk("g", {}, g));
    bx(s, k, 0, 0, L, W, TT - TH, TT, 3, 1.3);
    for (const y of [12, W - 12]) {
      mk("path", { class: "nf lo", d: poly(ringAt(P, disc(X(k, CX), y, 7.5), TT)) + poly(ringAt(P, disc(X(k, CX), y, 4.6), TT)) }, s);
    }
  };

  add(0, chair(-CX, -1)); add(1, chair(CX, -1));
  const rails = [solid(g), solid(g)];
  legs(0);
  const leaf = mk("g", {}, g);
  const leafSil = box(leaf, -LEAF / 2, 0.5, LEAF / 2, W - 0.5, -TH, 0, 1, 0.9);
  top(0);
  const vase = mk("g", {}, g), V = [W / 2];
  put(solid(vase), prism(P, front, disc(0, V[0], 4), disc(0, V[0], 2.9), 0, 12));
  legs(1); top(1);
  add(0, chair(-CX, 1)); add(1, chair(CX, 1));

  const sp = spring(REST);
  const gapOf = (t) => lerp(G0 - 5, LEAF + 1, clamp(t / 0.68, 0, 1));
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const h = gapOf(t) / 2, z = t < 0.68 ? lerp(13, TT - TH - 1, clamp(t / 0.68, 0, 1)) : lerp(TT - TH - 1, TT, clamp((t - 0.68) / 0.3, 0, 1));
    half[0].forEach((el) => shift(el, -h, 0));
    half[1].forEach((el) => shift(el, h, 0));
    shift(leaf, 0, z); shift(vase, 0, z);
    rails.forEach((r, i) => {
      const y = i ? 24 : 10;
      put(r, prism(P, front, rings(-h - 8, y, h + 8, y + 2, 0.6, 0.4)[0], null, 9, 11.5));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 0, 1)); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over === null ? REST : clamp((Math.abs(over) - 5) / 30, 0, 1) * reach;
    leafSil.classList.add("hi");
    read.textContent = over === null ? "rest" : Math.round(gapOf(sp.t) * 1.4) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TT);
      over = Math.abs(x) > E + 12 || y < -35 || y > W + 45 ? null : x;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "diningset",
  means: "An extending dining table: toward either end the pointer parts the halves, chairs and all, and the spare leaf rises to fill the gap.",
  rules: [1, 3, 5, 8],
  range: [0.6, 0.8, 1],
  tour: [[130, 130], [200, 160], [270, 195], null],
  mount,
});
