/**
 * Tax refund: a roadside mailbox on its post, arched top, door on the end
 * facing us, a cheque envelope sticking out of the door and the red flag on
 * the near side. The pointer's place across the figure is how far the
 * envelope has slid in: the flag rises with it on its own spring. At rest the
 * envelope is half in and the flag just lifted, bright. The slider is the
 * flag's full swing.
 *
 * The pattern: one continuous value (terrain's spring) read from the
 * pointer's screen x, which the geometry never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, ringAt, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -22, X1 = 22, W = 10, ZB = 40, ZS = 50, REST = 0.18, PX = -17, PY = W + 1.2, PZ = 48;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let swing = value;
  const C = Cam(45, 0.5, 2.85);
  fit(C, [[-28, -24, 0], [28, 24, 0], [-28, 24, 0], [28, -24, 0], [X0, 0, 62], [PX, PY, PZ + 26], [42, 0, 47]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the verge: a rounded slab, and the post standing on it
  const [br, bi] = rings(-28, -24, 28, 24, 9, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  const [pr, pi] = rings(-3, -3, 3, 3, 1.4, 0.6);
  put(solid(g), prism(P, front, pr, pi, 4, ZB));
  const [cr, ci] = rings(-9, -5, 9, 5, 2, 0.8);
  put(solid(g), prism(P, front, cr, ci, ZB - 3, ZB));

  // the box: an arched profile in y–z, run along x
  function profile(x, inset) {
    const w = W - inset, pts = [[-w, ZB + inset], [w, ZB + inset]];
    for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; pts.push([w * Math.cos(a), ZS + w * Math.sin(a)]); }
    const r = pts.map((_, i) => (i < 2 ? 1.6 : 0));
    return fillet(pts, r, 3).map(([y, z]) => [x, y, z]);
  }
  const box = solid(g);
  box.sil.setAttribute("d", poly(hull(profile(X0, 0).concat(profile(X1, 0)).map((p) => P(...p)))));
  box.cr.setAttribute("d", open(profile(X0 + 1.5, 0).filter((p) => p[2] > ZS).map((p) => P(...p))));
  const door = profile(X1, 0), lip = profile(X1, 1.6);
  mk("path", { class: "nf lo", d: poly(lip.map((p) => P(...p))) + seg(P(X1, -2, ZS + 4), P(X1, 2, ZS + 4)) }, box.g);
  void door;

  // the envelope, through the door; and the flag on the near side
  const env = solid(g), flap = mk("path", { class: "nf lo" }, env.g);
  const flag = mk("g", {}, g), fsil = mk("path", { class: "sil" }, flag), fcr = mk("path", { class: "nf lo" }, flag);
  const pin = mk("circle", { class: "dot off", r: 1.6 }, flag);
  const pp = P(PX, PY + 0.6, PZ);
  pin.setAttribute("cx", pp[0]); pin.setAttribute("cy", pp[1]);

  const shape = fillet([[0, -1.5], [24, -1.5], [24, 10], [13, 10], [13, 1.5], [0, 1.5]], [0.8, 0.8, 0.8, 0.8, 0.6, 0.8], 3);
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const xe = lerp(42, 25, t);
    const [er, ei] = rings(X1 - 1, -8, xe, 8, 1.2, 0.6);
    put(env, prism(P, front, er, ei, 45, 46.6));
    flap.setAttribute("d", open([P(X1 + 0.5, -8, 46.6), P(xe - 7, 0, 46.6), P(X1 + 0.5, 8, 46.6)]));
    const th = rad(lerp(4, swing, t)), c = Math.cos(th), s = Math.sin(th);
    const at = (y) => shape.map(([u, w]) => P(PX + u * c - w * s, y, PZ + u * s + w * c));
    fsil.setAttribute("d", poly(at(PY + 1)));
    fcr.setAttribute("d", poly(at(PY)));
    flag.appendChild(pin);
  }

  const sp = spring(REST);
  draw(REST);
  fsil.classList.add("hi");
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function move([sx]) {
    const t = clamp((sx - 70) / 100, 0, 1);
    sp.t = t;
    read.textContent = Math.round(lerp(4, swing, t)) + "°";
    B.wake();
  }
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { swing = v; last = NaN; draw(sp.x); }, destroy: bag.dispose };
}

hairline({
  name: "taxrefund",
  means: "A roadside mailbox with a refund cheque: the envelope slides in through the door and the flag rises with it.",
  rules: [3, 5, 8],
  range: [45, 90, 100],
  tour: [[100, 160], [135, 130], [170, 110], null],
  mount,
});
