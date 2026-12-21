/**
 * Glacier crossing: a block of glacier ice cut through to show a crevasse,
 * an aluminium ladder laid across its lips, anchor posts with a hand rope and
 * a pair of seracs beyond. The pointer, along the ice, opens or closes the
 * crack: its walls draw apart under the ladder. At rest the crack is part
 * open, the ladder bright. The slider is how quickly the ice moves.
 *
 * The pattern: a continuous gap (a spring); the hit is on the ground plane.
 */
const {
  Cam, clamp, fit, facing, lerp, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Y0 = 0, Y1 = 44, D = 30, CX = 60, CD = -24, WMIN = 3, WMAX = 44, REST = 12, VX = 0.61, VZ = 0.5, X0 = 0, X1 = 120;
const prof = (w, s = w / 2 - 6) => [[0, 2], [14, 4], [30, 3], [CX - w / 2, 1.5], [CX, CD], [CX + w / 2, 1.5], [92 + s, 3], [106 + s, 5], [120 + s, 2]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[X0, Y0, 0], [X1, Y1, -D], [X0, Y1, -D], [X1 + WMAX / 2 - 6, Y0, 0], [X1 + WMAX / 2 - 6, Y1, -D], [100, 10, 22]], 200, 166);
  const P = proj(C), front = facing(C);
  const q = (x, z, y) => P(x, y, z);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.5) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };

  function draw(w) {
    g.replaceChildren();
    const PR = prof(w), sh = w / 2 - 6, XE = X1 + sh;
    mk("path", { class: "nf sil", d: open(PR.map(([x, z]) => q(x, z, Y0))) }, g);
    for (let i = 0; i < PR.length - 1; i++) {
      const [ax, az] = PR[i], [bx, bz] = PR[i + 1];
      if (-(bz - az) * VX + (bx - ax) * VZ <= 0) continue;
      mk("path", { class: "lo", d: poly([q(ax, az, Y0), q(bx, bz, Y0), q(bx, bz, Y1), q(ax, az, Y1)]) }, g);
    }
    // seracs beyond the crack
    box(96 + sh, 6, 108 + sh, 16, 4, 18, 2.4, 1);
    box(84 + sh, 4, 92 + sh, 12, 3, 11, 2, 0.9);
    // anchor posts and the hand rope, then the ladder across the lips
    const L = CX - 25, R = CX + 25;
    mk("path", { class: "nf sil", d: seg(q(L - 4, 2.5, 30), q(L - 4, 12, 30)) + seg(q(R + 4, 2, 30), q(R + 4, 12, 30)) }, g);
    const rope = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16; rope.push(q(lerp(L - 4, R + 4, t), 11.5 - 4 * Math.sin(Math.PI * t), 30)); }
    mk("path", { class: "nf", d: open(rope) }, g);
    const lad = mk("g", {}, g), r1 = solid(lad), r2 = solid(lad);
    put(r1, prism(P, front, ...rings(L, 15, R, 16.6, 0.6, 0.3), 1.5, 3));
    let rg = "";
    for (let x = L + 3; x < R; x += 4) rg += seg(q(x, 2.6, 16.6), q(x, 2.6, 23.4));
    mk("path", { class: "nf", d: rg }, lad);
    put(r2, prism(P, front, ...rings(L, 23.4, R, 25, 0.6, 0.3), 1.5, 3));
    r1.sil.classList.add("hi"); r2.sil.classList.add("hi");
    // the section face: banded ice, the crevasse in the cut
    mk("path", { class: "sil", d: poly([q(X0, -D, Y1)].concat(PR.map(([x, z]) => q(x, z, Y1)), [q(XE, -D, Y1)])) }, g);
    let st = "";
    for (const z of [-7, -15]) { const k = z / CD; st += seg(q(X0, z, Y1), q(CX - (w / 2) * (1 - k), z, Y1)) + seg(q(CX + (w / 2) * (1 - k), z, Y1), q(XE, z, Y1)); }
    st += seg(q(X0, -23, Y1), q(XE, -23, Y1));
    mk("path", { class: "nf lo", d: st }, g);
    mk("path", { class: "sil", d: poly([q(XE, -D, Y0), q(XE, 2, Y0), q(XE, 2, Y1), q(XE, -D, Y1)]) }, g);
  }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  const B = register(stage, (dt) => { const m = stepS(sp, dt); if (Math.abs(sp.x - last) > 0.01) { last = sp.x; draw(sp.x); } return m; });
  bag.add(B.unregister);
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), on = x > X0 - 10 && x < X1 + 30 && y > Y0 - 12 && y < Y1 + 12;
      sp.t = on ? lerp(WMIN, WMAX, clamp((x - X0) / (X1 - X0), 0, 1)) : REST;
      read.textContent = on ? Math.round(sp.t * 10) + " cm" : "rest";
      B.wake();
    },
    leave: () => { sp.t = REST; read.textContent = "rest"; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  draw(REST); last = REST;
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "glacierhike",
  means: "A glacier block cut through a crevasse, a ladder and hand rope across it: the crack opens or closes with the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[145, 85], [251, 158], [262, 198], null],
  mount,
});
