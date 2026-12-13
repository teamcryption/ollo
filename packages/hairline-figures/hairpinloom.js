/**
 * Hairpin loom: two tall round prongs standing between a foot bar and a top
 * bar, each bar drilled with a row of holes for the width, and a strip of
 * hairpin lace wound between the prongs: loops from prong to prong with a
 * column of knots down the middle. The pointer sets the width: the farther
 * from the middle across the loom, the wider the prongs stand, on a spring,
 * and the lace loops stretch with them. At rest the prongs stand at a middle
 * width, bright. The slider is the widest setting.
 *
 * The pattern: a continuous width read from a fixed plane through the loom.
 */
const {
  Cam, clamp, circ, facing, fit, open, poly, prism, proj, rings, ringAt, spring, stepS, unproj,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const BL = 40, ZB = 6, ZT = 92, PR = 2.2, REST = 26, LACE = [14, 62], STEP = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wmax = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-BL, -5, 0], [BL, 5, 0], [-BL, -5, ZT + 6], [BL, 5, ZT + 6]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // a bar: a rounded rail with a row of holes along its top
  function bar(z0, z1) {
    const [r, i] = rings(-BL, -5, BL, 5, 4, 1.2), el = solid(g);
    put(el, prism(P, front, r, i, z0, z1));
    let d = "";
    for (let x = -BL + 6; x <= BL - 6.1; x += 6) d += poly(ringAt(P, shift(circ(1.1, 10), x), z1));
    mk("path", { class: "nf lo", d }, el.g);
    return el;
  }
  const shift = (ring, x) => ring.map((s) => ({ ...s, u: s.u + x }));
  bar(0, ZB);

  const left = solid(g), lace = mk("path", { class: "nf" }, g), knots = [];
  const right = solid(g);
  bar(ZT, ZT + 6);
  for (let z = LACE[0]; z <= LACE[1]; z += STEP) knots.push(flatDot(g, C, 1.3, "dot m"));
  const pin = (el, x) => { const r = shift(circ(PR, 14), x), i = shift(circ(PR - 0.7, 14), x); put(el, prism(P, front, r, i, ZB, ZT)); };

  const s = spring(REST);
  let last = NaN;
  function draw(w) {
    if (w === last) return;
    last = w;
    const h = w / 2;
    pin(left, -h); pin(right, h);
    let d = "";
    let k = 0;
    for (let z = LACE[0]; z <= LACE[1]; z += STEP, k++) {
      const side = k % 2 ? 1 : -1, z1 = z + STEP;
      // a loop: from the middle out round one prong and back to the middle a row higher
      d += open([P(0, 0, z), P(side * h * 0.6, 2.5, z + 0.6), P(side * (h + PR), 1, z + 1.4), P(side * (h + PR + 0.4), -1.5, z + 2.2), P(side * h * 0.6, -2.5, z1 - 0.4), P(0, 0, z1)]);
      place(knots[k], P(0, 0, z));
    }
    lace.setAttribute("d", d);
  }

  const B = register(stage, (dt) => {
    const m = stepS(s, dt);
    draw(Math.round(s.x * 100) / 100);
    return m;
  });
  bag.add(B.unregister);
  left.sil.classList.add("hi"); right.sil.classList.add("hi");

  // the hit: the pointer on the plane through the loom's middle height, which never moves
  function hit([px, py]) {
    const [x, y] = unproj(C, px, py, (ZB + ZT) / 2);
    if (Math.abs(x) > BL + 12 || Math.abs(y) > 40) return null;
    return clamp(Math.abs(x) * 2, 12, wmax);
  }
  function set(w) {
    s.t = w === null ? REST : w;
    read.textContent = w === null ? "rest" : (w / 10).toFixed(1) + " cm";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { wmax = v; }, destroy: bag.dispose };
}

hairline({
  name: "hairpinloom",
  means: "A hairpin lace loom: the two prongs spread wider apart the farther the pointer is from the middle, and the lace loops stretch.",
  rules: [1, 3, 5, 8],
  range: [40, 60, 72],
  tour: [[214, 169], [243, 184], [269, 197], null],
  mount,
});
