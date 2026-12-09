/**
 * Grape destemmer: a long open hopper narrowing to a trough, on two stands,
 * with an auger running its length and a spout at the far end. The pointer
 * sets the drive: further along the hopper the auger turns faster, its
 * flights roll round on a spring, and the stems it strips are thrown further
 * from the spout. At rest a few stems lie at the spout, and the spout is
 * bright. The slider is the top speed.
 *
 * The pattern: one continuous value read along one axis of a fixed plane.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -46, X1 = 42, Z0 = 30, Z1 = 52, AZ = 48, AR = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[X0 - 2, -18, Z1], [X0 - 2, 18, Z1], [X1 + 2, -18, Z1], [X1 + 2, 18, Z1], [-36, -5, 0], [-36, 5, 0], [32, 5, 0], [108, 0, 12], [108, 0, 46]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.6) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const at = (ring, z) => ring.map((q) => P(q.u, q.v, z));

  // stands, then the hopper (a trough foot widening to its rim), the auger seen through its mouth, the spout
  box(-38, -4, -33, 4, 0, Z0 + 1);
  box(28, -4, 33, 4, 0, Z0 + 1);
  const foot = rrect(X0 + 4, -5, X1 - 4, 5, 4, 4), rim = rrect(X0, -18, X1, 18, 4, 4), lip = rrect(X0 + 1.6, -16.4, X1 - 1.6, 16.4, 2.6, 4);
  const hop = solid(g);
  hop.sil.setAttribute("d", poly(hull(at(foot, Z0).concat(at(rim, Z1)))));
  hop.cr.setAttribute("d", poly(at(lip, Z1)));
  mk("path", { d: seg(P(X0 + 2, 0, AZ), P(X1 - 2, 0, AZ)), class: "nf lo" }, g);
  const flights = mk("path", { class: "nf sil" }, g);
  const spout = box(X1 - 2, -6, X1 + 14, 6, 36, 46, 2, 0.8);
  spout.sil.classList.add("hi");
  const stems = mk("path", { class: "nf sil" }, g);

  const sp = spring(0);
  let last = NaN;
  function draw(v) {
    const r = Math.round(v * 400) / 400;
    if (r === last) return;
    last = r;
    const a0 = r * Math.PI * 4;
    let d = "";
    for (let k = 0; k < 9; k++) {
      const pts = [];
      for (let j = 0; j <= 10; j++) {
        const t = (j / 10) * Math.PI, x = X0 + 6 + k * 9.6 + (j / 10) * 4.8 - ((a0 / (Math.PI * 2)) % 1) * 9.6;
        if (x < X0 + 4 || x > X1 - 4) continue;
        pts.push(P(x, AR * Math.cos(t), AZ + AR * Math.sin(t)));
      }
      if (pts.length > 1) d += open(pts);
    }
    flights.setAttribute("d", d);
    let s = "";
    for (let i = 0; i < 4; i++) {
      const x = X1 + 17 + i * 3 + r * (6 + i * 12), z = 40 - i * 2 - r * (4 + i * 6), y = (i % 2 ? 3 : -3) * (1 + r), b = 0.6 + i * 0.9 + r * 3;
      s += seg(P(x, y, z), P(x + 5 * Math.cos(b), y, z + 5 * Math.sin(b)));
    }
    stems.setAttribute("d", s);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, Z0);
    if (x < -70 || x > 90 || Math.abs(y) > 45) return -1;
    return clamp((x + 56) / 110, 0.1, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? 0 : p;
    spout.sil.classList.toggle("hi", p < 0);
    hop.sil.classList.toggle("hi", p >= 0);
    read.textContent = p < 0 ? "rest" : Math.round(p * top) + " rpm";
    B.wake();
  }
  set(-1);
  draw(0);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "grapedestemmer",
  means: "A grape destemmer: the pointer along the hopper turns the auger faster, and stems are thrown further from the spout.",
  rules: [1, 3, 5, 8],
  range: [200, 400, 600],
  tour: [[140, 80], [163, 104], [262, 167], null],
  mount,
});
