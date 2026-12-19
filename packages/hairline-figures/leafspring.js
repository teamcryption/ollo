/**
 * Leaf spring: a stack of four steel leaves, longest on top with a rolled eye
 * at each end, clamped at the middle by a U-bolt plate. The pointer presses on
 * the stack: the side under it bends down, most where the pointer is, held at
 * the clamp. At rest the stack keeps its camber and the clamp is bright.
 *
 * The pattern: two continuous values (springs on depth and place); the hit is
 * on a fixed plane through the stack, which never moves.
 */
const {
  Cam, clamp, fit, proj, unproj, poly, open, hull, spring, stepS,
  disposer, mk, pointer, register, solid, facing, prism, rings, put,
} = HL;

const LS = [80, 66, 52, 38], T = 3, W = 7, H = 24, CAM = 16, DMAX = 13;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-88, -W, H + CAM + 6], [88, W, H + CAM + 6], [0, W, H - 14], [-88, W, H], [88, -W, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const eyeF = solid(g);
  const leaves = LS.map(() => solid(g)).reverse();
  const plate = solid(g), legs = mk("path", { class: "nf sil" }, g), eyeN = solid(g);
  const d = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) }), px = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let key = "";

  const top = (x, i) => H - i * T + CAM * (x / 80) ** 2 - d.x * (x / 80) ** 2 * Math.exp(-(((x - px.x) / 55) ** 2));
  function leaf(i) {
    const L = LS[i], xs = Array.from({ length: 25 }, (_, j) => -L + (2 * L * j) / 24);
    const ft = xs.map((x) => P(x, -W, top(x, i))), nb = xs.map((x) => P(x, W, top(x, i) - T)).reverse();
    return { sil: poly(ft.concat([P(L, -W, top(L, i) - T)], nb, [P(-L, W, top(-L, i))])), crease: open(xs.map((x) => P(x, W, top(x, i)))) };
  }
  function eye(s) {
    const x0 = s * 84, z0 = top(s * 80, 0) - 1.5, rr = (y) => Array.from({ length: 20 }, (_, j) => { const a = (j / 20) * Math.PI * 2; return P(x0 + 5 * Math.cos(a), y, z0 + 5 * Math.sin(a)); });
    return { sil: poly(hull(rr(-W).concat(rr(W)))), crease: poly(Array.from({ length: 16 }, (_, j) => { const a = (j / 16) * Math.PI * 2; return P(x0 + 2 * Math.cos(a), W, z0 + 2 * Math.sin(a)); })) };
  }
  function draw() {
    const k = d.x.toFixed(3) + "," + px.x.toFixed(2);
    if (k === key) return;
    key = k;
    put(eyeF, eye(-1));
    leaves.forEach((s, j) => put(s, leaf(LS.length - 1 - j)));
    const zt = top(0, 0);
    put(plate, prism(P, front, ...rings(-9, -W - 3, 9, W + 3, 2.5, 1), zt, zt + 4));
    const zb = top(0, LS.length - 1) - T - 3;
    legs.setAttribute("d", [-6, 6].map((x) => open([P(x, W + 2, zt), P(x, W + 2, zb)])).join(""));
    put(eyeN, eye(1));
  }

  const B = register(stage, (dt) => { const a = stepS(d, dt), b = stepS(px, dt); draw(); return a || b; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    d.t = over === null ? 0 : DMAX * clamp(Math.abs(over) / 70, 0.25, 1);
    if (over !== null) px.t = over;
    leaves[LS.length - 1].sil.classList.toggle("hi", over !== null);
    plate.sil.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : Math.round(d.t * (over / 80) ** 2 * Math.exp(-(((over - px.t) / 55) ** 2)) * 4) + " mm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H + 6);
      over = Math.abs(x) < 92 && Math.abs(y) < 26 ? clamp(x, -80, 80) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { d.k = px.k = 100 * v; d.c = px.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "leafspring",
  means: "A leaf spring: the stack bends down on the side under the pointer, most where it presses, held at the clamp.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[260, 200], [140, 130], [230, 180], null],
  mount,
});
