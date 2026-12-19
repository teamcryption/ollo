/**
 * Lawn scarifier: a push machine, a rounded housing on four wheels, a push
 * handle rising behind, and at the front, under a short hood, the blade drum
 * with its rows of tines. The nearer the pointer, the lower the drum drops
 * into the turf and the further its tines turn. At rest the drum is raised a
 * little, bright. The slider is the reach.
 *
 * The pattern: one spring on a falloff from the pointer (terrain), hit on the
 * floor's plane.
 */
const {
  Cam, facing, fit, hull, poly, prism, proj, rings, seg, unproj, clamp, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DX = 52, DR = 5.5, TIP = 9, REST = 4;
const zOf = (mm) => 15 - mm * 0.55;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-30, 0, 60], [-30, 30, 60], [62, -4, -4], [62, 37, -4], [0, 37, 0], [40, -4, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the handle, behind everything
  const hp = [];
  for (const y of [5, 25]) hp.push(seg(P(2, y, 22), P(-28, y, 58)));
  hp.push(seg(P(-28, 3, 58), P(-28, 27, 58)), seg(P(-15, 5, 41), P(-15, 25, 41)));
  mk("path", { d: hp.join(""), class: "nf sil" }, g);
  const wheel = (cx, y0, y1) => {
    const ring = (y, r) => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; return P(cx + r * Math.cos(a), y, 7 + r * Math.sin(a)); });
    const s = solid(g);
    put(s, { sil: poly(hull(ring(y0, 7).concat(ring(y1, 7)))), crease: poly(ring(y1, 3)) });
  };
  wheel(6, -4, 0); wheel(34, -4, 0);
  const [hr, hi] = rings(0, 1, 42, 29, 6, 1.8);
  put(solid(g), prism(P, front, hr, hi, 8, 24));
  const back = mk("path", { class: "nf" }, g);
  const drum = solid(g), blades = mk("path", { class: "nf lo" }, g);
  drum.sil.classList.add("hi");
  const [dr, di] = rings(40, 2, 56, 28, 4, 1.4);
  put(solid(g), prism(P, front, dr, di, 21, 25));
  wheel(6, 30, 34); wheel(34, 30, 34);
  const arms = mk("path", { class: "nf sil" }, g);

  const sp = spring(REST), rot = spring(0.3);
  let drawn = "";
  function draw() {
    const zc = zOf(sp.x), r = rot.x, key = zc.toFixed(3) + r.toFixed(3);
    if (key === drawn) return;
    drawn = key;
    const end = (y, rr) => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; return P(DX + rr * Math.cos(a), y, zc + rr * Math.sin(a)); });
    put(drum, { sil: poly(hull(end(2, DR).concat(end(28, DR)))), crease: poly(end(28, DR - 1.5)) });
    const bk = [], fr = [];
    for (let k = 0; k < 8; k++) {
      const a = r + (k / 8) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), out = c + s * 0.7 > -0.2 ? fr : bk;
      for (const y of [5, 10, 15, 20, 25]) out.push(seg(P(DX + DR * c, y, zc + DR * s), P(DX + TIP * c, y, zc + TIP * s)));
      if (out === fr) out.push(seg(P(DX + DR * c, 3, zc + DR * s), P(DX + DR * c, 27, zc + DR * s)));
    }
    back.setAttribute("d", bk.join(""));
    blades.setAttribute("d", fr.join(""));
    arms.setAttribute("d", seg(P(46, 30, 23), P(DX, 30, zc)) + seg(P(DX, 28, zc), P(DX, 30, zc)));
  }
  const B = register(stage, (dt) => { const a = stepS(sp, dt), b = stepS(rot, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function near(p) {
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x - DX, y - 15), R = 80 * reach;
      if (d < R) {
        const t = clamp(1.1 - d / R, 0.1, 1), mm = Math.round(3 + 12 * t);
        sp.t = mm; rot.t = 0.3 + t * 2.4;
        read.textContent = mm + " mm";
        B.wake();
        return;
      }
    }
    sp.t = REST; rot.t = 0.3;
    read.textContent = "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: near, leave: () => near(null) }));
  bag.add(() => svg.replaceChildren());
  near(null);
  draw();
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "scarifier",
  means: "A push lawn scarifier: the blade drum drops deeper and its tines turn further as the pointer nears.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.4],
  tour: [[264, 251], [200, 230], [235, 272], null],
  mount,
});
