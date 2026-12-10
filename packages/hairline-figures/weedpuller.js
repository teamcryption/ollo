/**
 * Weed puller: a stand-up weeder on a disc of soil, a shaft with a T-handle
 * and a foot pedal, four claws round a hub at its foot, and a weed in the
 * ground under them. The pointer's height over the soil is how far the tool
 * pulls: the claws close round the root as it lifts, and the weed comes up
 * with its plug. At rest the claws stand open in the soil and the weed is
 * bright. The slider is the longest pull.
 *
 * The pattern: a continuous lift on a spring (terrain's clock); the hit is the
 * pointer's screen height over the fixed soil point, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.5, H = 56, SOIL = 40, ANG = [45, 135, 225, 315].map((d) => (d * Math.PI) / 180);
const off = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-SOIL, -SOIL, -4], [SOIL, SOIL, -4], [SOIL, -SOIL, -4], [-SOIL, SOIL, -4], [0, 0, H + 34], [0, 0, -4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(SOIL, 64), circ(SOIL - 2, 64), -4, 0));
  mk("path", { class: "nf lo", d: poly(circ(5, 24).map((q) => P(q.u, q.v, 0))) }, g);

  const back = mk("path", { class: "nf sil" }, g);
  const plug = solid(g);
  const leaves = mk("path", { class: "nf sil" }, g);
  const hub = solid(g);
  const fore = mk("path", { class: "nf sil" }, g);
  const shaft = solid(g), pedal = solid(g), handle = solid(g);
  const L = spring(0);
  let last = NaN, over = false;

  function draw() {
    const l = Math.round(L.x * 100) / 100;
    if (l === last) return;
    last = l;
    const close = clamp(l / 8, 0, 1);
    if (l > 0.3) put(plug, prism(P, front, circ(3.6, 20), circ(2.8, 20), Math.max(0, l - 7), l));
    else put(plug, { sil: "", crease: "" });
    let lv = "";
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3, c = Math.cos(a), s = Math.sin(a);
      lv += open([P(0, 0, l), P(c * 6, s * 6, l + 6), P(c * 12, s * 12, l + 9), P(c * 16, s * 16, l + 8)]);
    }
    leaves.setAttribute("d", lv);
    let b = "", f = "";
    for (const a of ANG) {
      const c = Math.cos(a), s = Math.sin(a), r = lerp(10, 4.2, close), tz = Math.max(0.5, l - 4 * close);
      const d = seg(P(c * 3, s * 3, l + 13), P(c * (r + 2), s * (r + 2), l + 8)) + seg(P(c * (r + 2), s * (r + 2), l + 8), P(c * r, s * r, tz));
      if (c + s > 0) f += d; else b += d;
    }
    back.setAttribute("d", b);
    fore.setAttribute("d", f);
    put(hub, prism(P, front, circ(4.5, 24), circ(3.7, 24), l + 12, l + 17));
    put(shaft, prism(P, front, circ(1.8, 16), null, l + 17, l + H));
    const [pr, pi] = rings(-2.2, 1, 2.2, 13, 1.6, 0.6);
    put(pedal, prism(P, front, pr, pi, l + 24, l + 26.5));
    const [hr, hi] = rings(-13, -2, 13, 2, 1.8, 0.6);
    put(handle, prism(P, front, hr, hi, l + H, l + H + 4));
  }

  const B = register(stage, (dt) => { const m = stepS(L, dt); draw(); return m; });
  bag.add(B.unregister);
  const [gx, gy] = P(0, 0, 0);

  function retarget(t) {
    over = t !== null;
    L.t = over ? t : 0;
    leaves.classList.toggle("hi", !over);
    back.classList.toggle("hi", over);
    fore.classList.toggle("hi", over);
    read.textContent = over ? Math.round(t) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (Math.abs(sx - gx) > 110 || sy > gy + 40) return retarget(null);
      retarget(clamp((gy - sy) / (S * 0.87) - 6, 0, max));
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "weedpuller",
  means: "A stand-up weed puller: the claws close round the root and lift the weed toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [12, 24, 30],
  tour: [[200, 137], [200, 95], [200, 62], null],
  mount,
});
