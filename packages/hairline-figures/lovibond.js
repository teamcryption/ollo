/**
 * Lovibond comparator: a flat case with a colour disc lying in its top and
 * two sample tubes standing in their holes beside it. The disc carries nine
 * glass standards round its rim; it turns on its own spring so its index
 * points at the pointer, and the read-out gives the standard it reaches. At
 * rest the disc is left part-way round, its index bright. The slider is how
 * quickly the disc follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (officechairs' spring on an angle); the hit is
 * on the case's top plane, which never moves.
 */
const {
  Cam, circ, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const BX = 74, BY = 40, BZ = 14, DX = 24, DY = 20, DR = 17, REST = 0.9;
const STD = ["0.0", "0.1", "0.2", "0.4", "0.6", "0.8", "1.0", "1.5", "2.0"];
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.95);
  fit(C, [[0, 0, 0], [BX, BY, 0], [BX, 0, 0], [0, BY, 0], [58, 12, 46], [58, 28, 46]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [cr, ci] = rings(0, 0, BX, BY, 6, 2);
  put(solid(g), prism(P, front, cr, ci, 0, BZ));
  // the viewing window on the case's front edge, under the disc's rim
  mk("path", { class: "nf lo", d: seg(P(DX - 8, BY, BZ - 4), P(DX + 8, BY, BZ - 4)) + seg(P(DX - 8, BY, BZ - 9), P(DX + 8, BY, BZ - 9)) }, g);
  put(solid(g), prism(P, front, disc(DX, DY, DR, 64), disc(DX, DY, DR - 1.6, 64), BZ, BZ + 2.2));
  put(solid(g), prism(P, front, disc(DX, DY, 3, 20), null, BZ + 2.2, BZ + 3.6));
  const dots = [];
  for (let i = 0; i < 9; i++) dots.push(flatDot(g, C, 1.5, "dot off"));
  const idx = mk("path", { class: "nf" }, g);
  // the two tubes, far one first
  for (const ty of [12, 28]) {
    put(solid(g), prism(P, front, disc(58, ty, 6, 32), disc(58, ty, 5, 32), BZ, BZ + 1.4));
    put(solid(g), prism(P, front, disc(58, ty, 4, 28), disc(58, ty, 3.2, 28), BZ + 1.4, 46));
    mk("path", { class: "nf lo", d: seg(P(58 - 2.8, ty + 2.8, 30), P(58 + 2.8, ty - 2.8, 30)) }, g);
  }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    for (let i = 0; i < 9; i++) {
      const a = sp.x + Math.PI + (i - 4) * 0.42;
      place(dots[i], P(DX + 11.5 * Math.cos(a), DY + 11.5 * Math.sin(a), BZ + 2.3));
    }
    idx.setAttribute("d", seg(P(DX + 4 * Math.cos(sp.x), DY + 4 * Math.sin(sp.x), BZ + 2.3), P(DX + (DR - 2) * Math.cos(sp.x), DY + (DR - 2) * Math.sin(sp.x), BZ + 2.3)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(w) {
    let a = REST;
    if (w) a = Math.atan2(w[1] - DY, w[0] - DX);
    sp.t = sp.t + wrap(a - sp.t);
    idx.classList.toggle("hi", true);
    if (w) {
      const turn = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      read.textContent = STD[Math.min(8, Math.floor((turn / (Math.PI * 2)) * 9))] + " mg/l";
    } else read.textContent = "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], BZ), d = Math.hypot(x - DX, y - DY);
      aim(d > 5 && d < 90 ? [x, y] : null);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "lovibond",
  means: "A Lovibond comparator: its colour disc turns so the index points at the pointer, and the read-out gives the standard.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[223, 138], [150, 180], [240, 240], null],
  mount,
});
