/**
 * Bottle filler: a rotary filler, a round plinth and star wheel carrying eight
 * bottles round a central column, with the filler bowl on top. The pointer is
 * where the filling happens: the carousel turns part of the way toward it on a
 * spring, and each bottle fills by how close it stands to the pointer, so the
 * level rises in a wave round the ring. At rest the bottles sit at uneven
 * levels, one bright. The slider is how far the carousel turns.
 *
 * The pattern: a continuous aim (spring on the carousel's angle and on each
 * level); the hit is on the star wheel's plane, from the carousel's target.
 */
const {
  Cam, circ, clamp, facing, fit, open, prism, proj, ringAt, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 8, R = 27, BR = 4.6, Z0 = 8, ZB = 25, ZN = 32, FAV = 2;
const REST = [0.35, 0.8, 0.6, 0.2, 0.9, 0.5, 0.15, 0.7];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let share = value;
  const C = Cam(45, 0.5, 2.9);
  const ext = [[0, 0, 56]];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([42 * Math.cos(a), 42 * Math.sin(a), 0]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(42, 64), circ(40.6, 64), 0, 4));
  put(solid(g), prism(P, front, circ(35, 64), circ(33.6, 64), 4, Z0));
  const layer = mk("g", {}, g);
  const col = { g: mk("g", {}, layer), key: 0 };
  put(solid(col.g), prism(P, front, circ(4.5, 32), null, Z0, 46));
  put(solid(col.g), prism(P, front, circ(14, 48), circ(12.6, 48), 46, 53));
  put(solid(col.g), prism(P, front, circ(5, 32), circ(4, 32), 53, 56));

  const bottles = [];
  for (let k = 0; k < N; k++) {
    const b = { k, th: (k / N) * Math.PI * 2, g: mk("g", {}, layer), lvl: spring(REST[k]), drawn: "" };
    b.body = solid(b.g); b.neck = solid(b.g);
    b.line = mk("path", { class: "nf lo" }, b.g);
    bottles.push(b);
  }
  const rot = spring(0);
  let order = "";

  function draw(b) {
    const a = b.th + rot.x, x = R * Math.cos(a), y = R * Math.sin(a), f = b.lvl.x;
    const key = a.toFixed(4) + "|" + f.toFixed(4);
    if (key === b.drawn) return;
    b.drawn = key;
    b.key = x + y;
    put(b.body, prism(P, front, disc(x, y, BR, 28), disc(x, y, BR - 0.9, 28), Z0, ZB));
    put(b.neck, prism(P, front, disc(x, y, 1.8, 16), disc(x, y, 1.1, 16), ZB, ZN));
    b.line.setAttribute("d", open(ringAt(P, run(disc(x, y, BR, 28), front), Z0 + 1.5 + f * (ZB - Z0 - 4))));
  }
  function sortAll() {
    const items = [col, ...bottles].sort((p, q) => p.key - q.key);
    const s = items.map((it) => (it === col ? "c" : it.k)).join();
    if (s === order) return;
    order = s;
    for (const it of items) layer.appendChild(it.g);
  }

  const B = register(stage, (dt) => {
    let m = stepS(rot, dt);
    for (const b of bottles) { if (stepS(b.lvl, dt)) m = true; draw(b); }
    sortAll();
    return m;
  });
  bag.add(B.unregister);

  function retarget(over) {
    let near = null, bd = Infinity;
    rot.t = over === null ? 0 : share * wrap(over - Math.PI / 4);
    for (const b of bottles) {
      if (over === null) { b.lvl.t = REST[b.k]; continue; }
      const d = Math.abs(wrap(b.th + rot.t - over));
      b.lvl.t = clamp(1 - d / 1.5, 0.1, 1);
      if (d < bd) { bd = d; near = b; }
    }
    for (const b of bottles) {
      const on = near ? b === near : b.k === FAV;
      b.body.sil.classList.toggle("hi", on);
      b.neck.sil.classList.toggle("hi", on);
    }
    read.textContent = near ? Math.round(near.lvl.t * 500) + " ml" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZB), r = Math.hypot(x, y);
      retarget(r > 58 || r < 3 ? null : Math.atan2(y, x));
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return { set: (v) => { share = v; }, destroy: bag.dispose };
}

hairline({
  name: "bottlefiller",
  means: "A rotary bottle filler: the carousel turns toward the pointer and the bottles nearest it fill up.",
  rules: [1, 3, 5, 8],
  range: [0, 0.35, 0.7],
  tour: [[120, 175], [200, 182], [290, 175], null],
  mount,
});
