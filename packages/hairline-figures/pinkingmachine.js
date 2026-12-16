/**
 * Pinking machine: a hand-cranked cutter, a back upright on a base plate
 * holding two toothed wheels one over the other, a strip of cloth running
 * between them with zigzag edges, and a crank on the upper shaft. The
 * pointer is how far the hand turns: along the cloth, the crank turns, both
 * wheels roll against each other and the cloth feeds through, on a spring.
 * At rest the crank stands a quarter turn round, bright. The slider is how
 * quickly it follows.
 *
 * The pattern: a continuous input on one angle; the hit is on the base's
 * plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, unproj, spring, stepS,
  disposer, flatDot, mk, open, place, pointer, put, register, solid,
} = HL;

const CX = 30, UZ = 33, LZ = 13, RU = 10, RL = 9, CLZ = 23, TEETH = 18, REST = 0.25, TURNS = 1.75;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-8, -6, 0], [66, 38, 0], [66, -6, 0], [-8, 38, 0], [14, 0, 50], [46, 0, 50], [CX, 40, UZ + 12], [CX, 40, UZ - 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => put(solid(g), prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1));
  box(-8, -6, 66, 38, 5, 1.6, 0, 3);
  box(14, -2, 46, 4, 3, 1, 3, 48);
  const ring = (x, y, z, r, n = 12) => { const p = []; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; p.push(P(x + r * Math.cos(t), y, z + r * Math.sin(t))); } return p; };
  const shaft = (z, y1) => mk("path", { class: "sil", d: poly(hull(ring(CX, 4, z, 1.6).concat(ring(CX, y1, z, 1.6)))) }, g);
  const toothed = (z, R, a, y) => { const p = []; for (let i = 0; i < TEETH * 2; i++) { const t = a + (i / (TEETH * 2)) * Math.PI * 2, r = i % 2 ? R - 2 : R; p.push(P(CX + r * Math.cos(t), y, z + r * Math.sin(t))); } return p; };
  const wheel = () => { const back = mk("path", { class: "lo" }, g), face = mk("path", { class: "sil" }, g), hub = mk("path", { class: "nf lo" }, g); return { back, face, hub }; };
  shaft(LZ, 20);
  const lower = wheel();
  // the cloth, fed along x between the wheels
  const cloth = mk("path", { class: "" }, g);
  shaft(UZ, 34);
  const upper = wheel();
  const crank = mk("path", { class: "sil hi" }, g), knob = mk("path", { class: "sil hi" }, g);
  place(flatDot(g, C, 1.2, "dot m"), P(CX, 34, UZ));

  const sp = spring(REST * Math.PI * 2, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function drawWheel(w, z, R, a) {
    w.back.setAttribute("d", poly(toothed(z, R, a, 12)));
    w.face.setAttribute("d", poly(toothed(z, R, a, 17)));
    w.hub.setAttribute("d", poly(ring(CX, 17, z, 3, 16)));
  }
  function draw() {
    const a = sp.x;
    if (Math.abs(a - last) < 1e-4) return;
    last = a;
    drawWheel(lower, LZ, RL, (-a * RU) / RL);
    drawWheel(upper, UZ, RU, a);
    // the cloth slides along x as the wheels roll; its edges are pinked
    const off = ((a * RU) % 6 + 6) % 6, edge = (y, dir) => { const p = []; for (let x = -6; x <= 64; x += 3) { const k = Math.round((x + off) / 3); p.push(P(x, y + (k % 2 ? 1.4 : 0) * dir, CLZ)); } return p; };
    const e1 = edge(9, -1), e2 = edge(23, 1).reverse();
    cloth.setAttribute("d", poly(e1.concat(e2)));
    const hx = CX + 10 * Math.cos(-a), hz = UZ + 10 * Math.sin(-a);
    crank.setAttribute("d", poly(hull(ring(CX, 34, UZ, 2.4).concat(ring(hx, 34, hz, 2)).concat(ring(CX, 36, UZ, 2.4)).concat(ring(hx, 36, hz, 2)))));
    const kr = (y) => { const p = []; for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; p.push(P(hx + 1.8 * Math.cos(t), y, hz + 1.8 * Math.sin(t))); } return p; };
    knob.setAttribute("d", poly(hull(kr(36).concat(kr(44)))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let out = "rest";
    sp.t = REST * Math.PI * 2;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x > -14 && x < 72 && y > -10 && y < 46) {
        const t = clamp((x + 8) / 74, 0, 1);
        sp.t = (REST + (TURNS - REST) * t) * Math.PI * 2;
        out = Math.round(20 + 100 * t) + " rpm";
      }
    }
    read.textContent = out;
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "pinkingmachine",
  means: "A hand-cranked pinking machine: along the cloth the pointer turns the crank, the toothed wheels roll and the cloth feeds through.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[124, 198], [173, 223], [241, 242], null],
  mount,
});
