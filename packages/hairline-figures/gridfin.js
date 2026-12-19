/**
 * Grid fin: the top of a rocket stage with one lattice fin on a hinge block.
 * Stowed, the fin hangs flat against the stage; the pointer moving out from
 * the stage unfolds it on a spring, up to straight out at 90°. At rest it is
 * a little open, its frame bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous angle (a spring on one number); the hit is a
 * band of screen x measured on the rest pose, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 22, TOPZ = 86, HZ = 76, FW = 34, FL = 32, DEP = 4, AZ = 20, AMAX = 90, AREST = 32;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  const d = [Math.cos(rad(AZ)), Math.sin(rad(AZ)), 0], t = [-d[1], d[0], 0], H = R + 6;
  const tipOut = H + FL;
  fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [0, 0, TOPZ + 4],
    [tipOut * d[0] + t[0] * FW / 2, tipOut * d[1] + t[1] * FW / 2, HZ], [tipOut * d[0] - t[0] * FW / 2, tipOut * d[1] - t[1] * FW / 2, HZ]], 200, 172);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(R, 72), circ(R - 1.4, 72), 0, TOPZ));
  const band = circ(R, 72);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(band, front), 30)) + open(ringAt(P, run(band, front), 58)) }, g);
  put(solid(g), prism(P, front, circ(R - 6, 48), circ(R - 7, 48), TOPZ, TOPZ + 4));
  put(solid(g), prism(P, front, ...rings(R - 2, -9, H, 9, 1.5, 0.6).map((r) => turn(r, rad(AZ))), HZ - 5, HZ + 4));

  const frame = mk("path", { class: "nf sil" }, g), inner = mk("path", { class: "nf lo" }, g), lat = mk("path", { class: "nf lo" }, g);
  frame.classList.add("hi");
  let drawn = NaN;
  function draw(phi) {
    if (Math.abs(phi - drawn) < 0.01) return;
    drawn = phi;
    const f = rad(phi), e = [Math.sin(f) * d[0], Math.sin(f) * d[1], -Math.cos(f)], n = [Math.cos(f) * d[0], Math.cos(f) * d[1], Math.sin(f)];
    const Q = (s, b, o = 0) => P(H * d[0] + s * e[0] + b * t[0] + o * n[0], H * d[1] + s * e[1] + b * t[1] + o * n[1], HZ + s * e[2] + b * t[2] + o * n[2]);
    const rect = (o, i) => [Q(i, -FW / 2 + i, o), Q(FL - i, -FW / 2 + i, o), Q(FL - i, FW / 2 - i, o), Q(i, FW / 2 - i, o)];
    frame.setAttribute("d", poly(hull(rect(0, 0).concat(rect(DEP, 0)))));
    inner.setAttribute("d", poly(rect(DEP, 1.8)) + poly(rect(0, 1.8)));
    const L = [], w = FW / 2 - 1.8, s0 = 1.8, s1 = FL - 1.8;
    for (let c = -w - (s1 - s0); c <= w; c += 5) {
      // lines s - s0 = b - c and s - s0 = -(b + c), clipped to the inner rectangle
      const b0 = Math.max(-w, c), b1 = Math.min(w, c + (s1 - s0));
      if (b1 > b0) L.push(seg(Q(s0 + b0 - c, b0, DEP / 2), Q(s0 + b1 - c, b1, DEP / 2)), seg(Q(s0 + b0 - c, -b0, DEP / 2), Q(s0 + b1 - c, -b1, DEP / 2)));
    }
    lat.setAttribute("d", L.join(""));
  }

  const sp = spring(AREST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const x0 = P(0, 0, HZ)[0], x1 = P(tipOut * d[0], tipOut * d[1], HZ)[0];
  const yT = P(0, 0, TOPZ + 4)[1] - 30, yB = P(R, R, 0)[1] + 10;
  function aim(phi) {
    sp.t = phi == null ? AREST : phi;
    read.textContent = phi == null ? "rest" : Math.round(phi) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const inside = p[0] > x0 - 70 && p[0] < x1 + 40 && p[1] > yT && p[1] < yB;
      aim(inside ? Math.round(clamp((p[0] - x0) / (x1 - x0), 0, 1) * AMAX) : null);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "gridfin",
  means: "A rocket stage's lattice grid fin: move out from the stage and the fin unfolds from stowed to straight out, 0° to 90°.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[175, 140], [256, 157], [218, 150], null],
  mount,
});
