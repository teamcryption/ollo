/**
 * Pipe warmer: a glassblower's furnace box with two ports in its side, two
 * blowpipes resting in them on a stand. The pointer is the hand: the pipe
 * nearest it slides its end into the flame, deeper the closer it comes, and
 * the hot one is bright. At rest the pipes sit at uneven depths and the port
 * is bright. The slider is how far the heat reaches.
 *
 * The pattern: a continuous reach (terrain's falloff on two springs); the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XF = 20, ZP = 18, RP = 2.6, LEN = 84, YS = [-10, 10], REST = [14, 2], DEEP = 46;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-30, -26, 0], [XF, 26, 0], [XF + LEN - 4, 16, 0], [XF + LEN - 4, -16, 0], [-30, -26, 40], [XF + LEN - 4, -10, ZP + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-30, -26, XF, 26, 9, 1.8);
  put(solid(g), prism(P, front, br, bi, 0, 40));
  const ring = (x, y, z, r) => Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return P(x, y + r * Math.cos(t), z + r * Math.sin(t)); });
  const ports = mk("path", { class: "nf", d: YS.map((y) => poly(ring(XF, y, ZP, 5))).join("") }, g);
  const [sr, si] = rings(XF + 26, -16, XF + 32, 16, 2.5, 0.8);
  put(solid(g), prism(P, front, sr, si, 0, ZP - RP));
  const pipes = YS.map((y, k) => ({ y, k, s: solid(g), cap: null, sp: spring(REST[k]), last: NaN }));
  pipes.forEach((p) => { p.cap = mk("path", { class: "nf lo" }, p.s.g); });
  let over = null;

  function draw(p) {
    const d = p.sp.x;
    if (d === p.last) return;
    p.last = d;
    const x1 = XF + LEN - d, a = ring(XF, p.y, ZP, RP), b = ring(x1, p.y, ZP, RP);
    p.s.sil.setAttribute("d", poly(hull(a.concat(b))));
    p.s.cr.setAttribute("d", "");
    p.cap.setAttribute("d", poly(ring(x1, p.y, ZP, RP - 1)) + poly(ring(x1 - 10, p.y, ZP, RP + 0.8)));
  }

  const B = register(stage, (dt) => {
    let m = false;
    pipes.forEach((p) => { if (stepS(p.sp, dt)) m = true; draw(p); });
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    let best = -1, bh = 0;
    pipes.forEach((p, k) => {
      let h = 0;
      if (over) h = clamp(1 - Math.hypot(over[0] - (XF + 30), over[1] - p.y) / (60 * reach), 0.1, 1);
      p.sp.t = over ? 4 + (DEEP - 4) * h : REST[k];
      if (over && h > bh) { bh = h; best = k; }
    });
    pipes.forEach((p, k) => p.s.sil.classList.toggle("hi", k === best));
    ports.classList.toggle("hi", !over);
    read.textContent = over ? `${Math.round(500 + 700 * bh)}°C` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZP);
      over = x > -40 && x < XF + LEN + 10 && Math.abs(y) < 40 ? [x, y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  pipes.forEach(draw);
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "pipewarmer",
  means: "A pipe warmer: the blowpipe nearest the pointer slides its end into the flame, and glows, deeper the closer it comes.",
  rules: [1, 3, 4, 8],
  range: [0.5, 1, 1.6],
  tour: [[192, 200], [230, 175], [250, 225], null],
  mount,
});
