/**
 * Street food cart: a cart body on two spoked wheels with a push handle, a
 * grill on its top with its grate, a prep shelf, and a parasol on a pole.
 * The pointer's place along the cart opens the parasol: far left it folds
 * nearly shut, far right it spreads wide, on a spring. At rest it is half
 * open, its rim bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim (terrain's spring, on one angle); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, clamp, circ, facing, fit, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BZ0 = 14, BZ1 = 44, PX = 16, PY = 0, PH = 104, L = 46, NR = 10, REST = 58;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  const ext = [[-40, -20, 0], [40, 20, 0], [-40, 20, 0], [40, -20, 0], [-52, 0, 40]];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; ext.push([PX + L * Math.cos(a), PY + L * Math.sin(a), PH - 12]); }
  ext.push([PX, PY, PH + 6]);
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const wheel = (y) => {
    const pts = [], sp = [];
    for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2; pts.push(P(-6 + 13 * Math.cos(t), y, 13 + 13 * Math.sin(t))); }
    for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2; sp.push(seg(P(-6, y, 13), P(-6 + 11 * Math.cos(t), y, 13 + 11 * Math.sin(t)))); }
    mk("path", { d: poly(pts) }, g);
    mk("path", { class: "nf lo", d: sp.join("") }, g);
  };
  wheel(-17);
  // the far leg, the body, the shelf
  put(solid(g), prism(P, front, ...rings(30, -14, 33, -11, 1, 0.5), 0, BZ0));
  const body = solid(g);
  put(body, prism(P, front, ...rings(-36, -15, 36, 15, 4, 1.6), BZ0, BZ1));
  mk("path", { class: "nf lo", d: poly([P(-30, 15, 20), P(30, 15, 20), P(30, 15, 38), P(-30, 15, 38)]) + seg(P(0, 15, 20), P(0, 15, 38)) }, body.g);
  put(solid(g), prism(P, front, ...rings(30, 11, 33, 14, 1, 0.5), 0, BZ0));
  wheel(17);
  // the handle
  mk("path", { class: "nf sil", d: open([P(-36, -10, 36), P(-50, -10, 42), P(-50, 10, 42), P(-36, 10, 36)]) }, g);
  // the grill with its grate, and a prep board
  const grill = solid(g);
  put(grill, prism(P, front, ...rings(-32, -12, -2, 12, 2.5, 1.4), BZ1, BZ1 + 6));
  const gr = [];
  for (let i = 1; i < 6; i++) gr.push(seg(P(-32 + i * 5, -9, BZ1 + 6), P(-32 + i * 5, 9, BZ1 + 6)));
  mk("path", { class: "nf lo", d: gr.join("") }, grill.g);
  put(solid(g), prism(P, front, ...rings(4, -10, 30, 10, 2, 1), BZ1, BZ1 + 2));
  // the pole
  put(solid(g), prism(P, front, disc(PX, PY, 1.6, 12), null, BZ1 + 2, PH));

  const can = mk("path", { class: "sil" }, g), ribs = mk("path", { class: "nf lo" }, g), rim = mk("path", { class: "nf sil hi" }, g);
  const fin = solid(g);
  put(fin, prism(P, front, disc(PX, PY, 1.8, 12), null, PH, PH + 5));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const th = sp.x;
    if (Math.abs(th - last) < 0.01) return;
    last = th;
    const t = (th * Math.PI) / 180, apex = [PX, PY, PH], rp = [], vis = [], fv = [];
    for (let i = 0; i < NR * 2; i++) {
      const ph = (i / (NR * 2)) * Math.PI * 2, rr = i % 2 ? L * 0.93 : L, s = rr * Math.sin(t), c = rr * Math.cos(t);
      const p = P(PX + s * Math.cos(ph), PY + s * Math.sin(ph), PH - c + (i % 2 ? 1.5 : 0));
      rp.push(p);
      const f = 0.866 * Math.cos(t) * Math.cos(ph - Math.PI / 4) + 0.5 * Math.sin(t) > 0;
      fv.push(f);
      if (!(i % 2) && f) vis.push(seg(P(...apex), p));
    }
    can.setAttribute("d", poly(hull(rp.concat([P(...apex)]))));
    ribs.setAttribute("d", vis.join(""));
    const rs = [];
    for (let i = 0; i < rp.length; i++) { const j = (i + 1) % rp.length; if (fv[i] && fv[j]) rs.push(seg(rp[i], rp[j])); }
    rim.setAttribute("d", fv.every(Boolean) ? poly(rp) : rs.join(""));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(x) {
    sp.t = x == null ? REST : clamp(20 + ((x + 50) / 100) * 62, 20, 82);
    read.textContent = x == null ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      aim(Math.abs(x) < 80 && Math.abs(y) < 90 ? x : null);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "streetfoodcart",
  means: "A street food cart with a grill and a parasol: the pointer's place along the cart opens or folds the parasol.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[123, 217], [230, 270], [180, 240], null],
  mount,
});
