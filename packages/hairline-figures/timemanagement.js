/**
 * Time planning: a big clock face lying flat, hour ticks round its rim, two
 * hands at ten past ten, and a block of time standing at every hour. The
 * pointer picks an hour by its angle round the dial: that block rises tall
 * and its neighbours rise after it, less the farther round they are. At rest
 * the blocks stand at uneven heights, one bright.
 */
const {
  Cam, circ, facing, fit, prism, proj, rings, unproj, tween, tset, tval, tdone,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const N = 12, RD = 58, RB = 44, ZD = 3, TALL = 34;
const REST = [9, 5, 12, 4, 7, 15, 6, 3, 10, 5, 13, 7], FAV = 5, FALL = [1, 0.55, 0.28, 0.1];
const ang = (k) => (-135 + k * 30) * Math.PI / 180;
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-RD, -RD, 0], [RD, RD, 0], [RD, -RD, 0], [-RD, RD, 0], [-RB * 0.7, -RB * 0.7, ZD + TALL]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  put(solid(g), prism(P, front, circ(RD, 96), circ(RD - 2, 96), 0, ZD));
  for (let k = 0; k < 60; k++) if (k % 5) { const a = (-135 + k * 6) * Math.PI / 180; place(flatDot(g, C, 0.6, "dot off"), P((RD - 5) * Math.cos(a), (RD - 5) * Math.sin(a), ZD)); }

  const BR = rings(-4.5, -5, 4.5, 5, 2, 1);
  const hands = { xy: 0, draw() {
    const hg = mk("g", {}, g);
    [[10, 22, 2.2], [2, 33, 1.5]].forEach(([k, len, w]) => {
      const [o, i] = rings(-3, -w, len, w, w * 0.9, 0.5);
      put(solid(hg), prism(P, front, turn(o, ang(k), 0, 0), turn(i, ang(k), 0, 0), ZD, ZD + 1.6));
    });
    put(solid(hg), prism(P, front, circ(3.2, 24), circ(2.2, 24), ZD, ZD + 3));
  } };
  const blocks = [];
  for (let k = 0; k < N; k++) {
    const a = ang(k), cx = RB * Math.cos(a), cy = RB * Math.sin(a);
    blocks.push({ k, cx, cy, a, xy: cx + cy, z: tween(REST[k]), last: NaN });
  }
  [...blocks, hands].sort((p, q) => p.xy - q.xy).forEach((b) => {
    if (b === hands) return hands.draw();
    b.s = solid(g);
    b.o = turn(BR[0], b.a, b.cx, b.cy); b.i = turn(BR[1], b.a, b.cx, b.cy);
  });

  function draw(b, h) {
    if (h === b.last) return;
    b.last = h;
    put(b.s, prism(P, front, b.o, b.i, ZD, ZD + h));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const b of blocks) { draw(b, tval(b.z, now)); if (!tdone(b.z, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const b of blocks) {
      const r = a < 0 ? 0 : Math.min(Math.abs(b.k - a), N - Math.abs(b.k - a));
      const f = a < 0 ? 0 : FALL[r] || 0;
      tset(b.z, REST[b.k] + (TALL - REST[b.k]) * f, now, from < 0 ? 0 : r * stag);
      b.s.sil.classList.toggle("hi", b.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : (a || 12) + "h";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZD + 8), r = Math.hypot(x, y);
      if (r < 16 || r > RD + 10) return setActive(-1);
      const t = (Math.atan2(y, x) * 180 / Math.PI + 135 + 720) % 360;
      setActive(Math.round(t / 30) % N);
    },
    leave: () => setActive(-1),
  }));
  bag.add(() => svg.replaceChildren());
  setActive(-1);
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "timemanagement",
  means: "A clock face lying flat with a block of time at every hour: the hour under the pointer rises tall, its neighbours rise after it.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[297, 153], [200, 258], [116, 170], null],
  mount,
});
