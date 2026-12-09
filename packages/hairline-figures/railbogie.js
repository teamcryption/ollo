/**
 * Railway bogie: two wheelsets on a pair of rails, axle boxes at their ends,
 * coil springs on the boxes carrying the side frames and the transom. The
 * pointer, read left to right, loads the bogie and rolls it: the springs
 * compress, the frame settles, and the wheels turn. At rest it is lightly
 * loaded, the near side frame bright. The slider is how stiffly it follows.
 *
 * The pattern: one continuous reach (cokepusher); the hit is a fixed screen
 * band taken from the rest pose.
 */
const { Cam, circ, clamp, fit, hull, open, poly, prism, proj, facing, rings, run, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const AX = [-28, 28], WY = 19, RW = 12, REST = 0.25, CMAX = 5;
const V = [0.6124, 0.6124, 0.5], dot = (a) => a[0] * V[0] + a[1] * V[1] + a[2] * V[2];
function tsolid(P, T, ring, inner, w0, w1) {
  const o = T([0, 0, 0]), dir = (v) => T(v).map((x, i) => x - o[i]);
  const at = (rg, w) => rg.map((q) => P(...T([q.u, q.v, w])));
  const w = dot(dir([0, 0, 1])) > 0 ? w1 : w0;
  return { sil: poly(hull(at(ring, w0).concat(at(ring, w1)))), crease: open(at(run(inner, (q) => dot(dir([q.nu, q.nv, 0])) > 0), w)), w, at };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-58, -21, -3], [58, 21, -3], [58, -21, -3], [-58, 21, -3], [-46, -28, 33], [46, 28, 33]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.6) => prism(P, front, ...rings(x0, y0, x1, y1, r, 0.8), z0, z1);
  const wheel = (x, y) => {
    const s = solid(g), hub = mk("path", { class: "nf lo" }, s.g), hole = mk("path", { class: "nf" }, s.g);
    const k = tsolid(P, (p) => [x + p[0], p[2], RW + p[1]], circ(RW, 36), circ(RW - 1.2, 36), y - 1.5, y + 1.5);
    put(s, k);
    hub.setAttribute("d", poly(k.at(circ(4, 20), k.w)));
    return (th) => hole.setAttribute("d", poly(k.at(circ(1.6, 12).map((q) => ({ ...q, u: q.u + 7.5 * Math.cos(th), v: q.v + 7.5 * Math.sin(th) })), k.w)));
  };
  const side = (y) => {
    const boxes = AX.map((x) => put(solid(g), box(x - 4, y - 3, x + 4, y + 3, 7, 17)));
    const springs = AX.map((x) => ({ x, el: mk("path", { class: "nf" }, g) }));
    return { y, springs, frame: solid(g) };
  };
  put(solid(g), box(-58, -21, 58, -17, -3, 0, 1));
  const far = side(-25);
  const turns = AX.map((x) => wheel(x, -WY));
  AX.forEach((x) => put(solid(g), tsolid(P, (p) => [x + p[0], p[2], RW + p[1]], circ(2.5, 16), circ(1.8, 16), -24, 24)));
  const transom = solid(g);
  put(solid(g), box(-58, 17, 58, 21, -3, 0, 1));
  turns.push(...AX.map((x) => wheel(x, WY)));
  const near = side(25);
  near.frame.sil.classList.add("hi");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const u = clamp(sp.x, 0, 1), c = u * CMAX, th = u * 3 * Math.PI;
    for (const s of [far, near]) {
      put(s.frame, box(-46, s.y - 3, 46, s.y + 3, 27 - c, 33 - c));
      for (const { x, el } of s.springs) {
        const pts = [];
        for (let i = 0; i <= 56; i++) { const t = (i / 56) * 5 * 2 * Math.PI; pts.push(P(x + 2.8 * Math.cos(t), s.y + 2.8 * Math.sin(t), 17 + ((10 - c) * i) / 56)); }
        el.setAttribute("d", open(pts));
      }
    }
    put(transom, box(-6, -22, 6, 22, 25 - c, 31 - c));
    turns.forEach((f) => f(th));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const L0 = P(-58, 21, 0)[0], L1 = P(58, -21, 0)[0], T0 = P(-46, -28, 33)[1] - 10, T1 = P(58, 21, -3)[1] + 10;
  const set = (u, rest) => { sp.t = u; read.textContent = rest ? "rest" : Math.round(u * CMAX * 8) + " mm"; B.wake(); };
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (sx < L0 - 10 || sx > L1 + 10 || sy < T0 || sy > T1) return set(REST, 1);
      set(clamp((sx - L0) / (L1 - L0), 0, 1));
    },
    leave: () => set(REST, 1),
  }));
  bag.add(() => svg.replaceChildren());
  draw(); set(REST, 1);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "railbogie",
  means: "A railway bogie on its rails: as the pointer crosses it, the coil springs compress under the frame and the wheelsets turn.",
  rules: [1, 3, 4, 5],
  range: [0.5, 1, 1.6],
  tour: [[110, 180], [200, 190], [299, 160], null],
  mount,
});
