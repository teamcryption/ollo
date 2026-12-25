/**
 * Locked files: a lateral filing cabinet, three wide drawers with pulls, and a
 * steel locking bar down the right of their fronts, held by a padlock at the
 * top. The pointer is the key: moving it right across the cabinet drops the
 * padlock to the floor, then the bar swings off the drawers on its corner
 * hinge. At rest it is locked, the padlock bright. The slider is how far the
 * bar may swing.
 *
 * The pattern: one continuous spring (where the pointer is across the cabinet),
 * read on the screen's x, which never moves; the bar is a prism on a turned ring.
 */
const {
  Cam, clamp, fit, facing, lerp, open, prism, proj, rings, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 24, D = 13, H = 70, BT = 1.4;
const DR = [[48, 67], [26, 45], [4, 23]];
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-W, -D, 0], [W, D, 0], [-W, -D, H], [W, D, H], [W + 7, D + 8, 0], [-W, D + 4, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the cabinet, a plinth line, the drawers and their pulls
  const [cr, ci] = rings(-W, -D, W, D, 3, 1.6);
  put(solid(g), prism(P, front, cr, ci, 0, H));
  mk("path", { class: "nf lo", d: open([P(-W + 1, D, 2.4), P(W, D, 2.4), P(W, -D + 1, 2.4)]) }, g);
  const FY = D + BT;
  for (const [z0, z1] of DR) {
    put(solid(g), prism(P, front, rings(-W + 2, D, W - 2, FY, 0.6, 0.3)[0], null, z0, z1));
    put(solid(g), prism(P, front, rings(-7, FY, 7, FY + 1.3, 0.5, 0.2)[0], null, z1 - 6, z1 - 4.4));
  }
  // the staple on the cabinet's top edge that the padlock passes through
  const SX = W - 7;
  mk("path", { class: "nf", d: open([P(SX - 1.3, D - 2, H), P(SX - 1.3, D + 0.6, H + 2.6), P(SX + 1.3, D + 0.6, H + 2.6), P(SX + 1.3, D - 2, H)]) }, g);

  // the locking bar, hinged at the right front corner
  const HX = W - 0.5, HY = FY;
  const barRing = rrect(-13, 0, 0, 2, 0.8, 4);
  const bar = solid(g);
  const hinge = solid(g);
  put(hinge, prism(P, front, rings(HX - 1.2, HY - 1.2, HX + 1.2, HY + 1.2, 1.1, 0.4)[0], null, 2, H - 2));
  const lock = solid(g), shackle = mk("path", { class: "nf" }, g);

  const s = spring(0);
  let maxA = clamp(100 * value, 40, 140), drawn = NaN, over = false;
  const xL = P(-W, D, 0)[0], xR = P(W, -D, 0)[0];

  function draw() {
    if (Math.abs(s.x - drawn) < 1e-4) return;
    drawn = s.x;
    const drop = clamp(s.x / 0.45, 0, 1), swing = clamp((s.x - 0.3) / 0.7, 0, 1);
    const a = -swing * maxA * Math.PI / 180;
    put(bar, prism(P, front, turn(barRing, a, HX, HY), null, 3, H + 1.5));
    const zp = lerp(H - 13, 0, drop * drop), yp = lerp(FY + 4.4, FY + 10, drop), xp = SX;
    put(lock, prism(P, front, rings(xp - 4, yp - 2, xp + 4, yp + 2, 1.4, 0.6)[0], null, zp, zp + 9));
    const arc = [];
    for (let i = 0; i <= 12; i++) {
      const t = Math.PI * i / 12;
      arc.push(P(xp - 2.6 * Math.cos(t), lerp(yp - 1.6, yp, drop), zp + 9 + (4 + 3 * Math.sin(t)) * (i === 0 || i === 12 ? 0.3 : 1)));
    }
    shackle.setAttribute("d", open(arc));
    read.textContent = over ? Math.round(swing * maxA) + "°" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  function mark() {
    bar.sil.classList.toggle("hi", over);
    lock.sil.classList.toggle("hi", !over);
    drawn = NaN;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      over = p[1] > 20 && p[1] < 310 && p[0] > xL - 30 && p[0] < xR + 40;
      s.t = over ? clamp((p[0] - xL) / (xR - xL), 0, 1) : 0;
      mark();
    },
    leave: () => { over = false; s.t = 0; mark(); },
  }));
  bag.add(() => svg.replaceChildren());
  mark();
  draw();
  return {
    set: (v) => { maxA = clamp(100 * v, 40, 140); drawn = NaN; B.wake(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "dataprivacyfiles",
  means: "A locked filing cabinet: move right across it and the padlock drops away, then the locking bar swings off the drawers.",
  rules: [1, 3, 4, 5, 8],
  range: [0.5, 1, 1.4],
  tour: [[200, 200], [283, 171], [310, 140], null],
  mount,
});
