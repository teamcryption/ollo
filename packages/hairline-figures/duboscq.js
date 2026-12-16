/**
 * Duboscq colorimeter: a column on a foot with a focusing knob, a tilted
 * mirror on a stem below a stage that holds two glass cups, a prism head
 * above with an eyepiece, and two glass plungers hanging from the head
 * through their collars into the cups. The pointer's height is how deep to
 * go: the plunger on the pointer's side lowers into its cup to that depth on
 * a spring, the other follows part way. At rest both sit shallow, the right
 * one a little deeper and bright. The slider is the deepest they reach, in mm.
 *
 * The pattern: a continuous depth (a spring each); the hit reads the
 * pointer's screen position over the figure's fixed span, never the plungers.
 * A plunger is drawn only above its cup's rim, so the glass hides the rest.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CUP = 38, TIP = 56, HEAD = 70, CX = 9, CY = 4, REST = [4, 8];
const at = (ring, x, y) => ring.map((s) => ({ ...s, u: s.u + x, v: s.v + y }));
function tube(P, c, d, r, len) {
  const h = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]];
  const m = Math.hypot(...u); u = u.map((x) => x / m);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const ring = (o) => Array.from({ length: 28 }, (_, i) => {
    const t = (i / 28) * Math.PI * 2, q = (j) => c[j] + d[j] * o + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  const A = ring(0), B = ring(len);
  return { sil: poly(hull(A.concat(B))), crease: poly(B) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let deep = value;
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-22, -22, 0], [22, 18, 0], [22, -22, 0], [-22, 18, 0], [0, 0, 99], [-15, 12, 80], [15, -13, 88]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // far to near: foot, column and its knob, mirror on its stem, stage
  box(-22, -22, 22, 18, 7, 1.6, 0, 4);
  box(-5, -22, 5, -13, 3, 1, 4, 88);
  put(solid(g), tube(P, [5, -17.5, 54], [1, 0, 0], 4, 4));
  put(solid(g), tube(P, [0, -13, 14], [0, 1, 0], 1.3, 7));
  const n = Math.hypot(0.65, 0.76);
  put(solid(g), tube(P, [0, -5, 14], [0, 0.65 / n, 0.76 / n], 7.5, 1.6));
  box(-18, -13, 18, 14, 4, 1.2, 26, 29);

  // each side: the cup, the plunger above its rim, the collar under the head
  const pl = [-1, 1].map((s, k) => {
    put(solid(g), prism(P, front, at(circ(5.6, 40), s * CX, CY), at(circ(4.6, 40), s * CX, CY), 29, CUP));
    const p = { s, rod: solid(g), d: spring(REST[k]), last: NaN };
    put(solid(g), prism(P, front, at(circ(4.8, 32), s * CX, CY), at(circ(3.9, 32), s * CX, CY), 64, HEAD));
    return p;
  });
  box(-15, -13, 15, 12, 4, 1.2, HEAD, 80);
  put(solid(g), prism(P, front, at(circ(4, 32), 0, 0), at(circ(3, 32), 0, 0), 80, 94));
  put(solid(g), prism(P, front, at(circ(5.6, 32), 0, 0), at(circ(4.2, 32), 0, 0), 94, 99));

  function draw(p) {
    if (Math.abs(p.d.x - p.last) < 0.01) return;
    p.last = p.d.x;
    const z0 = Math.max(CUP, TIP - p.d.x);
    put(p.rod, prism(P, front, at(circ(3.5, 32), p.s * CX, CY), at(circ(2.6, 32), p.s * CX, CY), z0, 64));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const p of pl) { if (stepS(p.d, dt)) m = true; draw(p); }
    return m;
  });
  bag.add(B.unregister);

  const yTop = P(0, 0, 80)[1], yBot = P(0, 0, 26)[1], xL = P(-22, 18, 0)[0] - 20, xR = P(22, -22, 0)[0] + 20, xm = P(0, 0, 0)[0];
  let side = 0, depth = 0;
  function retarget() {
    pl.forEach((p, k) => {
      p.d.t = side === 0 ? REST[k] : p.s === side ? depth : depth * 0.6;
      p.rod.sil.classList.toggle("hi", side === 0 ? k === 1 : p.s === side);
    });
    read.textContent = side === 0 ? "rest" : Math.round(depth) + " mm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (sx < xL || sx > xR || sy < yTop - 30 || sy > yBot + 40) side = 0;
      else { side = sx < xm ? -1 : 1; depth = Math.round(deep * clamp((sy - yTop) / (yBot - yTop), 0, 1)); }
      retarget();
    },
    leave: () => { side = 0; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { deep = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "duboscq",
  means: "A Duboscq colorimeter: the plunger on the pointer's side lowers into its cup as the pointer goes down, the other follows part way.",
  rules: [1, 3, 5, 6],
  range: [8, 18, 22],
  tour: [[206, 206], [171, 160], [214, 130], null],
  mount,
});
