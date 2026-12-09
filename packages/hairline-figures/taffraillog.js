/**
 * Taffrail log: the ship's speed log. A register clamped on a length of rail,
 * its dial on top, and a line trailing aft to a finned rotator. The pointer is
 * the ship's way through the water: the further aft along the line it is, the
 * faster the rotator spins and the dial's hand counts round. At rest the ship
 * lies still and the hand is bright. The slider is how quickly speed changes.
 *
 * The pattern: a spring on one speed, read by two motions; the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const RX = -62, ZD = 30, NOSE = 26, ZR = 8, V = [0.612, 0.612, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-72, -40, 0], [-52, 40, 0], [70, -12, 0], [70, 12, 0], [RX, 0, ZD], [-72, 40, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [rr, ri] = rings(-72, -40, -52, 40, 3, 1);
  put(solid(g), prism(P, front, rr, ri, 0, 10));
  const body = solid(g);
  put(body, prism(P, front, circ(14, 40).map((q) => ({ ...q, u: q.u + RX })), circ(12.6, 40).map((q) => ({ ...q, u: q.u + RX })), 10, ZD));
  let ticks = "";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    ticks += seg(P(RX + 8.5 * c, 8.5 * s, ZD), P(RX + 11 * c, 11 * s, ZD));
  }
  mk("path", { class: "nf lo", d: ticks }, g);
  const hand = mk("path", { class: "nf hi" }, g);
  const hub = flatDot(g, C, 1.4, "dot m");
  place(hub, P(RX, 0, ZD));
  // the spindle and the line, sagging aft to the rotator's nose
  mk("path", { class: "nf sil", d: seg(P(RX + 14, 0, 20), P(RX + 20, 0, 20)) }, g);
  const line = [];
  for (let i = 0; i <= 20; i++) { const t = i / 20; line.push(P(lerpN(RX + 20, NOSE, t), 0, lerpN(20, ZR, t) - 7 * Math.sin(Math.PI * t))); }
  mk("path", { class: "nf", d: open(line) }, g);
  const finsBack = mk("g", {}, g), rot = mk("path", { class: "sil" }, g), finsFront = mk("g", {}, g);
  const ringX = (x, r) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(x, r * Math.cos(t), ZR + r * Math.sin(t)); });
  rot.setAttribute("d", poly(hull([].concat(ringX(NOSE, 1.6), ringX(NOSE + 8, 6), ringX(NOSE + 24, 6), ringX(NOSE + 30, 3)))));
  const fins = [0, 1, 2].map(() => mk("path", {}, finsBack));
  const speed = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let phase = 0.5, dial = 0.9, last = "";

  function lerpN(a, b, t) { return a + (b - a) * t; }

  function draw() {
    const key = phase.toFixed(3) + dial.toFixed(3);
    if (key === last) return;
    last = key;
    hand.setAttribute("d", seg(P(RX, 0, ZD), P(RX + 10 * Math.cos(dial), 10 * Math.sin(dial), ZD)));
    fins.forEach((f, k) => {
      const a = phase + (k * 2 * Math.PI) / 3, c = Math.cos(a), s = Math.sin(a);
      const q = (x, r) => P(x, r * c, ZR + r * s);
      f.setAttribute("d", poly([q(NOSE + 22, 5), q(NOSE + 32, 13), q(NOSE + 37, 13), q(NOSE + 37, 2.5)]));
      (c * V[1] + s * V[2] > 0 ? finsFront : finsBack).append(f);
    });
  }

  const B = register(stage, (dt) => {
    const m = stepS(speed, dt), v = Math.max(0, speed.x);
    phase += v * dt * 0.9;
    dial += v * dt * 0.06;
    draw();
    return m || v > 0.05;
  });
  bag.add(B.unregister);

  function set(kn) {
    speed.t = kn ?? 0;
    read.textContent = kn == null ? "rest" : `${Math.round(kn)} kn`;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x < RX - 14 || x > 90 || Math.abs(y) > 50) return set(null);
      set(clamp(2 + ((x - RX) / (NOSE + 36 - RX)) * 18, 2, 20));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  draw();
  return {
    set: (v) => { speed.k = 100 * v; speed.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "taffraillog",
  means: "A taffrail log: the further aft the pointer, the faster the rotator spins on its line and the dial counts the knots.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 160], [276, 199], [303, 240], null],
  mount,
});
