/**
 * Daguerreotype: a sliding-box camera, a front box with its brass lens tube
 * and a rear box that slides in and out of it to focus. The pointer's place
 * along the camera draws the rear box out on a spring: farther back, longer
 * focus. At rest the rear box stands a little out and the lens is bright.
 * The slider is how far the rear box can draw out.
 *
 * The pattern: a continuous aim (one spring); the hit is a fixed plane.
 */
const { Cam, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, spring, stepS, unproj, disposer, mk, pointer, put, register, solid } = HL;

const L = 44, Y1 = 32, Z1 = 30, LY = 16, LZ = 15, LR = 7.5, LX1 = L + 12, REST = 12, MIN = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 3.2);
  fit(C, [[-40, 0, 0], [-40, Y1, Z1], [LX1, Y1, 0], [LX1, 0, Z1], [-40, 0, Z1], [LX1, LY + LR, LZ - LR]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the rear box: painted first, it slides out of the front box toward the far end
  const rear = solid(g);
  let last = NaN;
  function draw(e) {
    if (e === last) return;
    last = e;
    const [r, i] = rings(-e, 2, L - e, Y1 - 2, 2.5, 1.2);
    put(rear, prism(P, front, r, i, 1.6, Z1 - 1.6));
  }
  // the front box
  const [fr, fi] = rings(0, 0, L, Y1, 3, 1.4);
  put(solid(g), prism(P, front, fr, fi, 0, Z1));
  // the lens tube on the near end: a cylinder along x
  const disc = (x, r, n = 30) => { const o = []; for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; o.push(P(x, LY + r * Math.cos(a), LZ + r * Math.sin(a))); } return o; };
  const plate = solid(g);
  put(plate, { sil: poly(hull(disc(L, LR + 3).concat(disc(L + 2, LR + 3)))), crease: poly(disc(L + 2, LR + 2)) });
  const lens = solid(g);
  put(lens, { sil: poly(hull(disc(L + 2, LR).concat(disc(LX1, LR)))), crease: poly(disc(LX1, LR - 1.2)) });
  mk("path", { class: "nf lo", d: poly(disc(LX1, LR - 3.5)) }, lens.g);

  const e = spring(REST);
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(e, dt); draw(e.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the plane through the lens axis, fixed
  let act = null;
  function setActive(t) {
    if (t === act) return;
    act = t;
    e.t = t === null ? REST : t;
    lens.sil.classList.toggle("hi", t === null);
    rear.sil.classList.toggle("hi", t !== null);
    read.textContent = t === null ? "rest" : Math.round(t * 2) + " mm";
    B.wake();
  }
  setActive(null);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, LZ);
      if (x < -48 || x > LX1 + 6 || y < -10 || y > Y1 + 10) return setActive(null);
      setActive(Math.round(lerp(max, MIN, clamp((x + 36) / (LX1 + 30), 0, 1))));
    },
    leave: () => setActive(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "daguerreotype",
  means: "A sliding-box camera: the pointer's place along it draws the rear box out of the front box to focus, farther back, farther out.",
  rules: [1, 3, 5, 8],
  range: [16, 28, 38],
  tour: [[290, 205], [210, 150], [137, 100], null],
  mount,
});
