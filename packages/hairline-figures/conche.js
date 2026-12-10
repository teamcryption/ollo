/**
 * Chocolate conche: a long rounded trough, a heavy roller riding along its
 * rims, and a connecting rod from the roller's axle to the drive post at the
 * end. The pointer, read along the trough, drives the roller there; the
 * further it has worked, the longer the conche has run, in hours. At rest the
 * roller sits part-way along and the drive post is bright. The slider is the
 * spring's stiffness.
 *
 * The pattern: a continuous slide (one spring); the hit is on the rims'
 * plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZR = 20, RR = 8, YL = 15, XM = 28, REST = -10, PX = 56, PZ = 38;

function cyl(P, a, b, R, n = 32) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), px = -dy / L, py = dx / L;
  const near = b[0] + b[1] >= a[0] + a[1] ? b : a;
  const at = (c, r, t) => P(c[0] + r * Math.cos(t) * px, c[1] + r * Math.cos(t) * py, c[2] + r * Math.sin(t));
  const ring = (c, r) => { const o = []; for (let i = 0; i < n; i++) o.push(at(c, r, (i / n) * Math.PI * 2)); return o; };
  return { sil: poly(hull(ring(a, R).concat(ring(b, R)))), crease: poly(ring(near, R - 1)), spoke: (t) => seg(at(near, 1.5, t), at(near, R - 2.2, t)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-42, -18, 0], [62, 18, 0], [62, -18, 0], [-42, 18, 0], [-XM, -YL, ZR + 2 * RR], [PX, 0, PZ + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const trough = solid(g);
  put(trough, prism(P, front, ...rings(-40, -17, 40, 17, 8, 1.4), 0, ZR));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(-35, -11, 35, 11, 5, 8), ZR)) }, trough.g);
  const rg = mk("g", {}, g);
  const rsil = mk("path", { class: "sil" }, rg), rcr = mk("path", { class: "nf lo" }, rg), rsp = mk("path", { class: "nf lo" }, rg);
  const rod = mk("path", { class: "nf sil" }, g);
  const post = solid(g);
  put(post, prism(P, front, ...rings(PX - 4, -4, PX + 4, 4, 3, 1), 0, PZ));
  put(solid(g), prism(P, front, ...rings(PX - 2, -2, PX + 2, 2, 1.5, 0.5), PZ, PZ + 3));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const x = sp.x;
    if (Math.abs(x - drawn) < 1e-3) return;
    drawn = x;
    const c = cyl(P, [x, -YL, ZR + RR], [x, YL, ZR + RR], RR);
    rsil.setAttribute("d", c.sil);
    rcr.setAttribute("d", c.crease);
    rsp.setAttribute("d", c.spoke(-x / RR));
    rod.setAttribute("d", seg(P(x, YL + 1, ZR + RR), P(PX, 0, PZ + 1.5)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(x) {
    sp.t = x === null ? REST : clamp(x, -XM, XM);
    rsil.classList.toggle("hi", x !== null);
    post.sil.classList.toggle("hi", x === null);
    read.textContent = x === null ? "rest" : Math.round(((sp.t + XM) / (2 * XM)) * 72) + " h";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], ZR); set(x < -50 || x > 50 || Math.abs(y) > 30 ? null : x); },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "conche",
  means: "A chocolate conche: the pointer drives the heavy roller along the trough, and the read-out is the hours it has run.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[126, 116], [210, 139], [235, 170], null],
  mount,
});
