/**
 * Bath chair: a seat box with a high back on two large wheels, a small front
 * wheel with its tiller, and a folding calash hood of hoops at the back. The
 * pointer says how far to raise the hood: its leading hoop swings up and over
 * the seat on a spring, the hoops behind it fanning after. At rest the hood is
 * half raised, its leading hoop bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous angle (terrain's spring); the hit is on the floor's
 * plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 24, PX = 2, PZ = 47, HR = 17, LO = 22, HI = 150, REST = 64, WR = 13;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.0);
  fit(C, [[-16, -4, 0], [58, W + 4, 0], [58, -4, 0], [-16, W + 4, 0], [PX, W / 2, PZ + HR + 2], [-14, 0, PZ + 6], [56, W / 2, 36]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (cx, y, cz, r) => {
    const pts = (rr) => Array.from({ length: 36 }, (_, i) => { const t = (i / 36) * Math.PI * 2; return P(cx + rr * Math.cos(t), y, cz + rr * Math.sin(t)); });
    put(solid(g), { sil: poly(pts(r)), crease: poly(pts(r - 2)) });
    mk("path", { class: "nf lo", d: [0, 1, 2].map((k) => { const a = (k / 3) * Math.PI; return seg(P(cx + (r - 2) * Math.cos(a), y, cz + (r - 2) * Math.sin(a)), P(cx - (r - 2) * Math.cos(a), y, cz - (r - 2) * Math.sin(a))); }).join("") }, g);
  };
  const box = (x0, y0, x1, y1, z0, z1, r = 2.5, b = 1.2) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  wheel(14, -3, WR, WR);
  box(2, 4, 30, 20, 9, 16, 1.5, 0.8);
  box(0, 0, 34, W, 16, 28);
  box(0, 0, 6, W, 28, PZ - 1);
  box(34, 3, 44, W - 3, 10, 12.5, 1.5, 0.8);
  mk("path", { class: "nf sil", d: seg(P(50, W / 2, 9), P(57, W / 2, 34)) + seg(P(57, W / 2 - 5, 34), P(57, W / 2 + 5, 34)) }, g);
  wheel(50, W / 2, 5, 5);
  const hood = mk("path", { class: "sil" }, g), lead = mk("path", { class: "nf hi" }, g);
  wheel(14, W + 3, WR, WR);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  const bow = (deg) => {
    const a = (deg * Math.PI) / 180, dx = -Math.cos(a), dz = Math.sin(a);
    return Array.from({ length: 21 }, (_, i) => { const t = (i / 20) * Math.PI, h = HR * Math.sin(t); return P(PX + h * dx, W / 2 - (W / 2) * Math.cos(t), PZ + h * dz); });
  };
  function draw() {
    const th = sp.x;
    if (Math.abs(th - last) < 1e-3) return;
    last = th;
    let pts = [];
    for (let i = 0; i <= 3; i++) pts = pts.concat(bow(LO + ((th - LO) * i) / 3));
    hood.setAttribute("d", poly(hull(pts)));
    lead.setAttribute("d", open(bow(th)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x > -40 && x < 80 && Math.abs(y - W / 2) < 55) {
        sp.t = LO + 8 + clamp((x + 15) / 70, 0, 1) * (HI - LO - 8);
        read.textContent = Math.round(sp.t) + "°";
        B.wake();
        return;
      }
    }
    sp.t = REST; read.textContent = "rest"; B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "bathchair",
  means: "A bath chair on its wheels: the folding hood swings up and over the seat as the pointer moves forward.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[180, 225], [124, 198], [283, 277], null],
  mount,
});
