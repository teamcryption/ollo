/**
 * Hydroponic rack: four posts holding three long growing channels, one
 * above another, each with a row of plants in cups, over a nutrient tank
 * on the floor. The pointer says which way the water should run: the
 * channels tip toward it, their far ends rising, and the outlet on the
 * top channel's low end is bright. At rest the channels lean gently left,
 * the top one bright. The slider is the most they tip.
 *
 * The pattern: one value from the pointer (spring) tipping every channel.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, place, put, register, solid,
} = HL;

const L = 50, PX = 53, PY = 9, LV = [20, 37, 54], PL = [-33, -11, 11, 33], REST = 0.035, SM = 0.09;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-PX - 2, -PY - 2, 0], [PX + 2, PY + 2, 0], [PX + 2, -PY - 2, 0], [-PX - 2, PY + 2, 0], [-PX, 0, 66], [PX, 0, 66]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const post = (x, y) => { const [r, i] = rings(x - 1.6, y - 1.6, x + 1.6, y + 1.6, 1, 0.5); put(solid(g), prism(P, front, r, i, 0, 64)); };
  post(-PX, -PY); post(PX, -PY);
  const [tr, ti] = rings(-40, -10, 40, 10, 4, 1.4), tank = solid(g);
  put(tank, prism(P, front, tr, ti, 0, 10));
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(3, 16).map((q) => ({ ...q, u: q.u + 28, v: q.v })), 10)) }, tank.g);

  const sec = fillet([[-6, -2.5], [6, -2.5], [6, 2.5], [-6, 2.5]], [1.5, 1.5, 1.5, 1.5], 3);
  const chans = LV.map((zc) => {
    const grp = mk("g", {}, g), s = solid(grp), plants = mk("path", {}, grp);
    const drip = mk("circle", { class: "dot off", r: 2.2 }, grp);
    return { zc, s, plants, drip };
  });
  post(-PX, PY); post(PX, PY);

  const tilt = spring(REST);
  let last = NaN, low = -1;
  function draw(t) {
    if (t === last) return;
    last = t;
    for (const c of chans) {
      const z = (x) => c.zc + t * x;
      const end = (x) => sec.map(([y, dz]) => P(x, y, z(x) + dz));
      c.s.sil.setAttribute("d", poly(hull(end(-L).concat(end(L)))));
      c.s.cr.setAttribute("d", seg(P(-L + 1, 4.6, z(-L + 1) + 2.5), P(L - 1, 4.6, z(L - 1) + 2.5)) + poly(sec.map(([y, dz]) => P(L, y * 0.8, z(L) + dz * 0.6))));
      let d = "";
      for (const x of PL) {
        const zt = z(x) + 2.5;
        d += poly(ringAt(P, circ(2.4, 12).map((q) => ({ ...q, u: q.u + x, v: q.v })), zt));
        for (const s of [-1, 1]) {
          const leaf = [];
          for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; leaf.push(P(x + s * (3 + 3 * Math.cos(a)), 1.6 * Math.sin(a), zt + 3 + 2 * (1 + s * 0.2) * (1 + Math.cos(a)) * 0.8)); }
          d += poly(leaf);
        }
      }
      c.plants.setAttribute("d", d);
      const lx = t > 0 ? -L : L;
      place(c.drip, P(lx, 0, z(lx) - 5));
    }
  }

  const B = register(stage, (dt) => { const m = stepS(tilt, dt); draw(tilt.x); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const t = over === null ? REST : -clamp(over / 60, -1, 1) * SM * amp;
    tilt.t = t;
    chans.forEach((c, k) => {
      c.s.sil.classList.toggle("hi", over === null && k === 2);
      c.drip.setAttribute("class", over === null ? "dot off" : k === 2 ? "dot" : "dot m");
    });
    read.textContent = over === null ? "rest" : Math.round(Math.abs(t) * 1000) + " l/h";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = Math.abs(x - y) > 150 ? null : x - y; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  retarget();
  return { set: (v) => { amp = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "hydroponicrack",
  means: "A hydroponic rack: three planted channels tip toward the pointer so the nutrient water runs that way.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[120, 125], [274, 136], [292, 213], null],
  mount,
});
