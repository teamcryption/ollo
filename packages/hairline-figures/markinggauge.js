/**
 * Marking gauge: a square beam through a fence block, a thumbscrew on the
 * fence and a scribing pin under the beam's end. The pointer sets the
 * distance: the fence slides along the beam to sit under it, and a dashed
 * guide on the bench shows the gap from fence to pin. At rest the fence sits
 * part way down the beam and the thumbscrew is bright. The slider is how quickly the
 * fence follows (a stiffer or softer spring).
 *
 * The pattern: a continuous slide (terrain's spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -52, X1 = 46, BW = 3.2, BZ0 = 10, BZ1 = 16.4, FT = 9, FY = 15, FZ = 26, PIN = 42;
const LO = -38, HI = 24, REST = -10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.25);
  fit(C, [[X0, -FY, 0], [X1, FY, 0], [X0, FY, 0], [X1, -FY, 0], [LO, -FY, FZ + 4], [X1, 0, BZ1]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const guide = mk("path", { class: "nf dash" }, g);
  const far = solid(g), fence = solid(g), stem = solid(g), knob = solid(g), pin = solid(g), near = solid(g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  const beam = (s, a, b) => { const [r, i] = rings(a, -BW, b, BW, 1, 0.5); put(s, prism(P, front, r, i, BZ0, BZ1)); };
  const disc = (x, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x }));
  put(pin, prism(P, front, disc(PIN, 0.9, 12), null, 3, BZ0));

  function draw() {
    const fx = sp.x;
    if (Math.abs(fx - drawn) < 1e-3) return;
    drawn = fx;
    beam(far, X0, fx + 1);
    const [fr, fi] = rings(fx, -FY, fx + FT, FY, 2.6, 1.1);
    put(fence, prism(P, front, fr, fi, 0, FZ));
    put(stem, prism(P, front, disc(fx + FT / 2, 1.2, 12), null, FZ, FZ + 2));
    put(knob, prism(P, front, disc(fx + FT / 2, 3.6), disc(fx + FT / 2, 2.8), FZ + 2, FZ + 4.4));
    beam(near, fx + FT - 1, X1);
    guide.setAttribute("d", seg(P(fx + FT, 0, 0), P(PIN, 0, 0)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over === null ? REST : over;
    fence.sil.classList.toggle("hi", over !== null);
    knob.sil.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : Math.round(PIN - over - FT) + " mm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(y) > 42 || x < X0 - 20 || x > X1 + 20 ? null : clamp(x - FT / 2, LO, HI);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "markinggauge",
  means: "A marking gauge: the fence slides along the beam under the pointer, setting its distance from the scribing pin.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[120, 110], [207, 132], [290, 200], null],
  mount,
});
