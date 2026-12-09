/**
 * Peak flow meter: a tube lying on its side with a mouthpiece at the near end,
 * a slot along its top with a scale beside it, and a marker riding in the
 * slot. The pointer is where along the tube the marker should stop: it slides
 * there on a spring and the read-out gives the flow in litres a minute. At
 * rest the marker stands a third of the way along, bright. The slider is how
 * quickly it follows.
 *
 * The pattern: a continuous slide along one axis, picked on a fixed plane.
 */
const {
  Cam, clamp, fit, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS, facing,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 12, L = 112, MX = 18, MXE = 98, REST = 44, MR = 8, ML = 16;
const ZT = 2 * R;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[0, -R, 0], [0, R, 0], [L + ML, -R, 0], [L + ML, R, 0], [0, 0, ZT + 6], [L, 0, ZT + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const ringX = (x, r, zc = R, n = 32) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, r * Math.cos(t), zc + r * Math.sin(t)); });
  const topZ = (y) => R + Math.sqrt(R * R - y * y);
  const g = mk("g", {}, svg);
  mk("path", { d: poly(hull(ringX(0, R).concat(ringX(L, R)))), class: "sil" }, g);
  mk("path", { d: poly(ringX(L, R - 1.6)), class: "nf lo" }, g);
  // the slot and its scale, on the top of the tube
  const edge = (y) => open([MX - 4, MXE + 4].map((x) => P(x, y, topZ(y))));
  mk("path", { d: edge(-1.8) + " " + edge(1.8), class: "nf lo" }, g);
  let ticks = "";
  for (let x = MX, k = 0; x <= MXE + 0.1; x += (MXE - MX) / 16, k++) {
    const y1 = k % 4 === 0 ? 7.5 : 5.5;
    ticks += seg(P(x, 3.4, topZ(3.4)), P(x, y1, topZ(y1)));
  }
  mk("path", { d: ticks, class: "nf lo" }, g);
  const marker = solid(g);
  marker.sil.classList.add("hi");
  const [mr0, mi0] = rings(-3.5, -4.5, 3.5, 4.5, 1.6, 0.8);
  // the mouthpiece, nearest of all
  mk("path", { d: poly(hull(ringX(L - 2, MR).concat(ringX(L + ML, MR - 1)))), class: "sil" }, g);
  mk("path", { d: poly(ringX(L + ML, MR - 2.6)), class: "nf lo" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const sh = (r) => r.map((q) => ({ ...q, u: q.u + sp.x }));
    put(marker, prism(P, front, sh(mr0), sh(mi0), ZT - 1, ZT + 4.5));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], ZT);
      if (Math.abs(y) < 40 && x > -20 && x < L + ML + 10) { over = true; sp.t = clamp(x, MX, MXE); }
    }
    if (!over) sp.t = REST;
    const lpm = 60 + Math.round(((sp.t - MX) / (MXE - MX)) * 74) * 10;
    read.textContent = over ? `${lpm} L/min` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "peakflow",
  means: "A peak flow meter lying on its side: the marker slides along the slot on its top toward the pointer and reads the flow.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 114], [225, 156], [180, 130], null],
  mount,
});
