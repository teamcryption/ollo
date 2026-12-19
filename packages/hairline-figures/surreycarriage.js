/**
 * Surrey carriage: a four-wheeled carriage with two bench seats under a flat
 * canopy with a fringe on top, big spoked wheels behind, small ones in front,
 * shafts reaching forward. The pointer along the figure rolls the carriage
 * forward or back on a spring; the wheels turn with it. At rest it stands a
 * little back, its canopy bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous position (a spring on one number); the hit is a
 * band of screen x measured on the rest pose, which never moves.
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 11, RB = 12, RF = 8.5, XB = -12, XF = 14, REACH = 16, XREST = -5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[-20 - REACH, -W - 2, 0], [42 + REACH, W + 2, 0], [-20 - REACH, W + 2, 0], [42 + REACH, -W - 2, 0], [-20, 0, 46], [12, 0, 46]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const wheel = (cx, yw, R) => ({ cx, yw, R, rim: mk("path", { class: "nf sil" }, g), in: mk("path", { class: "nf lo" }, g), sp: mk("path", { class: "nf lo" }, g), hub: mk("path", { class: "sil" }, g) });
  const circle = (cx, yw, cz, r, X) => Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2; return P(cx + X + r * Math.cos(t), yw, cz + r * Math.sin(t)); });
  const box = (x0, y0, x1, y1, r, b, z0, z1) => ({ s: solid(g), x0, y0, x1, y1, r, b, z0, z1 });
  const shaft = (y) => ({ y, el: mk("path", { class: "nf sil" }, g) });
  const post = (x, y) => ({ x, y, el: mk("path", { class: "nf sil" }, g) });

  // far side first, then the body and seats, then the near side
  const wheels = [wheel(XB, -W, RB), wheel(XF, -W, RF)];
  const shafts = [shaft(-6)];
  const boxes = [box(-18, -8, 18, 8, 2, 0.9, 10, 18)];
  const posts = [post(-16, -7), post(10, -7)];
  boxes.push(box(-17, -8, -15, 8, 0.8, 0.4, 18, 30), box(-15, -8, -4, 8, 1.6, 0.7, 18, 22),
    box(-1, -8, 1, 8, 0.8, 0.4, 18, 29), box(1, -8, 11, 8, 1.6, 0.7, 18, 22), box(16.5, -8, 18, 8, 0.6, 0.3, 18, 25));
  posts.push(post(-16, 7), post(10, 7));
  const roof = box(-20, -10, 13, 10, 2.5, 1, 42, 44);
  const fringe = mk("path", { class: "nf lo" }, g);
  shafts.push(shaft(6));
  wheels.push(wheel(XB, W, RB), wheel(XF, W, RF));

  let drawn = NaN, over = false;
  function draw(X) {
    if (Math.abs(X - drawn) < 0.005) return;
    drawn = X;
    for (const w of wheels) {
      const th = -X / w.R + 0.35, sp = [];
      w.rim.setAttribute("d", poly(circle(w.cx, w.yw, w.R, w.R, X)));
      w.in.setAttribute("d", poly(circle(w.cx, w.yw, w.R, w.R - 1.6, X)));
      for (let k = 0; k < 10; k++) {
        const a = th + (k * Math.PI) / 5;
        sp.push(seg(P(w.cx + X + 1.6 * Math.cos(a), w.yw, w.R + 1.6 * Math.sin(a)), P(w.cx + X + (w.R - 1.6) * Math.cos(a), w.yw, w.R + (w.R - 1.6) * Math.sin(a))));
      }
      w.sp.setAttribute("d", sp.join(""));
      w.hub.setAttribute("d", poly(circle(w.cx, w.yw, w.R, 1.8, X)));
    }
    for (const s of shafts) s.el.setAttribute("d", open([P(17 + X, s.y, 13), P(30 + X, s.y, 15), P(42 + X, s.y, 13)]));
    for (const b of boxes.concat(roof)) put(b.s, prism(P, front, ...rings(b.x0 + X, b.y0, b.x1 + X, b.y1, b.r, b.b), b.z0, b.z1));
    for (const p of posts) p.el.setAttribute("d", seg(P(p.x + X, p.y, 18), P(p.x + X, p.y, 42)));
    const fr = [];
    for (let i = 0; i <= 22; i++) fr.push(P(-18 + X + (i * 31) / 22, 10, i % 2 ? 39.5 : 42));
    const fr2 = [];
    for (let i = 0; i <= 14; i++) fr2.push(P(13 + X, 8.5 - (i * 17) / 14, i % 2 ? 39.5 : 42));
    fringe.setAttribute("d", open(fr) + open(fr2));
  }

  const sp = spring(XREST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const x0 = P(0, 0, 20)[0], yT = P(-20, 0, 46)[1] - 12, yB = P(42, W, 0)[1] + 16;
  function aim(t) {
    over = t != null;
    sp.t = over ? t : XREST;
    roof.s.sil.classList.toggle("hi", !over);
    wheels[2].rim.classList.toggle("hi", over);
    read.textContent = over ? (t / 5).toFixed(1) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const inside = Math.abs(p[0] - x0) < 190 && p[1] > yT && p[1] < yB;
      aim(inside ? Math.round(clamp((p[0] - x0) / 130, -1, 1) * REACH * 2) / 2 : null);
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
  name: "surreycarriage",
  means: "A surrey with the fringe on top: move along it and the carriage rolls forward or back, its spoked wheels turning.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 110], [250, 210], [205, 178], null],
  mount,
});
