/**
 * Dough moulder: a bakery moulder, a cabinet with a belt along its top and
 * a sheeting roller held over the belt between two cheeks. The pointer feeds
 * a piece of dough along the belt by how far across the machine it is: the
 * round piece reaches the roller, passes under it and comes out long and
 * flat, the roller turning as it goes. At rest the piece waits on the
 * infeed, bright. The slider is how long the sheeted piece comes out.
 *
 * The pattern: one continuous value; the pick is the pointer's x against the
 * cabinet's resting corners on screen, which never move.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 76, D = 30, H = 24, TZ = H + 2, G = 3, RR = 7, XR = 38, AZ = TZ + G + RR, REST = 0.12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let long = value;
  const C = Cam(45, 0.5, 3.3);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [XR - 6, -1, AZ + RR + 2], [XR + 6, D + 1, AZ + RR + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };
  const loop = (y) => { const pts = []; for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; pts.push(P(XR + RR * Math.cos(a), y, AZ + RR * Math.sin(a))); } return pts; };

  // cabinet, belt, far cheek; the dough and the roller trade places; near cheek last
  block(0, 0, W, D, 5, 1.6, 0, H);
  block(2, 4, W - 2, D - 4, 3, 1.2, H, TZ);
  mk("path", { class: "nf lo", d: seg(P(XR, 4, TZ), P(XR, D - 4, TZ)) }, g);
  block(XR - 6, -1, XR + 6, 3, 2, 0.8, H, AZ + RR + 2);
  const doughG = mk("g", {}, g), dough = solid(doughG);
  dough.sil.classList.add("hi");
  const rollG = mk("g", {}, g);
  mk("path", { class: "sil", d: poly(hull(loop(3).concat(loop(D - 3)))) }, rollG);
  const mark = mk("path", { class: "nf lo" }, rollG);
  block(XR - 6, D - 3, XR + 6, D + 1, 2, 0.8, H, AZ + RR + 2);

  const sp = spring(REST, { eps: 0.002 });
  let drawn = NaN, after = null;
  function draw() {
    if (sp.x === drawn) return;
    drawn = sp.x;
    const f = clamp(sp.x, 0, 1), p = clamp((f - 0.3) / 0.35, 0, 1);
    const len = lerp(11, long, p), h = lerp(8, G, p), wd = lerp(13, 18, p), cx = lerp(12, W - 6 - long / 2, f);
    const x0 = clamp(cx - len / 2, 3, W - 3 - len);
    block(x0, D / 2 - wd / 2, x0 + len, D / 2 + wd / 2, Math.min(5, h + 1), 0.9, TZ, TZ + h, dough);
    const past = x0 + len / 2 > XR;
    if (past !== after) { after = past; if (past) doughG.before(rollG.nextSibling); else doughG.before(rollG); }
    const th = -f * Math.PI * 4;
    mark.setAttribute("d", [0, Math.PI].map((o) => { const c = Math.cos(th + o), s = Math.sin(th + o); return c * 0.612 + s * 0.5 > 0.1 ? seg(P(XR + RR * c, 4, AZ + RR * s), P(XR + RR * c, D - 4, AZ + RR * s)) : ""; }).join(""));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  /** How far across the machine the pointer is, against its resting corners on screen. */
  const xL = P(0, D, 0)[0], xR = P(W, 0, 0)[0], yT = P(XR, 0, AZ + RR + 2)[1] - 10, yB = P(W, D, 0)[1] + 10;
  let over = null;
  function retarget() {
    sp.t = over === null ? REST : over;
    const p = clamp((sp.t - 0.3) / 0.35, 0, 1);
    read.textContent = over === null ? "rest" : (lerp(11, long, p) / 4).toFixed(1) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { over = sx > xL - 10 && sx < xR + 10 && sy > yT && sy < yB ? clamp((sx - xL) / (xR - xL), 0, 1) : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { long = v; drawn = NaN; draw(); if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "doughmoulder",
  means: "A dough moulder: the pointer feeds a round piece of dough along the belt, under the roller, and out long and flat.",
  rules: [1, 3, 5, 8],
  range: [22, 28, 32],
  tour: [[110, 185], [180, 170], [251, 152], null],
  mount,
});
