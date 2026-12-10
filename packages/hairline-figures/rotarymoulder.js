/**
 * Rotary moulder: a biscuit machine, a cabinet with an engraved roll held
 * between two cheeks at the back of its top and a belt running forward from
 * under the roll. The pointer turns the roll by how far across the machine
 * it is: the cavities come round, and rows of biscuits drop onto the belt
 * and ride forward. At rest two rows are out and the roll is bright. The
 * slider is how many rows a full turn drops.
 *
 * The pattern: one continuous value; the pick is the pointer's x against the
 * cabinet's resting corners on screen, which never move.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 56, D = 64, H = 22, RR = 10, AY = 10, AZ = H + RR + 1, REST = 0.4, COLS = [16, 28, 40];
const VX = 0.612, VY = 0.612, VZ = 0.5;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let rows = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [0, 0, AZ + RR + 3], [W, AY, AZ + RR + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };
  const loop = (x) => { const pts = []; for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; pts.push(P(x, AY + RR * Math.cos(a), AZ + RR * Math.sin(a))); } return pts; };

  // cabinet, far cheek, the roll, near cheek, the belt, the biscuits
  block(0, 0, W, D, 5, 1.6, 0, H);
  block(1, 1, 5, 19, 2, 0.8, H, AZ + RR + 3);
  const roll = mk("path", { class: "sil hi", d: poly(hull(loop(6).concat(loop(W - 6)))) }, g);
  const cav = mk("path", { class: "nf lo" }, g);
  block(W - 5, 1, W - 1, 19, 2, 0.8, H, AZ + RR + 3);
  block(4, 22, W - 4, D - 2, 3, 1.2, H, H + 2.5);
  const bg = mk("g", {}, g);
  void roll;

  const sp = spring(REST, { eps: 0.002 });
  let drawn = NaN;
  function draw() {
    if (sp.x === drawn) return;
    drawn = sp.x;
    const f = clamp(sp.x, 0, 1), th = -f * Math.PI * 2;
    let d = "";
    for (let r = 0; r < 6; r++) {
      const a = th + (r / 6) * Math.PI * 2;
      if (Math.cos(a) * VY + Math.sin(a) * VZ < 0.25) continue;
      for (const xc of COLS) {
        const pts = [];
        for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2, b = a + 0.2 * Math.sin(t); pts.push(P(xc + 4 * Math.cos(t), AY + RR * Math.cos(b), AZ + RR * Math.sin(b))); }
        d += poly(pts);
      }
    }
    cav.setAttribute("d", d);
    bg.replaceChildren();
    const out = f * rows, pitch = 32 / rows;
    for (let j = Math.floor(out) - 1; j >= 0; j--) {
      const y = 27 + (out - j - 1) * pitch;
      for (const xc of COLS) put(solid(bg), prism(P, front, disc(xc, y, 3.4), disc(xc, y, 2.4), H + 2.5, H + 4));
    }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  /** How far across the machine the pointer is, against its resting corners on screen. */
  const xL = P(0, D, 0)[0], xR = P(W, 0, 0)[0], yT = P(0, 0, AZ + RR + 3)[1] - 10, yB = P(W, D, 0)[1] + 10;
  let over = null;
  function retarget() {
    sp.t = over === null ? REST : over;
    read.textContent = over === null ? "rest" : Math.floor(over * rows) * COLS.length + " pcs";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { over = sx > xL - 10 && sx < xR + 10 && sy > yT && sy < yB ? clamp((sx - xL) / (xR - xL), 0, 1) : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { rows = v; drawn = NaN; draw(); if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "rotarymoulder",
  means: "A rotary biscuit moulder: the pointer turns the engraved roll and rows of biscuits drop onto the belt and ride forward.",
  rules: [1, 3, 5, 8],
  range: [3, 5, 6],
  tour: [[130, 190], [200, 180], [261, 113], null],
  mount,
});
