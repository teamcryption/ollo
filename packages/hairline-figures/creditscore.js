/**
 * Creditscore: a large half-round dial standing on a neck and a pedestal,
 * its face ringed with five score bands and ticks, a needle on a hub. The
 * pointer's place across the dial is the score: the needle swings to it on a
 * spring and the band it lands in takes the bright. At rest the needle sits
 * in the fourth band. The slider is how stiff the needle's spring is.
 *
 * The pattern: a continuous value from a fixed screen span (never the moving
 * needle); the band is read from the spring's target.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 50, HZ = 34, YF = 8, REST = 0.7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-30, -14, 0], [30, 22, 0], [-R, YF, HZ], [R, 0, HZ], [0, YF, HZ + R]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  block(-30, -14, 30, 22, 0, 6, 6, 1.6);
  block(-7, -1, 7, 9, 6, HZ, 3, 1);
  // the dial: a half-disc standing in x-z, front face at y = YF
  const arc = (r, y, a0 = 0, a1 = Math.PI, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return P(r * Math.cos(a), y, HZ + r * Math.sin(a)); });
  mk("path", { class: "sil", d: poly(hull(arc(R, 0).concat(arc(R, YF)))) }, g);
  mk("path", { class: "nf lo", d: open(arc(R - 2.5, YF)) + seg(P(-R + 2.5, YF, HZ + 0.5), P(R - 2.5, YF, HZ + 0.5)) }, g);
  // five bands, the far left (low) to the far right (high); the score runs left to right
  const bands = Array.from({ length: 5 }, (_, k) => {
    const a0 = Math.PI * (1 - k / 5) - 0.03, a1 = Math.PI * (1 - (k + 1) / 5) + 0.03;
    return mk("path", { class: "nf lo", d: poly(arc(44, YF, a0, a1, 10).concat(arc(37, YF, a1, a0, 10))) }, g);
  });
  let ticks = "";
  for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; ticks += seg(P(31 * Math.cos(a), YF, HZ + 31 * Math.sin(a)), P(34.5 * Math.cos(a), YF, HZ + 34.5 * Math.sin(a))); }
  mk("path", { class: "nf lo", d: ticks }, g);
  const needle = mk("path", { class: "sil" }, g);
  mk("path", { d: poly(arc(4.5, YF + 0.6, 0, Math.PI * 2, 16)) }, g);

  const t = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";
  function draw() {
    const key = t.x.toFixed(3);
    if (key === last) return;
    last = key;
    const a = Math.PI * (1 - clamp(t.x, 0, 1)), c = Math.cos(a), s = Math.sin(a);
    needle.setAttribute("d", poly([P(-3 * s, YF + 0.4, HZ + 3 * c), P(36 * c, YF + 0.4, HZ + 36 * s), P(3 * s, YF + 0.4, HZ - 3 * c), P(-6 * c, YF + 0.4, HZ - 6 * s)]));
  }
  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);

  const L = P(-R, YF, HZ), Rr = P(R, YF, HZ), top = P(0, YF, HZ + R)[1], bot = P(0, 22, 0)[1];
  function set(v) {
    const on = v !== null;
    t.t = on ? v : REST;
    const band = Math.min(4, Math.floor(t.t * 5));
    bands.forEach((b, k) => b.classList.toggle("hi", k === band));
    read.textContent = on ? Math.round(300 + v * 550) + " pts" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const inside = sx > L[0] - 16 && sx < Rr[0] + 16 && sy > top - 20 && sy < bot + 10;
      set(inside ? clamp((sx - L[0]) / (Rr[0] - L[0]), 0, 1) : null);
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { t.k = 100 * v; t.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "creditscore",
  means: "A half-round score dial: the needle swings to where the pointer is across it, and the band it lands in lights.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[110, 150], [200, 120], [290, 140], null],
  mount,
});
