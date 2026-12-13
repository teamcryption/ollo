/**
 * German wheel: the gymnast's wheel, two tall hoops joined by six rungs,
 * standing on a sprung floor. The pointer is where the wheel should roll to:
 * it rolls along the floor on a spring, turning by exactly the ground it
 * covers, and its near hoop is bright. At rest it stands a little back from
 * the taped mark, and the mark is bright. The read-out is how far it has
 * turned. The slider is how far it may roll.
 *
 * The pattern: a continuous roll (a spring on one position, read as an
 * angle); the hit is on the wheel's middle plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const R = 50, HW = 19, T = 3.2, X0 = -14, XM = 28, NR = 6, FX = 90, FY = 32;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[-FX, -FY, -4], [FX, FY, -4], [FX, -FY, -4], [-FX, FY, -4], [-XM * 1.3 - R, -HW, R], [XM * 1.3 + R, HW, R], [0, -HW, 2 * R], [0, HW, 2 * R]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-FX, -FY, FX, FY, 6, 2);
  put(solid(g), prism(P, front, fr, fi, -4, 0));
  const mark = flatDot(g, C, 2.4, "dot");
  place(mark, P(XM + 8, FY - 8, 0));
  const far = mk("path", { class: "sil" }, g), rungs = mk("path", { class: "nf sil" }, g), near = mk("path", { class: "sil" }, g);
  const xs = spring(X0);
  let xm = XM * value, over = null, last = NaN;

  const ring = (xc, r, y) => Array.from({ length: 72 }, (_, i) => { const t = (i / 72) * Math.PI * 2; return P(xc + r * Math.cos(t), y, R + r * Math.sin(t)); });
  const hoop = (xc, y) => poly(ring(xc, R, y)) + poly(ring(xc, R - T, y).reverse());

  function draw() {
    const xc = xs.x;
    if (Math.abs(xc - last) < 1e-3) return;
    last = xc;
    far.setAttribute("d", hoop(xc, -HW));
    near.setAttribute("d", hoop(xc, HW));
    const a0 = 0.35 - xc / R, r = R - T / 2;
    let d = "";
    for (let k = 0; k < NR; k++) {
      const a = a0 + (k / NR) * Math.PI * 2, x = xc + r * Math.cos(a), z = R + r * Math.sin(a);
      d += seg(P(x, -HW, z), P(x, HW, z));
    }
    rungs.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(xs, dt); draw(); return m; });
  bag.add(B.unregister);

  const h0 = P(0, 0, R), ex = P(1, 0, R), ez = P(0, 0, R + 1);
  const ax = ex[0] - h0[0], ay = ex[1] - h0[1], bx = ez[0] - h0[0], by = ez[1] - h0[1], det = ax * by - ay * bx;

  function retarget() {
    xs.t = over ? clamp(over[0], -xm, xm) : X0;
    near.classList.toggle("hi", !!over);
    mark.setAttribute("class", over ? "dot off" : "dot");
    read.textContent = over ? String(Math.round((xs.t / R) * 180 / Math.PI)).replace("-", "−") + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const dx = p[0] - h0[0], dy = p[1] - h0[1], u = (dx * by - dy * bx) / det, v = (ax * dy - ay * dx) / det;
      over = Math.abs(u) < FX + 14 && Math.abs(v) < R + 24 ? [u, v] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { xm = XM * v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "germanwheel",
  means: "A German wheel on a sprung floor: it rolls toward the pointer, turning by exactly the ground it covers.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.3],
  tour: [[99, 86], [221, 134], [301, 186], null],
  mount,
});
