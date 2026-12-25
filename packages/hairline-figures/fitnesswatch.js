/**
 * Fitness watch: a square-faced watch lying on a rounded charging stand, its
 * strap laid open in front and behind, a crown on its side. On the face three
 * activity rings sit on their dim tracks. The pointer picks a point round the
 * face: the rings close toward it, outer first, the inner ones after,
 * staggered. At rest the rings are part closed, the outer one bright. The
 * slider is the stagger.
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rings, ringAt, rrect, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FZ = 18.5, RR = [12.5, 9, 5.5], BW = 1.3, REST = 0.7, MUL = [1, 0.8, 1.2], TH0 = -Math.PI * 0.75;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-26, -52, 0], [26, 52, 0], [26, -52, 0], [-26, 52, 0], [0, 0, FZ]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const sol = (x0, y0, x1, y1, r, b, z0, z1, cls) => { const s = solid(g); const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the stand, the far strap, the watch, its crown and the near strap
  sol(-26, -52, 26, 52, 18, 1.8, 0, 7);
  const sf = sol(-11, -47, 11, -18, 6, 1, 7, 9);
  mk("path", { class: "nf lo", d: [-40, -34, -28].map((y) => poly(ringAt(P, rrect(-1.5, y - 1, 1.5, y + 1, 1, 2), 9))).join("") }, sf.g);
  const body = sol(-18, -21, 18, 21, 10, 1.6, 7, FZ);
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(-15, -18, 15, 18, 7.5, 6), FZ)) }, body.g);
  sol(18, -4, 21.5, 4, 1.6, 0.6, 10.5, 14.5);
  sol(-11, 20, 11, 48, 6, 1, 7, 9);

  // the tracks, dim, and the rings over them
  const at = (r, th) => P(r * Math.cos(th), r * Math.sin(th), FZ);
  const circle = (r) => { const pts = []; for (let i = 0; i < 40; i++) pts.push(at(r, TH0 + (i / 40) * Math.PI * 2)); return poly(pts); };
  mk("path", { class: "nf lo", d: RR.map((r) => circle(r - BW) + circle(r + BW)).join("") }, g);
  const ringEls = RR.map((r, k) => ({ r, k, el: mk("path", { class: k === 0 ? "hi" : "" }, g), f: tween(clamp(REST * MUL[k], 0, 1)), last: NaN }));

  function band(r, f) {
    if (f < 0.02) return "";
    const th1 = TH0 + f * Math.PI * 2, n = Math.max(4, Math.round(f * 40)), pts = [];
    for (let i = 0; i <= n; i++) pts.push(at(r + BW, TH0 + (f * Math.PI * 2 * i) / n));
    const cap = (th, a0) => {
      const cx = r * Math.cos(th), cy = r * Math.sin(th), u = [Math.cos(th), Math.sin(th)], t = [-Math.sin(th), Math.cos(th)];
      for (let j = 1; j < 6; j++) { const a = a0 + (j / 6) * Math.PI; pts.push(P(cx + BW * (u[0] * Math.cos(a) + t[0] * Math.sin(a)), cy + BW * (u[1] * Math.cos(a) + t[1] * Math.sin(a)), FZ)); }
    };
    cap(th1, 0);
    for (let i = n; i >= 0; i--) pts.push(at(r - BW, TH0 + (f * Math.PI * 2 * i) / n));
    cap(TH0, Math.PI);
    return poly(pts);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    ringEls.forEach((e) => {
      const f = tval(e.f, now);
      if (f !== e.last) { e.last = f; e.el.setAttribute("d", band(e.r, f)); }
      if (!tdone(e.f, now)) moving = true;
    });
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the face's resting plane, by its angle round the centre
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, FZ);
    if (Math.hypot(x, y) > 24) return -1;
    let f = (Math.atan2(y, x) - TH0) / (Math.PI * 2);
    f -= Math.floor(f);
    return clamp(Math.ceil(f * 10), 1, 10);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), p = a < 0 ? REST : a / 10;
    act = a;
    ringEls.forEach((e) => tset(e.f, clamp(p * MUL[e.k], 0, 1), now, e.k * stag));
    read.textContent = a < 0 ? "rest" : a * 10 + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "fitnesswatch",
  means: "A fitness watch on its stand: the activity rings on its face close round to the point under the pointer.",
  rules: [1, 2, 5, 8],
  range: [0, 60, 120],
  tour: [[233, 124], [226, 132], [176, 131], null],
  mount,
});
