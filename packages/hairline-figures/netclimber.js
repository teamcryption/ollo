/**
 * Net climber: a playground rope pyramid, a mast up the middle and a rope net
 * from its top to a square frame on the ground, tied in two rings. The pointer
 * pulls the net: every rope bows toward it, most at mid height, nothing at the
 * mast or the frame, on a spring, and the bow is clamped. At rest the net
 * hangs with a slight lean and the mast top is bright.
 * The slider is how far the net gives.
 *
 * The pattern: a continuous pull (terrain's spring) on a fixed ground hit.
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, circ, seg, open, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 50, H = 84, REST = [4, -3], MAXB = 13;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
// base points round the square, corners first in each side
const BASE = [];
for (const [ax, ay, bx, by] of [[-L, -L, L, -L], [L, -L, L, L], [L, L, -L, L], [-L, L, -L, -L]])
  for (let i = 0; i < 4; i++) BASE.push([ax + ((bx - ax) * i) / 4, ay + ((by - ay) * i) / 4]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let give = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-L - 5, -L - 5, -3], [L + 5, L + 5, -3], [L + 5, -L - 5, -3], [-L - 5, L + 5, -3], [0, 0, H + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-L - 5, -L - 5, L + 5, L + 5, 7, 2.2);
  put(solid(g), prism(P, front, fr, fi, -3, 0));
  const backLo = mk("path", { class: "nf lo" }, g), backSil = mk("path", { class: "nf sil" }, g);
  put(solid(g), prism(P, front, disc(0, 0, 2.4), null, 0, H + 4));
  const frontLo = mk("path", { class: "nf lo" }, g), frontSil = mk("path", { class: "nf sil" }, g), ringEl = mk("path", { class: "nf" }, g);
  const tip = mk("circle", { r: 3, class: "dot" }, g);
  const t0 = P(0, 0, H + 4);
  tip.setAttribute("cx", t0[0]); tip.setAttribute("cy", t0[1]);

  const bx = spring(REST[0]), by = spring(REST[1]);
  let lastK = "";
  const node = (b, f) => {
    const w = 4 * f * (1 - f);
    return P(b[0] * (1 - f) + bx.x * w, b[1] * (1 - f) + by.x * w, H * f);
  };
  function draw() {
    const key = bx.x.toFixed(2) + "," + by.x.toFixed(2);
    if (key === lastK) return;
    lastK = key;
    const d = { bl: "", bs: "", fl: "", fs: "", ring: "" };
    BASE.forEach((b, i) => {
      const back = b[0] + b[1] < 0 || (b[0] + b[1] === 0 && b[0] < 0), corner = i % 4 === 0;
      const line = open([0, 0.2, 0.4, 0.6, 0.8, 1].map((f) => node(b, f)));
      d[(back ? "b" : "f") + (corner ? "s" : "l")] += line;
      const n = BASE[(i + 1) % BASE.length];
      for (const f of [0.3, 0.6]) {
        const s = seg(node(b, f), node(n, f)), mb = (b[0] + n[0]) + (b[1] + n[1]) < 0;
        if (!mb && f === 0.3) d.ring += s; else d[mb ? "bl" : "fl"] += s;
      }
    });
    backLo.setAttribute("d", d.bl); backSil.setAttribute("d", d.bs);
    frontLo.setAttribute("d", d.fl); frontSil.setAttribute("d", d.fs); ringEl.setAttribute("d", d.ring);
  }
  const B = register(stage, (dt) => { const a = stepS(bx, dt), b = stepS(by, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function pull(w) {
    let x = REST[0], y = REST[1];
    if (w) {
      const r = Math.hypot(w[0], w[1]) || 1, m = clamp(r * 0.25, 0, MAXB) * give;
      x = (w[0] / r) * m; y = (w[1] / r) * m;
    }
    bx.t = x; by.t = y;
    ringEl.classList.toggle("hi", !!w);
    tip.setAttribute("class", w ? "dot m" : "dot");
    read.textContent = w ? `${Math.round(Math.hypot(x, y) * 2)} cm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const w = unproj(C, p[0], p[1], 0); pull(Math.hypot(w[0], w[1]) > L * 2.4 ? null : w); },
    leave: () => pull(null),
  }));
  bag.add(() => svg.replaceChildren());
  pull(null);
  draw();
  return { set: (v) => { give = v; }, destroy: bag.dispose };
}

hairline({
  name: "netclimber",
  means: "A rope net pyramid round a mast: the net bows toward the pointer, most at mid height, held at the mast and the frame.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[260, 200], [140, 200], [200, 250], null],
  mount,
});
