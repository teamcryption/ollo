/**
 * Piano board: a theatre's dimmer board, a low desk with a row of eight
 * lever handles, each riding up its own slot. The pointer pushes the levers
 * up: the one under it to full and bright, its neighbours less with distance.
 * At rest the levers hold an uneven cue, one bright. The slider is the reach,
 * in lever pitches.
 *
 * The pattern: a continuous field (pianokeys) along one row; the hit is on
 * the plane of the handles' tops, which never moves.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 8, PI = 12, X1 = N * PI + 10, D = 56, ZT = 14, Y0 = 12, Y1 = 46, KH = 9;
const REST = [0.3, 0.55, 0.8, 0.6, 0.35, 0.2, 0.45, 0.65], FAV = 2;
const falloff = (u) => (u <= 0 ? 1 : u <= 0.45 ? 1 - (u / 0.45) * 0.62 : u <= 1 ? 0.38 - ((u - 0.45) / 0.55) * 0.38 : 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let RAD = value * PI;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[0, 0, 0], [X1, D, 0], [X1, 0, 0], [0, D, 0], [0, 0, ZT + 10], [X1, 0, ZT + 10], [0, Y0, ZT + KH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };

  // the desk, a raised back rail, then the slots on the top
  block(0, 0, X1, D, 4, 1.6, 0, ZT);
  block(2, 1.5, X1 - 2, 7, 2, 0.8, ZT, ZT + 10);
  let slots = "";
  const levers = [];
  for (let i = 0; i < N; i++) {
    const x = 11 + i * PI;
    slots += seg(P(x - 0.8, Y0, ZT), P(x - 0.8, Y1, ZT)) + seg(P(x + 0.8, Y0, ZT), P(x + 0.8, Y1, ZT));
    levers.push({ i, x, rest: REST[i], sp: spring(REST[i], { eps: 0.002 }), drawn: NaN, el: null });
  }
  mk("path", { class: "nf lo", d: slots }, g);
  for (const lv of levers) lv.el = solid(g);

  function draw(lv) {
    const v = clamp(lv.sp.x, 0, 1);
    if (Math.abs(v - lv.drawn) < 1e-4) return;
    lv.drawn = v;
    const y = Y1 - v * (Y1 - Y0);
    block(lv.x - 3.4, y - 2.6, lv.x + 3.4, y + 2.6, 1.6, 0.7, ZT, ZT + KH, lv.el);
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const lv of levers) { if (stepS(lv.sp, dt)) m = true; draw(lv); }
    return m;
  });
  bag.add(B.unregister);

  let hit = null;
  function retarget() {
    for (const lv of levers) {
      lv.sp.t = !hit ? lv.rest : lv === hit ? 1 : Math.max(lv.rest * 0.5, 0.9 * falloff(Math.abs(lv.x - hit.x) / RAD));
      lv.el.sil.classList.toggle("hi", hit ? lv === hit : lv.i === FAV);
    }
    read.textContent = hit ? (hit.i + 1) + "·100%" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZT + KH);
      const near = x > 0 && x < X1 && y > Y0 - 14 && y < D + 16 ? levers[clamp(Math.floor((x - 5) / PI), 0, N - 1)] : null;
      if (near !== hit) { hit = near; retarget(); }
    },
    leave: () => { hit = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { RAD = v * PI; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "pianoboard",
  means: "A theatre dimmer board: the pointer pushes the lever under it up to full, its neighbours up less with distance.",
  rules: [1, 2, 3, 5],
  range: [1, 2, 3.5],
  tour: [[130, 113], [186, 123], [264, 180], null],
  mount,
});
