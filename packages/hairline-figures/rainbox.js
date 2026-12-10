/**
 * Rain box: a slatted drum on a trestle, the theatre's rain machine, turned by
 * a crank. The pointer, along the drum, is how hard the hand turns: the drum
 * and the crank roll on one spring, the slats sweep round, and the read-out
 * gives the rpm. At rest the crank stands part-way round, its handle bright.
 * The slider is how quickly the drum follows (a stiffer or softer spring).
 */
const {
  Cam, fit, hull, poly, open, proj, prism, rings, seg, unproj, clamp, lerp, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -34, X1 = 34, ZA = 36, R = 20, ARM = 13, REST = 0.3;
const V = [0.612, 0.612, 0.5];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-42, -20, 0], [52, 20, 0], [X0, -R, ZA + R], [X1, R, ZA + R], [54, 0, ZA + ARM + 2], [54, 0, ZA - ARM - 2]], 200, 166);
  const P = proj(C);
  const xring = (x, r, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, r * Math.cos(t), ZA + r * Math.sin(t)); });
  const g = mk("g", {}, svg);
  const stand = (x) => { const [r, i] = rings(x - 2.5, -12, x + 2.5, 12, 2, 0.8); put(solid(g), prism(P, () => true, r, i, 0, ZA + 4)); };
  // far trestle, drum, slats, near trestle, crank: far to near along x
  stand(-40);
  const drum = solid(g);
  put(drum, { sil: poly(hull(xring(X0, R).concat(xring(X1, R)))), crease: poly(xring(X1 - 0.2, R - 1.6)) });
  const slats = mk("path", { class: "nf lo" }, g);
  stand(40);
  const axle = solid(g);
  put(axle, { sil: poly(hull(xring(X1, 2.2, 12).concat(xring(46, 2.2, 12)))), crease: "" });
  const arm = mk("path", { class: "nf sil" }, g);
  const handle = solid(g);
  const sp = spring(REST * 300, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  function draw() {
    const a = rad(sp.x);
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    let d = "";
    for (let k = 0; k < 10; k++) {
      const t = a + (k / 10) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      if (c * V[1] + s * V[2] < 0.12) continue;
      d += seg(P(X0 + 1, R * c, ZA + R * s), P(X1 - 1, R * c, ZA + R * s));
    }
    slats.setAttribute("d", d);
    const hy = ARM * Math.cos(a), hz = ZA + ARM * Math.sin(a);
    arm.setAttribute("d", seg(P(46, 0, ZA), P(46, hy, hz)));
    const hr = (x) => Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * Math.PI * 2; return P(x, hy + 2.4 * Math.cos(t), hz + 2.4 * Math.sin(t)); });
    put(handle, { sil: poly(hull(hr(46).concat(hr(54)))), crease: poly(hr(53.8)) });
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const t = over === null ? REST : over;
    sp.t = lerp(20, 330, t);
    handle.sil.classList.toggle("hi", over === null);
    drum.sil.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : Math.round(lerp(8, 60, t)) + " rpm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(y) > 46 || x < X0 - 30 || x > 70 ? null : clamp((x - X0) / (X1 - X0), 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "rainbox",
  means: "A rain box on its trestle: the pointer along the drum turns the crank, and the slatted drum rolls round to rattle the rain.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 198], [207, 231], [262, 258], null],
  mount,
});
