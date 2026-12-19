/**
 * Coil upender: a steel coil lying in an L-shaped cradle on a low base. The
 * cradle turns on its corner hinge, up to a quarter turn, toward the
 * pointer: the coil goes from lying on its round to standing on its face,
 * the eye turned up. At rest it is tipped a little, the coil bright. The
 * slider is how stiffly it follows.
 *
 * The pattern: one continuous turn (spotlights); the hit is the ground plane.
 */
const { Cam, circ, clamp, fit, hull, open, poly, prism, proj, facing, rings, run, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const HZ = 12, R = 18, EYE = 7, LEN = 26, REST = 22;
const V = [0.6124, 0.6124, 0.5], dot = (a) => a[0] * V[0] + a[1] * V[1] + a[2] * V[2];
const rot = (a) => { const r = (a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); return ([x, y, z]) => [x * c + z * s, y, HZ - x * s + z * c]; };
function tsolid(P, T, ring, inner, w0, w1) {
  const o = T([0, 0, 0]), dir = (v) => T(v).map((x, i) => x - o[i]);
  const at = (rg, w) => rg.map((q) => P(...T([q.u, q.v, w])));
  const w = dot(dir([0, 0, 1])) > 0 ? w1 : w0;
  return { sil: poly(hull(at(ring, w0).concat(at(ring, w1)))), crease: open(at(run(inner, (q) => dot(dir([q.nu, q.nv, 0])) > 0), w)), w, at };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  const coilT = (a) => (p) => rot(a)([p[2], p[0], p[1] + R]);
  const ext = [0, 45, 90].flatMap((a) => [-LEN, 0].flatMap((w) => circ(R, 16).map((q) => coilT(a)([q.u, q.v, w]))));
  fit(C, ext.concat([[-38, -20, 0], [36, 20, 0], [36, -20, 0], [-38, 20, 0]]), 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-38, -20, 36, 20, 2, 1), 0, HZ - 4));
  const floor = solid(g), wall = solid(g), coil = solid(g);
  const wrap = mk("path", { class: "nf lo" }, coil.g), eye = mk("path", { class: "nf" }, coil.g);
  coil.sil.classList.add("hi");
  const [fr, fi] = rings(-34, -17, 0, 17, 2, 1), [wr, wi] = rings(-14, -4, 14, 20, 2, 1);
  const cr = circ(R, 40), ci = circ(R - 1.5, 40), mid = circ(12.5, 32), eyeR = circ(EYE, 24);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(sp.x - drawn) < 0.01) return;
    drawn = sp.x;
    const T = rot(sp.x);
    put(floor, tsolid(P, T, fr, fi, -4, 0));
    put(wall, tsolid(P, (p) => T([p[2], p[0], p[1]]), wr, wi, 0, 4));
    const k = tsolid(P, coilT(sp.x), cr, ci, -LEN, 0);
    put(coil, k);
    wrap.setAttribute("d", poly(k.at(mid, k.w)));
    eye.setAttribute("d", poly(k.at(eyeR, k.w)));
    if (sp.x < 45) g.appendChild(wall.g); else coil.g.before(wall.g);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const set = (a, rest) => { sp.t = a; read.textContent = rest ? "rest" : Math.round(a) + "°"; B.wake(); };
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.abs(y) > 60 || x < -75 || x > 75) return set(REST, 1);
      set(clamp((x + 30) / 60, 0, 1) * 90);
    },
    leave: () => set(REST, 1),
  }));
  bag.add(() => svg.replaceChildren());
  draw(); set(REST, 1);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "coilupender",
  means: "A coil upender: the cradle turns on its hinge toward the pointer, standing the steel coil up on its face, eye to the sky.",
  rules: [1, 3, 4, 5],
  range: [0.5, 1, 1.6],
  tour: [[96, 157], [255, 237], [180, 200], null],
  mount,
});
