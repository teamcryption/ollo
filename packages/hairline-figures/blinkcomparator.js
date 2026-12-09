/**
 * Blink comparator: a desk instrument with two photographic plates of the
 * same patch of sky laid side by side on its bed, and a shutter on a hinge
 * between them that covers one plate while the other is seen. The pointer
 * picks a plate: the shutter flips over the other one, and each flip is
 * counted. At rest the shutter leans half over the right plate and the left
 * plate is bright. The slider is the shutter's lean at rest.
 *
 * The pattern: one of two (a discrete choice on the 700ms clock); the hit is
 * on the plates' resting plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, facing, poly, prism, proj, rad, rings, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid, flatDot, place,
} = HL;

const BX = 50, BY = 24, BZ = 12, PX0 = 7, PX1 = 43, PY = 17, HZ = BZ + 3, L = 40, W = 19, OPEN = 72;
const STARS = [[0.2, 0.3], [0.55, 0.7], [0.8, 0.25], [0.35, 0.85], [0.7, 0.5]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let restA = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-BX, -BY, 0], [BX, BY, 0], [BX, -BY, 0], [-BX, BY, 0], [0, 0, HZ + L], [L, 0, HZ + 10], [-L, 0, HZ + 10]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-BX, -BY, BX, BY, 7, 2);
  put(solid(g), prism(P, front, br, bi, 0, BZ));

  // the two plates, a few stars each; one star has moved between them
  const plates = [-1, 1].map((s, k) => {
    const x0 = s < 0 ? -PX1 : PX0, x1 = s < 0 ? -PX0 : PX1;
    const [r, i] = rings(x0, -PY, x1, PY, 1.5, 0.8);
    const sd = solid(g);
    put(sd, prism(P, front, r, i, BZ, BZ + 1.2));
    STARS.forEach(([u, v], j) => {
      const d = flatDot(sd.g, C, 1.3, "dot off");
      const du = j === 2 && k === 1 ? 0.12 : 0;
      place(d, P(lerp(x0, x1, u + du), lerp(-PY, PY, v), BZ + 1.2));
    });
    return sd;
  });
  // the hinge post at the far end and the shutter on its pin
  const [hr, hi] = rings(-2.5, -PY - 5, 2.5, -PY - 1, 1.2, 0.6);
  put(solid(g), prism(P, front, hr, hi, BZ, HZ + 2));
  const shutter = mk("path", { class: "sil" }, g), edge = mk("path", { class: "nf lo" }, g);

  const ang = tween(restA * OPEN);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const s = Math.sin(rad(a)), c = Math.cos(rad(a));
    const q = (y, l) => P(l * s, y, HZ + l * c);
    const pts = [q(-W, 0), q(W, 0), q(W, L), q(-W, L)];
    shutter.setAttribute("d", poly(fillet(pts, [2, 2, 4, 4], 4)));
    edge.setAttribute("d", poly([q(-W + 3, 3), q(W - 3, 3), q(W - 3, L - 3), q(-W + 3, L - 3)]));
  }
  const B = register(stage, (_dt, now) => { draw(tval(ang, now)); return !tdone(ang, now); });
  bag.add(B.unregister);

  let act = -2, count = 0;
  function choose(a) {
    if (a === act) return;
    if (a >= 0 && act >= 0) count++;
    if (a >= 0 && act < 0) count = 1;
    act = a;
    tset(ang, a < 0 ? restA * OPEN : a === 0 ? OPEN : -OPEN, performance.now(), 0);
    plates.forEach((p, k) => p.sil.classList.toggle("hi", k === (a < 0 ? 0 : a)));
    read.textContent = a < 0 ? "rest" : `blink ${count}`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], BZ);
      choose(Math.abs(y) > BY + 6 || Math.abs(x) > BX + 6 ? -1 : x < 0 ? 0 : 1);
    },
    leave: () => choose(-1),
  }));
  bag.add(() => svg.replaceChildren());
  choose(-1);
  return { set: (v) => { restA = clamp(v, 0, 1); if (act < 0) { act = -2; choose(-1); } }, destroy: bag.dispose };
}
function lerp(a, b, t) { return a + (b - a) * t; }

hairline({
  name: "blinkcomparator",
  means: "A blink comparator: two sky plates side by side; the shutter flips over one so the other shows, and each flip is counted.",
  rules: [1, 4, 5, 8],
  range: [0, 0.45, 0.9],
  tour: [[160, 170], [244, 191], [150, 175], null],
  mount,
});
