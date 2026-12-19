/**
 * Cartesian diver: a capped glass bottle of water with a small glass diver
 * floating inside it, a weight ring at its foot and a pocket of air above
 * its inner water line. The pointer is the squeeze: the lower it holds on the
 * bottle, the harder the squeeze, and the diver sinks on a spring toward the
 * base while the water climbs inside it. At rest it floats under the surface.
 * The slider is how hard the squeeze can be.
 *
 * The pattern: a continuous depth (spring) from the pointer's screen height
 * against the bottle's rest pose, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, prism, proj, ringAt, run, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const R = 17, ZB = 66, ZS = 80, ZN = 92, RN = 7, ZW = 62, TOP = 46, LOW = 3, REST = 0.06;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [0, 0, ZN + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const body = circ(R, 56), neck = circ(RN, 32);
  mk("path", { class: "nf sil", d: poly(hull(ringAt(P, body, 0).concat(ringAt(P, body, ZB), ringAt(P, neck, ZS), ringAt(P, neck, ZN)))) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(circ(R - 1.6, 56), front), 1.6)) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(R - 0.4, 56), ZW)) }, g);
  put(solid(g), prism(P, front, circ(RN + 1.4, 32), circ(RN + 0.2, 32), ZN, ZN + 8));
  // the diver: weight ring, glass body, bulb tip, inner water line, bubble
  const ring = solid(g), dv = solid(g), tip = solid(g);
  const wl = mk("path", { class: "nf lo" }, g), bub = flatDot(g, C, 1.3, "dot m");
  dv.sil.classList.add("hi");
  const sp = spring(REST);
  let last = NaN, on = false;

  function draw() {
    const s = Math.round(sp.x * 1000) / 1000;
    if (s === last) return;
    last = s;
    const z = lerp(TOP, LOW, s);
    put(ring, prism(P, front, circ(5.3, 24), circ(4.4, 24), z, z + 2.4));
    put(dv, prism(P, front, circ(4.3, 24), circ(3.3, 24), z + 2.4, z + 13));
    put(tip, prism(P, front, circ(2, 16), null, z + 13, z + 16));
    wl.setAttribute("d", open(ringAt(P, run(circ(4.1, 24), front), z + 5 + 4 * s)));
    place(bub, P(0, 0, z + 10.5));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const cx = P(0, 0, 0)[0], yTop = P(0, 0, ZW)[1], yBot = P(0, 0, 8)[1];
  const y0 = P(0, 0, ZN + 8)[1] - 12, y1 = P(R, R, 0)[1] + 16;
  function aim(pt) {
    on = !!pt && Math.abs(pt[0] - cx) < 64 && pt[1] > y0 && pt[1] < y1;
    const s = on ? clamp((pt[1] - yTop) / (yBot - yTop), 0, 1) * most : REST;
    sp.t = s;
    read.textContent = on ? Math.round(s * 18) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; }, destroy: bag.dispose };
}

hairline({
  name: "cartesiandiver",
  means: "A Cartesian diver: the lower the pointer squeezes the bottle, the deeper the little glass diver sinks.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[200, 140], [200, 200], [200, 250], null],
  mount,
});
