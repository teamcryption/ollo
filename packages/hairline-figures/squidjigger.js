/**
 * Squid jigger: a boat-rail jigging machine. A rounded motor housing carries
 * an oval reel drum on its side; the line runs from the drum up to a roller
 * at the tip of an outrigger arm and hangs from it with a jig at its end. The
 * pointer is how far the line is wound: across the machine from left to right
 * the oval drum turns, the line thickens on it and the jig rises to the
 * roller. At rest the line is half out, the roller bright. The slider is how
 * quickly the drum follows (a stiffer or softer spring).
 *
 * The pattern: a continuous value on a spring; the hit is the pointer's screen
 * x over the machine's rest box, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const DZ = 22, DX0 = -10, DX1 = 13, RX = 4, RY = 44, RZ = 52, REST = 0.35;
const ring = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.05);
  fit(C, [[-32, -14, 0], [-10, 14, 0], [-32, 14, 0], [DX1, -12, DZ], [RX + 8, RY, RZ + 5], [RX, RY, RZ - 74]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-32, -14, -10, 14, 5, 1.5);
  const box = solid(g);
  put(box, prism(P, front, br, bi, 0, 36));
  mk("path", { class: "nf lo", d: seg(P(-10, -8, 8), P(-10, 8, 8)) + seg(P(-10, -8, 12), P(-10, 8, 12)) }, box.g);
  // the hub the drum turns on, then the drum, the outrigger arm and its roller
  const hub = mk("path", { class: "sil" }, g);
  hub.setAttribute("d", poly(hull(ring(20, (t) => P(-10, 3.5 * Math.cos(t), DZ + 3.5 * Math.sin(t))).concat(ring(20, (t) => P(DX0 + 1, 3.5 * Math.cos(t), DZ + 3.5 * Math.sin(t)))))));
  const drum = mk("path", { class: "sil" }, g), face = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "nf sil", d: seg(P(-21, 0, 36), P(-21, 10, 46)) + seg(P(-21, 10, 46), P(RX, RY, RZ)) }, g);
  const toRoller = mk("path", { class: "nf lo" }, g);
  const roll = (x) => ring(18, (t) => P(x, RY + 4 * Math.cos(t), RZ + 4 * Math.sin(t)));
  const roller = mk("path", { class: "sil" }, g);
  roller.setAttribute("d", poly(hull(roll(RX - 4).concat(roll(RX + 6)))));
  mk("path", { class: "nf lo", d: poly(roll(RX + 6)) }, g);
  const hang = mk("path", { class: "nf sil" }, g), jig = mk("path", { class: "sil" }, g);
  const beads = [0, 1, 2].map(() => flatDot(g, C, 1.2, "dot off"));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;
  function draw() {
    const w = clamp(sp.x, 0, 1);
    if (Math.abs(w - last) < 1e-4) return;
    last = w;
    const phi = w * Math.PI * 5, A = 11 + 2 * w, Bm = 5.5 + 2 * w;
    const oval = (x) => ring(28, (t) => {
      const a = A * Math.cos(t), b = Bm * Math.sin(t);
      return P(x, a * Math.cos(phi) - b * Math.sin(phi), DZ + a * Math.sin(phi) + b * Math.cos(phi));
    });
    const near = oval(DX1);
    drum.setAttribute("d", poly(hull(oval(DX0).concat(near))));
    const sp1 = (s) => P(DX1, s * A * Math.cos(phi), DZ + s * A * Math.sin(phi));
    face.setAttribute("d", poly(near) + seg(sp1(-0.8), sp1(0.8)) + poly(ring(12, (t) => P(DX1, 2 * Math.cos(t), DZ + 2 * Math.sin(t)))));
    const tz = DZ + Math.max(A, Bm) * 0.8;
    toRoller.setAttribute("d", seg(P(4, 0, tz), P(RX, RY, RZ + 4)));
    const L = lerp(70, 8, w), end = RZ - 4 - L;
    hang.setAttribute("d", seg(P(RX, RY + 4, RZ), P(RX, RY + 4, end)));
    jig.setAttribute("d", poly(hull(ring(12, (t) => P(RX + 1.6 * Math.cos(t), RY + 4 + 1.6 * Math.sin(t), end)).concat([P(RX, RY + 4, end - 9), P(RX, RY + 4, end + 1.5)]))));
    beads.forEach((b, i) => place(b, P(RX, RY + 4, end + (i + 1) * (L / 4))));
    read.textContent = over ? Math.round(lerp(70, 8, clamp(sp.t, 0, 1)) * 1.5) + " m" : "rest";

  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const xs = [[-32, 14, 0], [DX1, -12, DZ], [RX + 8, RY, RZ], [-10, -14, 36]].map((p) => P(...p)[0]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);

  function retarget(p) {
    over = !!p && p[0] > x0 - 20 && p[0] < x1 + 20 && p[1] > 20 && p[1] < 300;
    sp.t = over ? clamp((p[0] - x0) / (x1 - x0), 0, 1) : REST;
    roller.classList.toggle("hi", !over);
    drum.classList.toggle("hi", over);
    last = NaN; draw();
    B.wake();
  }
  bag.add(pointer(stage, { move: retarget, leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "squidjigger",
  means: "A squid jigger: across the machine the oval reel drum turns and winds the line in, lifting the jig to the roller.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 150], [240, 86], [280, 170], null],
  mount,
});
