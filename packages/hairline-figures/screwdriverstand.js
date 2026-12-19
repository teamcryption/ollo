/**
 * Screwdriver carousel: a round base and post holding a turning tray, eight
 * screwdrivers hung through it, handle up, each a ferrule and a handle of its
 * own size, the shafts showing under the tray. The pointer is a direction
 * round the stand: the tray turns on a spring until the favourite driver,
 * bright, faces it. At rest the favourite sits a little right of front.
 * The slider is how stiffly the tray follows.
 *
 * The pattern: a continuous aim on an angle (spotlights); the hit is on a
 * fixed plane through the tray's top, which never moves.
 */
const { Cam, circ, fit, facing, open, prism, proj, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const N = 8, RT = 30, RH = 21, ZT = 34, TT = 3.4, REST = 62;
const SIZES = [[4, 19], [3.2, 14], [3.8, 16], [2.8, 12], [4.2, 17], [3, 13], [3.6, 18], [3.3, 15]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.95);
  fit(C, [[-RT, -RT, 0], [RT, RT, 0], [RT, -RT, 0], [-RT, RT, 0], [-RT, -RT, ZT + 24], [RT, -RT, ZT + 24], [-RT, RT, ZT + 24]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const at = (R, cx, cy, n = 24) => circ(R, n).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));

  // the base, then the low layer (post and shafts), the tray, the high layer (knob and handles)
  put(solid(g), prism(P, front, at(24, 0, 0, 48), at(22.8, 0, 0, 48), 0, 4));
  const low = mk("g", {}, g);
  const post = solid(low);
  put(post, prism(P, front, at(3, 0, 0), at(2, 0, 0), 4, ZT));
  const tray = solid(g);
  put(tray, prism(P, front, at(RT, 0, 0, 56), at(RT - 1.4, 0, 0, 56), ZT, ZT + TT));
  const high = mk("g", {}, g);
  const knob = solid(high);
  put(knob, prism(P, front, at(4.5, 0, 0), at(3.4, 0, 0), ZT + TT, ZT + TT + 4));

  const drivers = SIZES.map(([r, h], i) => {
    const shaft = mk("path", { class: "nf" }, low), grp = mk("g", {}, high);
    return { i, r, h, shaft, grp, fer: solid(grp), hdl: solid(grp), d: 0 };
  });
  drivers[0].hdl.sil.classList.add("hi");

  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const a0 = Math.round(th.x * 20) / 20;
    if (a0 === last) return;
    last = a0;
    for (const dv of drivers) {
      const a = ((a0 + dv.i * (360 / N)) * Math.PI) / 180, x = RH * Math.cos(a), y = RH * Math.sin(a);
      dv.d = x + y;
      const tipLen = 4 + dv.h * 0.9;
      dv.shaft.setAttribute("d", open([P(x, y, ZT), P(x, y, ZT - tipLen)]) + open([P(x - 0.8 * Math.sin(a), y + 0.8 * Math.cos(a), ZT - tipLen + 1.6), P(x, y, ZT - tipLen), P(x + 0.8 * Math.sin(a), y - 0.8 * Math.cos(a), ZT - tipLen + 1.6)]));
      const z0 = ZT + TT;
      put(dv.fer, prism(P, front, at(dv.r * 0.45, x, y, 12), at(dv.r * 0.3, x, y, 12), z0, z0 + 3));
      put(dv.hdl, prism(P, front, at(dv.r, x, y, 20), at(dv.r - 0.9, x, y, 20), z0 + 3, z0 + 3 + dv.h));
    }
    // paint order: far to near, in each layer
    drivers.map((dv) => ({ d: dv.d, el: dv.shaft })).concat([{ d: 0, el: post.g }]).sort((p, q) => p.d - q.d).forEach((o) => low.appendChild(o.el));
    drivers.map((dv) => ({ d: dv.d, el: dv.grp })).concat([{ d: 0, el: knob.g }]).sort((p, q) => p.d - q.d).forEach((o) => high.appendChild(o.el));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let t = null;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], ZT + TT), r = Math.hypot(x, y);
      if (r > 6 && r < 75) t = (Math.atan2(y, x) * 180) / Math.PI;
    }
    const goal = t ?? REST;
    th.t = th.t + ((((goal - th.t) % 360) + 540) % 360) - 180;
    read.textContent = t === null ? "rest" : Math.round(((goal % 360) + 360) % 360) + "°";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "screwdriverstand",
  means: "A screwdriver carousel: the tray turns until the favourite driver faces the pointer, wherever it is round the stand.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[96, 114], [304, 114], [200, 240], null],
  mount,
});
