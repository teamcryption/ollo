/**
 * Job backer: a bookbinder's backing press, a book block clamped spine up
 * between two jaws on a bed, its spine rounded into shoulders, and a backing
 * roller on two arms pivoting on the jaw tops, with a handle on the near arm.
 * The pointer's side of the spine is where the roller rocks to: the arms swing
 * on a spring and the roller rolls over the spine toward it. At rest the
 * roller leans to the far side and the spine is bright. The slider is the
 * spring's stiffness.
 *
 * The pattern: a continuous angle (spotlights' spring); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 26, JX = 30, AX = 35, ZJ = 30, R = 21, RR = 5, MAX = 38, REST = -20;

function cap(a, b, r) {
  const pts = [];
  for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r; pts.push([a[0] + c, a[1] + s], [b[0] + c, b[1] + s]); }
  return poly(hull(pts));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-40, -24, 0], [40, 24, 0], [-40, 24, 0], [40, -24, 0], [0, 0, ZJ + R + RR + 14], [AX, 18, ZJ + 26], [-AX, -18, ZJ + 26]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [bd, bdi] = rings(-40, -24, 40, 24, 4, 1.2);
  put(solid(g), prism(P, front, bd, bdi, 0, 8));
  const [fj, fji] = rings(-JX, -17, JX, -4.5, 2.5, 1);
  put(solid(g), prism(P, front, fj, fji, 8, ZJ));
  const farArm = mk("path", { class: "sil" }, g);
  // the book: a spine-up profile with backed shoulders, given its length along x
  const prof = fillet([[-4, ZJ - 6], [4, ZJ - 6], [4, ZJ + 8], [6.5, ZJ + 10.5], [0, ZJ + 14], [-6.5, ZJ + 10.5], [-4, ZJ + 8]], [0, 0, 1, 1.5, 6, 1.5, 1], 4);
  const near = prof.map(([y, z]) => P(BX, y, z)), far = prof.map(([y, z]) => P(-BX, y, z));
  const book = solid(g);
  put(book, { sil: poly(hull(near.concat(far))), crease: open(prof.filter(([, z]) => z > ZJ + 8.5).map(([y, z]) => P(BX - 1.2, y, z))) });
  const [nj, nji] = rings(-JX, 4.5, JX, 17, 2.5, 1);
  put(solid(g), prism(P, front, nj, nji, 8, ZJ));
  const roller = solid(g), endFace = mk("path", { class: "nf lo" }, roller.g);
  const nearArm = mk("path", { class: "sil" }, g), pin = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let over = null, last = NaN;

  const disc = (x, cy, cz, r) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(x, cy + r * Math.cos(t), cz + r * Math.sin(t)); });
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const a = rad(deg), cy = R * Math.sin(a), cz = ZJ + R * Math.cos(a);
    const e0 = disc(-BX - 3, cy, cz, RR), e1 = disc(BX + 3, cy, cz, RR);
    put(roller, { sil: poly(hull(e0.concat(e1))), crease: "" });
    endFace.setAttribute("d", poly(disc(BX + 3, cy, cz, RR - 1.6)));
    farArm.setAttribute("d", cap(P(-AX, 0, ZJ - 2), P(-AX, cy, cz), 1.6 * C.S));
    const hx = (R + 13) / R;
    nearArm.setAttribute("d", cap(P(AX, 0, ZJ - 2), P(AX, cy * hx, ZJ + (cz - ZJ) * hx), 1.6 * C.S));
    const pv = P(AX, cy, cz), r = 1.1 * C.S;
    pin.setAttribute("d", poly(Array.from({ length: 12 }, (_, i) => [pv[0] + r * Math.cos(i * Math.PI / 6), pv[1] + r * Math.sin(i * Math.PI / 6)])));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over ?? REST;
    book.sil.classList.toggle("hi", over === null);
    roller.sil.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : Math.round(over) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(x) > 50 || Math.abs(y) > 44 ? null : clamp(y / 26, -1, 1) * MAX;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  retarget();
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "jobbacker",
  means: "A job backer: the backing roller swings on its arms over the book's spine toward the pointer's side.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[246, 201], [205, 222], [160, 244], null],
  mount,
});
