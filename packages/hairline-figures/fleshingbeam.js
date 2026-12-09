/**
 * Fleshing beam: a long rounded beam on two trestle legs, a hide draped over
 * its top, and a two-handled fleshing knife lying across the hide. The pointer
 * is where the stroke goes: the knife slides along the beam toward it on a
 * spring. At rest the knife waits near the head of the hide, bright. The
 * slider is how quickly the knife follows (a stiffer or softer spring).
 *
 * The pattern: a continuous slide (terrain's spring, on one position); the hit
 * is on the beam's top plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 130, BZ0 = 22, BZ1 = 30, HZ = 31.4, X0 = 30, X1 = 104, REST = 46;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[0, -30, 0], [L, 30, 0], [L, -30, 0], [0, 30, 0], [L / 2, 0, HZ + 8]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the trestle legs: a splayed pair under each end, far to near
  for (const x of [12, L - 12]) {
    for (const y of [-11, 11]) put(solid(g), prism(P, front, disc(x, y, 2.6), null, 0, BZ0 + 1));
    const [r, i] = rings(x - 3, -13, x + 3, 13, 2, 0.8);
    put(solid(g), prism(P, front, r, i, BZ0 - 6, BZ0 - 2));
  }
  // the beam
  const [br, bi] = rings(0, -9, L, 9, 8, 2);
  put(solid(g), prism(P, front, br, bi, BZ0, BZ1));
  // the hide: a thin plate draped wider than the beam, its edge a second line
  const [hr, hi] = rings(X0 - 10, -15, X1 + 12, 15, 7, 1.4);
  put(solid(g), prism(P, front, hr, hi, BZ1 - 3.5, HZ));
  // the knife: far handle, blade, near handle
  const knife = mk("g", {}, g);
  const hFar = solid(knife), blade = solid(knife), hNear = solid(knife);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const x = sp.x;
    if (Math.abs(x - drawn) < 1e-3) return;
    drawn = x;
    const [fr, fi] = rings(x - 2.4, -30, x + 2.4, -19, 2.2, 0.8);
    put(hFar, prism(P, front, fr, fi, HZ + 3, HZ + 7.5));
    const [kr, ki] = rings(x - 1.4, -21, x + 1.4, 21, 1.2, 0.5);
    put(blade, prism(P, front, kr, ki, HZ, HZ + 6));
    const [nr, ni] = rings(x - 2.4, 19, x + 2.4, 30, 2.2, 0.8);
    put(hNear, prism(P, front, nr, ni, HZ + 3, HZ + 7.5));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over === null ? REST : over;
    blade.sil.classList.add("hi");
    hNear.sil.classList.toggle("hi", over !== null);
    hFar.sil.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : Math.round(over - X0 + 10) + " cm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], HZ);
      over = Math.abs(y) > 46 || x < -20 || x > L + 20 ? null : clamp(x, X0, X1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "fleshingbeam",
  means: "A fleshing beam with a hide over it: the two-handled knife slides along the beam toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[176, 96], [224, 121], [258, 140], null],
  mount,
});
