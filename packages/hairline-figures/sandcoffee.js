/**
 * Sand coffee heater: a long tray of hot sand on a low plinth, a knob on its
 * front and a swirl in the sand over the burner at the right end, with a
 * cezve, its long handle reaching forward, sunk in the sand. The pointer's
 * place along the tray is where the cezve goes: it slides through the sand
 * on a spring, and the nearer it gets to the burner the higher its foam
 * rises, bright. At rest the cezve sits a third of the way along, barely
 * foaming. The slider is how high the foam can climb.
 *
 * The pattern: a continuous value on a spring, read from the sand's plane.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, rrect, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -56, X1 = 56, Y0 = -28, Y1 = 28, TZ = 16, CX0 = -34, CX1 = 34, REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[X0, Y0, -8], [X1, Y1, -8], [X1, Y0, -8], [X0, Y1, -8], [CX1, 0, TZ + 46], [CX0, 0, TZ + 46], [CX1, 46, TZ + 30]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [b0, b1] = rings(X0 + 5, Y0 + 5, X1 - 5, Y1 - 5, 8, 1.5);
  put(solid(g), prism(P, front, b0, b1, -8, 0));
  const tray = solid(g);
  const [t0, t1] = rings(X0, Y0, X1, Y1, 10, 2);
  put(tray, prism(P, front, t0, t1, 0, TZ));
  // the knob on the front face, and the swirl in the sand over the burner
  const ell = (cx, cy, z, rx, ry, n) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(cx + rx * Math.cos(a), cy + ry * Math.sin(a), z); });
  const knob = Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return P(-30 + 4 * Math.cos(a), Y1, 8 + 4 * Math.sin(a)); });
  mk("path", { class: "nf lo", d: poly(knob) + poly(ell(CX1, 0, TZ, 13, 13, 32)) + poly(ell(CX1, 0, TZ, 20, 19, 40)) }, tray.g);

  // the cezve: a tapered pot sunk in the sand, a foam dome in its mouth, a long flat handle
  const body = mk("path", { class: "sil" }, g), neck = mk("path", { class: "nf lo" }, g);
  const foam = mk("path", { class: "hi" }, g), handle = solid(g);
  const t = spring(REST);
  let last = NaN, tgt = null;

  function draw() {
    const v = Math.round(t.x * 400) / 400;
    if (v === last) return;
    last = v;
    const cx = lerp(CX0, CX1, v);
    const R = (r, z, n = 28) => ell(cx, 0, z, r, r, n);
    const zT = TZ + 30;
    body.setAttribute("d", poly(hull(R(11, TZ).concat(R(7.5, TZ + 25), R(9, zT)))));
    const lip = R(8, zT);
    neck.setAttribute("d", poly(lip) + open(R(7.6, TZ + 25, 28).slice(0, 15)));
    const f = lerp(1, 3 + 11 * reach, v * v);
    foam.setAttribute("d", poly(hull(R(7.4, zT).concat(R(4.5, zT + f * 0.7), R(1.5, zT + f)))));
    const [h0, h1] = rings(cx - 1.8, 8, cx + 1.8, 46, 1.4, 0.5);
    put(handle, prism(P, front, h0, h1, zT - 4, zT - 1.5));
  }

  const B = register(stage, (dt) => { const m = stepS(t, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(v) {
    tgt = v;
    t.t = v ?? REST;
    read.textContent = v == null ? "rest" : Math.round(lerp(72, 98, v)) + "°C";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, TZ);
      if (x < X0 - 12 || x > X1 + 12 || y < Y0 - 16 || y > Y1 + 24) aim(null);
      else aim(Math.round(clamp((x - CX0) / (CX1 - CX0), 0, 1) * 40) / 40);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { reach = v; last = NaN; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "sandcoffee",
  means: "A sand coffee heater: the cezve slides through the hot sand to the pointer, and its foam rises as it nears the burner.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.7, 1],
  tour: [[120, 170], [200, 182], [254, 195], null],
  mount,
});
