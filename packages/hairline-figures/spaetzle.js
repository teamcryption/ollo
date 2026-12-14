/**
 * Spaetzle maker: a long flat grater plate pierced with rows of holes, a
 * rail along each long edge, a round-ended handle with its hanging hole, and
 * the flared hopper riding in the rails. The pointer's place along the plate
 * slides the hopper there, and the holes just behind it, where the dough has
 * been pressed through, show. At rest the hopper sits a third of the way
 * along, bright. The slider is the reach of the slide.
 *
 * The pattern: one continuous value (a spring) from the pointer on a fixed
 * plane through the plate; the holes fall off with distance from the hopper.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, spring, stepS, unproj,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const L = 100, Wd = 34, T = 3, HW = 28, HL0 = 22, HZ = 20, REST = 28;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amt = value;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-2, -4, 0], [L + 32, Wd + 4, 0], [L + 32, -4, 0], [-2, Wd + 4, 0], [10, 0, HZ + 4], [L - 4, 0, HZ + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [hr, hi] = rings(L - 6, 10, L + 30, 24, 7, 1.2);
  const handle = solid(g);
  put(handle, prism(P, front, hr, hi, 0, T));
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(L + 22, 17, 3), T)) }, handle.g);
  const [pr, pi] = rings(0, 0, L, Wd, 4, 1.4);
  put(solid(g), prism(P, front, pr, pi, 0, T));
  const holes = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 15; c++) {
    const x = 7 + c * 6.2 + (r % 2 ? 3.1 : 0), y = 9 + r * 8;
    if (x > L - 6) continue;
    const el = flatDot(g, C, 1.3, "dot off");
    place(el, P(x, y, T));
    holes.push({ el, x });
  }
  for (const y0 of [0.5, Wd - 4.5]) { const [a, b] = rings(1, y0, L - 1, y0 + 4, 2, 0.8); put(solid(g), prism(P, front, a, b, T, T + 2.5)); }
  const hop = mk("path", { class: "sil" }, g), mouth = mk("path", { class: "nf lo" }, g), dough = mk("path", { class: "nf lo" }, g);

  const sp = spring(REST);
  let last = NaN;
  function draw(x) {
    if (x === last) return;
    last = x;
    const z0 = T + 2.5, foot = rrect(x, -1, x + HL0, Wd + 1, 3, 4), top = rrect(x - 4, -5, x + HL0 + 4, Wd + 5, 5, 4);
    const inner = rrect(x - 2.6, -3.6, x + HL0 + 2.6, Wd + 3.6, 3.6, 4);
    hop.setAttribute("d", poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, HZ)))));
    mouth.setAttribute("d", open(ringAt(P, run(inner, front), HZ)) + poly(ringAt(P, inner, HZ)));
    dough.setAttribute("d", poly(ringAt(P, rrect(x + 1, 2, x + HL0 - 1, Wd - 2, 3, 4), HZ - 6)));
    holes.forEach((h) => h.el.setAttribute("class", h.x < x && h.x > x - 22 ? "dot m" : "dot off"));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, T + 6);
    return x < -6 || x > L + 6 || y < -10 || y > Wd + 10 ? -1 : x;
  }
  let act = -2;
  function setActive(px) {
    const k = px < -5 ? -1 : Math.round(px);
    if (k === act) return;
    act = k;
    const x = k < 0 ? REST : clamp(lerp(REST, k - HL0 / 2, amt), 2, L - HL0 - 2);
    sp.t = x;
    read.textContent = k < 0 ? "rest" : Math.round(x / 3) + " cm";
    B.wake();
  }
  hop.classList.add("hi");
  setActive(-10);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-10) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amt = v; }, destroy: bag.dispose };
}

hairline({
  name: "spaetzle",
  means: "A spaetzle maker: the flared hopper slides along the holed plate to the pointer, the holes behind it pressed through.",
  rules: [1, 3, 5, 6],
  range: [0.3, 1, 1],
  tour: [[130, 145], [217, 186], [180, 168], null],
  mount,
});
