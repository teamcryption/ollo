/**
 * Stereo camera: a wide body with a release button on top, a pleated
 * bellows and a lens board carrying two lenses side by side. The pointer's
 * place along the camera draws the lens board out on a spring, and the
 * release dips as the shutter fires. At rest the board stands a little out
 * and the near lens is bright. The slider is how far the board can travel.
 *
 * The pattern: a continuous aim (one spring); the hit is a fixed plane.
 */
const { Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, circ, spring, stepS, tdone, tset, tval, tween, unproj, disposer, mk, pointer, put, register, solid } = HL;

const BX = 22, Y1 = 64, Z1 = 34, LZ = 17, LR = 6.5, LYS = [18, 46], REST = 10, MIN = 4;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.85);
  fit(C, [[0, 0, 0], [0, Y1, 0], [BX + 40, Y1, 0], [BX + 40, 0, Z1], [0, 0, Z1 + 3], [BX + 40, Y1, LZ - LR]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const fx = (x, y, z, r, n = 28) => Array.from({ length: n }, (_, k) => { const a = (k / n) * Math.PI * 2; return P(x, y + r * Math.cos(a), z + r * Math.sin(a)); });

  const [br, bi] = rings(0, 0, BX, Y1, 3, 1.3);
  put(solid(g), prism(P, front, br, bi, 0, Z1));
  const btn = solid(g);
  const bel = solid(g);
  const pleats = mk("path", { class: "nf lo" }, bel.g);
  const board = solid(g);
  const lenses = LYS.map(() => { const s = solid(g); s.glass = mk("path", { class: "nf lo" }, s.g); return s; });

  // the bellows: a hull from the body's face to the board, its pleats on the faces we see
  const sec = (x, t) => [lerp(5, 7, t), lerp(Y1 - 5, Y1 - 7, t), lerp(4, 6, t), lerp(Z1 - 4, Z1 - 6, t)];
  let le = NaN, lb = NaN;
  function draw(e, b) {
    if (b !== lb) { lb = b; put(btn, prism(P, front, disc(8, 50, 3), disc(8, 50, 2), Z1, Z1 + b)); }
    if (e === le) return;
    le = e;
    const box = (x, [y0, y1, z0, z1]) => [P(x, y0, z0), P(x, y1, z0), P(x, y1, z1), P(x, y0, z1)];
    bel.sil.setAttribute("d", poly(hull(box(BX, sec(BX, 0)).concat(box(BX + e, sec(BX + e, 1))))));
    let d = "";
    for (let k = 1; k < 4; k++) {
      const t = k / 4, x = BX + e * t, [y0, y1, z0, z1] = sec(x, t);
      d += open([P(x, y0, z1), P(x, y1, z1), P(x, y1, z0)]);
    }
    pleats.setAttribute("d", d);
    const [r, i] = rings(BX + e, 2, BX + e + 3, Y1 - 2, 1.4, 0.6);
    put(board, prism(P, front, r, i, 2, Z1 - 2));
    const x0 = BX + e + 3;
    lenses.forEach((s, k) => {
      put(s, { sil: poly(hull(fx(x0, LYS[k], LZ, LR).concat(fx(x0 + 6, LYS[k], LZ, LR)))), crease: poly(fx(x0 + 6, LYS[k], LZ, LR - 1.2)) });
      s.glass.setAttribute("d", poly(fx(x0 + 6, LYS[k], LZ, 3)));
    });
  }

  const e = spring(REST), b = tween(3);
  draw(REST, 3);
  const B = register(stage, (dt, now) => { const m = stepS(e, dt); draw(e.x, tval(b, now)); return m || !tdone(b, now); });
  bag.add(B.unregister);

  let act = null;
  function setActive(t) {
    if (t === act) return;
    act = t;
    e.t = t === null ? REST : t;
    tset(b, t === null ? 3 : 1, performance.now(), 0);
    lenses[1].sil.classList.toggle("hi", t === null);
    board.sil.classList.toggle("hi", t !== null);
    read.textContent = t === null ? "rest" : Math.round(t * 2) + " mm";
    B.wake();
  }
  setActive(null);
  // the hit: the pointer on the plane through the lens axes, fixed; nearer the front, farther out
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, LZ);
      if (x < -8 || x > BX + 50 || y < -8 || y > Y1 + 8) return setActive(null);
      setActive(Math.round(lerp(MIN, max, clamp(x / (BX + 36), 0, 1))));
    },
    leave: () => setActive(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "stereocamera",
  means: "A stereo camera: the pointer's place along it draws the twin-lens board out on its bellows while the release dips to fire.",
  rules: [1, 3, 5, 8],
  range: [14, 24, 32],
  tour: [[150, 145], [218, 179], [254, 197], null],
  mount,
});
