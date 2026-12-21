/**
 * Bubble wand: a round dish of soap with a wand lying in it, ring down. The
 * pointer picks a place along the drift above the dish: the wand lifts out
 * and that many bubbles float up from it, staggered from the wand. At rest
 * the wand is half out with one bubble on the drift, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), counted up to it.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, ringAt, circ, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, TZ = 7, RR = 9;
const BUB = [[18, 36, 58, 7], [34, 30, 74, 5.5], [50, 22, 62, 8], [66, 18, 80, 5], [82, 10, 66, 6.5]];
const disc = (x, y, z, r, n = 28) => circ(r, n).map((q) => [x + q.u, y + q.v, z]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const SC = 2.55, C = Cam(45, 0.5, SC);
  fit(C, [[0, 0, 0], [76, 50, 0], [76, 0, 0], [0, 50, 0], [18, 36, 66], [82, 10, 72], [90, 25, 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [tr, ti] = rings(0, 0, 76, 50, 22, 3);
  put(solid(g), prism(P, front, tr, ti, 0, TZ));
  const [sr] = rings(4, 4, 72, 46, 19, 1);
  mk("path", { class: "nf lo", d: poly(ringAt(P, sr, TZ - 2)) }, g);

  const stick = mk("path", { class: "sil" }, g), ring = mk("path", { class: "sil nf" }, g), ringIn = mk("path", { class: "nf lo" }, g);
  const bubbles = BUB.map(() => mk("ellipse", { class: "sil" }, g));
  const lift = tween(0.6), shows = BUB.map((_, k) => tween(k === 0 ? 1 : 0));
  let last = "";

  function draw(now) {
    const l = tval(lift, now), s = shows.map((t) => tval(t, now)), key = l.toFixed(3) + s.map((v) => v.toFixed(3)).join();
    if (key === last) return;
    last = key;
    const c = [lerp(30, 36, l), lerp(25, 30, l), lerp(TZ - 1.5, 44, l)];
    const h = [lerp(92, 58, l), lerp(30, 34, l), lerp(TZ + 3, 22, l)];
    const end = [c[0] + RR, c[1] + 1, c[2]];
    const tube = (p, r) => circ(r, 12).map((q) => { const [x, y] = P(...p); return [x + q.u, y + q.v]; });
    stick.setAttribute("d", poly(hull(tube(end, 1.8).concat(tube(h, 2.6)))));
    ring.setAttribute("d", poly(disc(c[0], c[1], c[2], RR).map((p) => P(...p))));
    ringIn.setAttribute("d", poly(disc(c[0], c[1], c[2], RR - 2).map((p) => P(...p))));
    BUB.forEach(([x, y, z, r], k) => {
      const v = s[k], [sx, sy] = P(lerp(c[0], x, v), lerp(c[1], y, v), lerp(c[2], z, v)), rr = v < 0.05 ? 0 : r * v * SC;
      bubbles[k].setAttribute("cx", sx.toFixed(2)); bubbles[k].setAttribute("cy", sy.toFixed(2));
      bubbles[k].setAttribute("rx", rr.toFixed(2)); bubbles[k].setAttribute("ry", rr.toFixed(2));
    });
  }

  const B = register(stage, (_dt, now) => { draw(now); return !tdone(lift, now) || shows.some((t) => !tdone(t, now)); });
  bag.add(B.unregister);

  const xs = BUB.map(([x, y, z]) => P(x, y, z));
  const dishTop = P(76, 50, 0)[1];
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    xs.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 26 && sy > xs[best][1] - 30 && sy < dishTop ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    tset(lift, a < 0 ? 0.6 : 1, now, 0);
    shows.forEach((t, k) => {
      tset(t, k <= a || (a < 0 && k === 0) ? 1 : 0, now, a < 0 ? 0 : 200 + k * stag);
      bubbles[k].classList.toggle("hi", k === (a < 0 ? 0 : a));
    });
    read.textContent = a < 0 ? "rest" : a + 1 + " bubbles";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = clamp(v, 0, 120); }, destroy: bag.dispose };
}

hairline({
  name: "bubblewand",
  means: "A soap dish and wand: the pointer above lifts the wand out and that many bubbles float up from its ring, one after another.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[150, 120], [200, 110], [250, 100], null],
  mount,
});
