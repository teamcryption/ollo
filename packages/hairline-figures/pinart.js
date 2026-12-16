/**
 * Pin art: a square frame holding a field of nine by nine pins, each a thin
 * rod with a round head. The pointer pushes from below: the pins over it rise
 * into a bump that falls off with distance, and the tallest pin is bright.
 * At rest the field holds the print of two fingertips, one deeper and bright.
 * The slider is how far the pins can rise.
 *
 * The pattern: a continuous field (terrain's spring per pin, a falloff with a
 * floor); the hit is on the frame's top plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, prism, proj, rings, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const N = 9, SP = 8.4, W = 44, BASE = 3, TALL = 28, RP = 1.5;
const pos = (i) => (i - (N - 1) / 2) * SP;
const gauss = (d, r) => Math.exp(-(d * d) / (2 * r * r));
const fall = (d) => { const g = gauss(d, 16); return g > 0.31 ? g : Math.max(0.09, g); };
const REST = (x, y) => 0.75 * gauss(Math.hypot(x + 12, y - 8), 9) + 0.45 * gauss(Math.hypot(x - 13, y + 10), 8) + 0.06;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-W, -W, -7], [W, W, -7], [W, -W, -7], [-W, W, -7], [-W + 6, -W + 6, BASE + TALL * 1.4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-W, -W, W, W, 4, 1.8);
  put(solid(g), prism(P, front, fr, fi, -7, 0));
  const disc = (x, y, r, n) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const pins = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) pins.push({ x: pos(i), y: pos(j) });
  pins.sort((a, b) => a.x + a.y - (b.x + b.y));
  let best = null;
  for (const p of pins) {
    p.rest = REST(p.x, p.y);
    p.sp = spring(p.rest);
    p.el = solid(g);
    p.head = flatDot(g, C, RP * 0.6, "dot off");
    p.ring = disc(p.x, p.y, RP, 12);
    p.inner = disc(p.x, p.y, RP - 0.5, 12);
    p.drawn = NaN;
    if (!best || p.rest > best.rest) best = p;
  }
  const restTop = best;
  let lit = null;

  function draw(p) {
    if (Math.abs(p.sp.x - p.drawn) < 1e-3) return;
    p.drawn = p.sp.x;
    const h = BASE + TALL * value * p.sp.x;
    put(p.el, prism(P, front, p.ring, p.inner, 0, h));
    place(p.head, P(p.x, p.y, h));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const p of pins) { if (stepS(p.sp, dt)) m = true; draw(p); }
    return m;
  });
  bag.add(B.unregister);

  function light(p) {
    if (lit === p) return;
    if (lit) { lit.el.sil.classList.remove("hi"); lit.head.setAttribute("class", "dot off"); }
    lit = p;
    lit.el.sil.classList.add("hi"); lit.head.setAttribute("class", "dot");
  }

  function retarget(over) {
    let top = restTop;
    for (const p of pins) p.sp.t = over ? fall(Math.hypot(p.x - over[0], p.y - over[1])) : p.rest;
    if (over) { top = pins[0]; for (const p of pins) if (p.sp.t > top.sp.t) top = p; }
    light(top);
    read.textContent = over ? `${Math.round(BASE + TALL * value * top.sp.t)} mm` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      retarget(Math.abs(x) > W + 8 || Math.abs(y) > W + 8 ? null : [clamp(x, -W, W), clamp(y, -W, W)]);
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { value = v; for (const p of pins) p.drawn = NaN; B.wake(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "pinart",
  means: "Pin art: a frame of pins; the pins over the pointer rise into a bump that falls off with distance, the tallest bright.",
  rules: [1, 2, 3, 5],
  range: [0.5, 1, 1.4],
  tour: [[200, 187], [150, 170], [250, 210], null],
  mount,
});
