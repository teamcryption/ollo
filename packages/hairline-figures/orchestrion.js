/**
 * Orchestrion: a tall music cabinet with a cornice, two doors on its front
 * face and a pinned barrel behind them. The nearer the pointer, the wider the
 * doors swing open on a spring and the further the barrel turns, its pins
 * travelling. At rest the doors stand ajar and one door is bright; when the
 * pointer comes, the barrel takes the bright. The slider is the swing.
 *
 * The pattern: a continuous answer to distance (a spring) from a fixed
 * screen point; doors are plates turned on their hinges.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const D = 20, W = 44, H = 64, Y0 = 6, Y1 = 38, Z0 = 14, Z1 = 50, DW = 16, RB = 5, ZB = 32, B0 = 10, B1 = 26, NP = 10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let swing = value;
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[-2, -2, 0], [D + DW, W + 2, 0], [-2, W + 2, H + 4], [D + DW, -2, H + 4], [D + 2, W + 2, 0]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [r0, i0] = rings(0, 0, D, W, 3, 1.2);
  put(solid(g), prism(P, front, r0, i0, 0, H));
  const [r1, i1] = rings(-2, -2, D + 2, W + 2, 3, 1.2);
  put(solid(g), prism(P, front, r1, i1, H, H + 4));
  mk("path", { class: "lo", d: poly(fillet([P(D, Y0, Z0), P(D, Y1, Z0), P(D, Y1, Z1), P(D, Y0, Z1)], [1.5, 1.5, 1.5, 1.5])) }, g);
  const ring = (y) => { const o = []; for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2; o.push(P(D - 1 - RB + RB * Math.cos(t), y, ZB + RB * Math.sin(t))); } return o; };
  const barrel = mk("path", { d: poly(hull(ring(B0).concat(ring(B1)))) }, g);
  mk("path", { class: "lo nf", d: poly(ring(B1)) }, g);
  const pins = [];
  for (let j = 0; j < NP; j++) pins.push({ y: B0 + 1.5 + j * 1.4, o: j * 2.1 });
  const pinPath = mk("path", { class: "nf" }, g);
  const doorR = mk("path", {}, g), doorL = mk("path", {}, g);

  const REST = 0.16;
  const sp = spring(REST);
  let last = NaN;
  const door = (yh, dir, th) => {
    const ye = yh + dir * DW * Math.cos(th), xe = D + DW * Math.sin(th);
    return poly(fillet([P(D, yh, Z0), P(xe, ye, Z0), P(xe, ye, Z1), P(D, yh, Z1)], [1.2, 1.2, 1.2, 1.2]));
  };
  function draw() {
    const s = clamp(sp.x, 0, 1.2);
    if (Math.abs(s - last) < 1e-4) return;
    last = s;
    doorR.setAttribute("d", door(Y0, 1, s * 1.25));
    doorL.setAttribute("d", door(Y1, -1, s * 1.25 * 0.9));
    const a = s * 5;
    let d = "";
    for (const p of pins) {
      const t = a + p.o, nx = Math.cos(t), nz = Math.sin(t), cx = D - 1 - RB;
      if (nx * 0.61 + nz * 0.5 > 0.2) d += seg(P(cx + RB * nx, p.y, ZB + RB * nz), P(cx + (RB + 1.3) * nx, p.y, ZB + (RB + 1.3) * nz));
    }
    pinPath.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const mid = P(D, (Y0 + Y1) / 2, ZB);
  function aim(pt) {
    const d = pt ? Math.hypot(pt[0] - mid[0], pt[1] - mid[1]) : Infinity, over = d < 160;
    sp.t = over ? Math.max(REST, swing * clamp(1 - (d - 15) / 130, 0, 1)) : REST;
    doorR.classList.toggle("hi", !over);
    barrel.classList.toggle("hi", over);
    read.textContent = over ? Math.round(sp.t * 60) + " rpm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { swing = clamp(v, 0.3, 1); }, destroy: bag.dispose };
}

hairline({
  name: "orchestrion",
  means: "An orchestrion cabinet: the nearer the pointer, the wider its doors open and the further the pinned barrel turns.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[207, 132], [115, 70], [290, 240], null],
  mount,
});
