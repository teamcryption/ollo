/**
 * Soap cutter: a loaf of soap on a slotted base board, under a wire harp
 * hinged along the board's back edge. The pointer's height swings the harp
 * down through the loaf, its wires slicing it into bars, each cut showing on
 * the loaf's top and front as the wires pass. At rest the harp stands raised
 * and leaning back, bright. The slider is how far the harp may swing.
 *
 * The pattern: a continuous reach on one spring; the hit is the pointer's
 * screen height. The harp is drawn only where the loaf does not hide it.
 */
const {
  Cam, clamp, facing, fit, lerp, open, poly, prism, proj, put, rings, seg, spring, stepS,
  disposer, mk, pointer, register, solid,
} = HL;

const BX = 84, BY0 = -10, BY1 = 46, BZ = 6, LX0 = 10, LX1 = 74, LY0 = 8, LY1 = 32, LZ = 26;
const HY = -4, HZ = 8, L = 52, AX = [7, 77], WX = [20.7, 31.3, 42, 52.7, 63.3], UP = 1.38, REST = 0;
const LO = [LX0, LY0, BZ], HI = [LX1, LY1, LZ];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[0, BY0, 0], [BX, BY1, 0], [BX, BY0, 0], [0, BY1, 0], [0, HY + L * Math.cos(UP), HZ + L * Math.sin(UP)], [BX, HY + L * Math.cos(UP), HZ + L * Math.sin(UP)]], 200, 168);
  const P = proj(C), front = facing(C);
  const o = P(0, 0, 0), q = P(1, 1, 0), zz = P(0, 0, 1), V = [1, 1, (q[1] - o[1]) / (o[1] - zz[1])];
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };

  // the base board with a slot under each wire, the hinge blocks, the loaf
  box(0, BY0, BX, BY1, 0, BZ, 4, 1.6);
  mk("path", { class: "nf lo", d: WX.map((x) => seg(P(x, LY1 + 2, BZ), P(x, BY1 - 3, BZ)) + seg(P(x, BY0 + 3, BZ), P(x, LY0 - 2, BZ))).join("") }, g);
  AX.forEach((x, k) => box(k ? x : x - 6, HY - 4, k ? x + 6 : x, HY + 4, BZ, HZ + 3, 1.5, 0.6));
  box(LX0, LY0, LX1, LY1, BZ, LZ, 2.5, 1);
  const cuts = mk("path", { class: "nf lo" }, g), wires = mk("path", { class: "nf" }, g), harp = mk("path", { class: "nf sil hi" }, g);

  // is a world point hidden by the loaf? a ray toward the camera, against its box
  function hidden(p) {
    let t0 = 1e-3, t1 = 1e9;
    for (let k = 0; k < 3; k++) {
      let a = (LO[k] - p[k]) / V[k], b = (HI[k] - p[k]) / V[k];
      if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, b);
    }
    return t0 <= t1;
  }
  // a straight line, as polylines through its visible samples
  function line(A, B) {
    let d = "", run = [];
    for (let i = 0; i <= 32; i++) {
      const p = [0, 1, 2].map((k) => lerp(A[k], B[k], i / 32));
      if (hidden(p)) { if (run.length > 1) d += open(run); run = []; } else run.push(P(...p));
    }
    return d + (run.length > 1 ? open(run) : "");
  }

  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const at = (x, u) => [x, HY + u * Math.cos(a), HZ + u * Math.sin(a)];
    harp.setAttribute("d", line(at(AX[0], 0), at(AX[1], 0)) + line(at(AX[0], L), at(AX[1], L)) + AX.map((x) => line(at(x, 0), at(x, L))).join(""));
    wires.setAttribute("d", WX.map((x) => line(at(x, 0), at(x, L))).join(""));
    // the cuts so far: on the top, behind where the wire crosses it; down the front, above it
    const yTop = HY + (LZ - HZ) / Math.tan(a), zFront = HZ + (LY1 - HY) * Math.tan(a);
    let d = "";
    WX.forEach((x) => {
      if (yTop > LY0) d += seg(P(x, LY0, LZ), P(x, Math.min(LY1, yTop), LZ));
      if (zFront < LZ) d += seg(P(x, LY1, LZ), P(x, LY1, Math.max(BZ, zFront)));
    });
    cuts.setAttribute("d", d);
  }
  const angle = (t) => lerp(UP, 0.001, t);
  const sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(angle(sp.x)); return m; });
  bag.add(B.unregister);
  draw(angle(REST));
  read.textContent = "rest";

  const yTop = P(42, HY, HZ + L)[1], yBot = P(42, LY1, BZ)[1];
  const touch = Math.atan2(LZ - HZ, LY0 - HY);
  function move([sx, sy]) {
    if (Math.abs(sx - 200) > 160 || sy < 10 || sy > 312) return leave();
    const t = clamp((sy - yTop) / (yBot - yTop), 0.04, 1) * lerp(0.6, 1, reach);
    sp.t = t;
    const f = clamp((touch - angle(t)) / touch, 0, 1);
    read.textContent = f > 0.98 ? "6 bars" : "cut " + Math.round(f * 100) + "%";
    B.wake();
  }
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "soapcutter",
  means: "A soap cutter: a hinged wire harp swings down through a loaf of soap as far as the pointer, slicing it into bars.",
  rules: [1, 3, 5, 6, 8],
  range: [0, 1, 1],
  tour: [[220, 120], [176, 202], [200, 165], null],
  mount,
});
