/**
 * Cake display carousel: a round glass case on a plinth, three shelves on one
 * column, three cakes on each. The pointer chooses a shelf (its rest height)
 * and the shelf turns to bring a cake round to it; the shelves next to it turn
 * less. At rest the shelves stand askew, the middle one bright.
 *
 * The pattern: a continuous aim per shelf, picked from each shelf's own rest plane.
 */
const {
  Cam, circ, facing, fit, prism, proj, unproj, poly, hull, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RC = 36, RS = 30, RK = 18, ZS = [18, 40, 62], TOP = 80;
const REST = [0.35, 1.25, 2.3], CR = [[7, 8], [6, 7], [7.5, 6]], FALL = [1, 0.55, 0.25], FAV = 1;
const TAU = Math.PI * 2, wrap3 = (a) => a - (TAU / 3) * Math.round(a / (TAU / 3));
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-RC, -RC, 0], [RC, RC, 0], [RC, -RC, 0], [-RC, RC, 0], [-RC, -RC, TOP + 5], [RC, -RC, TOP + 5]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RC, 72), circ(RC - 1.6, 72), 0, 8));
  put(solid(g), prism(P, front, circ(2.4, 20), null, 8, TOP));
  const shelves = ZS.map((z, i) => {
    const plate = solid(g);
    put(plate, prism(P, front, circ(RS, 64), circ(RS - 1.4, 64), z - 1.6, z));
    const grp = mk("g", {}, g);
    const cakes = CR.map(([r, h], k) => ({ k, r, h, s: solid(grp), key: 0 }));
    return { i, z, plate, grp, cakes, sp: spring(REST[i], { k: 100 * value, c: 18 * Math.sqrt(value) }), drawn: NaN, order: "" };
  });
  mk("path", { class: "nf lo", d: poly(hull(ringAt(P, circ(RC - 1, 48), 8).concat(ringAt(P, circ(RC - 1, 48), TOP)))) }, g);
  put(solid(g), prism(P, front, circ(RC + 1, 72), circ(RC - 0.6, 72), TOP, TOP + 4));
  put(solid(g), prism(P, front, circ(4, 24), circ(3, 24), TOP + 4, TOP + 7));

  function draw(sh) {
    const a = sh.sp.x;
    if (Math.abs(a - sh.drawn) < 1e-4) return;
    sh.drawn = a;
    for (const c of sh.cakes) {
      const t = a + (c.k * TAU) / 3, x = RK * Math.cos(t), y = RK * Math.sin(t);
      c.key = x + y;
      put(c.s, prism(P, front, disc(x, y, c.r), disc(x, y, c.r - 1.2), sh.z, sh.z + c.h));
    }
    const sorted = sh.cakes.slice().sort((p, q) => p.key - q.key), o = sorted.map((c) => c.k).join();
    if (o !== sh.order) { sh.order = o; for (const c of sorted) sh.grp.append(c.s.g); }
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const sh of shelves) { if (stepS(sh.sp, dt)) m = true; draw(sh); }
    return m;
  });
  bag.add(B.unregister);

  let pick = -1, aim = 0;
  function retarget() {
    for (const sh of shelves) {
      const f = pick < 0 ? 0 : FALL[Math.abs(sh.i - pick)];
      sh.sp.t = REST[sh.i] + wrap3(aim - REST[sh.i]) * f;
      sh.plate.sil.classList.toggle("hi", pick < 0 ? sh.i === FAV : sh.i === pick);
    }
    read.textContent = pick < 0 ? "rest" : Math.round((shelves[pick].sp.t - REST[pick]) * 180 / Math.PI) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      let best = -1, bd = Infinity, ba = 0;
      for (const sh of shelves) {
        const [x, y] = unproj(C, p[0], p[1], sh.z), d = Math.hypot(x, y);
        if (d < bd) { bd = d; best = sh.i; ba = Math.atan2(y, x); }
      }
      pick = bd < RC + 6 ? best : -1; aim = ba;
      retarget();
    },
    leave: () => { pick = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { for (const sh of shelves) { sh.sp.k = 100 * v; sh.sp.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "cakecarousel",
  means: "A cake carousel in a glass case: the shelf under the pointer turns a cake round to it, its neighbours turn less.",
  rules: [1, 2, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 120], [230, 180], [170, 220], null],
  mount,
});
