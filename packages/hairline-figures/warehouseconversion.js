/**
 * Warehouse conversion: a brick warehouse with its long front wall cut away
 * to the sill, an end wall of arched windows and a stack of loading doors
 * under a hoist beam, and three new floors of loft flats inside, each split
 * by a party wall with a bed on one side and a kitchen on the other. The
 * pointer picks a floor by height: it slides out of the cut toward you, the
 * others follow a little, staggered. At rest one floor stands out, bright.
 *
 * The pattern: one of a stack (riffle, vertical); the hit is the nearest
 * floor's resting front edge on screen.
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 96, D = 40, T = 3, H = 52, ZF = [13, 26, 39], REST = [2, 9, 3], FAV = 1, OUT = 24;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-6, -6, -4], [L + 6, D + OUT + 4, -4], [L + 6, -6, -4], [-6, D + OUT + 4, -4], [0, 0, H], [L, 20, H + 6]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const boxIn = (s, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const box = (par, ...a) => boxIn(solid(par), ...a);
  const lines = (par, list) => mk("path", { class: "nf lo", d: list.map(([a, b]) => seg(P(...a), P(...b))).join("") }, par);
  const arch = (pts) => open(pts.map((p) => P(...p)));

  box(g, -6, -6, L + 6, D + OUT + 4, -4, 0, 6, 1.6);
  // the back and far end walls, arched windows on their inner faces
  box(g, 0, 0, L, T, 0, H, 0.6, 0.8);
  box(g, 0, 0, T, D, 0, H, 0.6, 0.8);
  const win = [];
  for (const z of [3, 16, 29, 42]) for (let x = 10; x < L - 8; x += 15) {
    const pts = [[x, T, z]];
    for (let i = 0; i <= 8; i++) { const a = Math.PI * (1 - i / 8); pts.push([x + 3.5 + 3.5 * Math.cos(a), T, z + 7 + 3.5 * Math.sin(a)]); }
    pts.push([x + 7, T, z]);
    win.push(arch(pts));
  }
  mk("path", { class: "nf lo", d: win.join("") }, g);
  box(g, T, D - T, L, D, 0, 7, 0.6, 0.8);

  // the new floors, each a slab with a party wall, a bed and a kitchen
  const floors = ZF.map((z, k) => {
    const par = mk("g", {}, g);
    return { k, z, slab: solid(par), wall: solid(par), bed: solid(par), head: solid(par), counter: solid(par), table: solid(par), tw: tween(REST[k]), last: NaN };
  });
  function draw(f, s) {
    if (s === f.last) return;
    f.last = s;
    const z = f.z, y0 = T + 1 + s, y1 = D - 1 + s;
    boxIn(f.slab, T + 1, y0, L - T - 1, y1, z - 2.2, z, 0.8, 0.8);
    boxIn(f.wall, L / 2 - 1, y0, L / 2 + 1, y1 - 10, z, z + 8, 0.4, 0.4);
    boxIn(f.head, 9, y0 + 1, 11, y0 + 15, z, z + 7, 0.4, 0.4);
    boxIn(f.bed, 11, y0 + 1, 30, y0 + 15, z, z + 3.4, 1.4, 0.8);
    boxIn(f.counter, L / 2 + 4, y0 + 1, L - T - 4, y0 + 6, z, z + 6, 0.6, 0.6);
    boxIn(f.table, L / 2 + 14, y0 + 16, L / 2 + 26, y0 + 25, z, z + 4.5, 2, 0.8);
  }

  // the near end wall: string courses, arched windows, loading doors under a hoist
  box(g, L - T, 0, L, D, 0, H, 0.6, 0.8);
  box(g, L - T, 10, L, D - 10, H, H + 6, 0.6, 0.8);
  const end = [];
  ZF.forEach((z) => end.push(seg(P(L, 0.5, z), P(L, D - 0.5, z))));
  for (const z of [0, ...ZF]) {
    end.push(open([[L, D / 2 - 4, z + 0.6], [L, D / 2 - 4, z + 10], [L, D / 2 + 4, z + 10], [L, D / 2 + 4, z + 0.6]].map((p) => P(...p))));
    for (const y of [5, D - 12]) {
      const pts = [[L, y, z + 3]];
      for (let i = 0; i <= 8; i++) { const a = Math.PI * (i / 8); pts.push([L, y + 3.5 - 3.5 * Math.cos(a), z + 8 + 3.5 * Math.sin(a)]); }
      pts.push([L, y + 7, z + 3]);
      end.push(open(pts.map((p) => P(...p))));
    }
  }
  mk("path", { class: "nf lo", d: end.join("") }, g);
  box(g, L, D / 2 - 1.2, L + 8, D / 2 + 1.2, H - 4, H - 1.6, 0.4, 0.4);
  lines(g, [[[L + 7, D / 2, H - 4], [L + 7, D / 2, H - 12]]]);

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const f of floors) { draw(f, tval(f.tw, now)); if (!tdone(f.tw, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  const xa = P(0, D, 0)[0] - 10, xb = P(L, D, 0)[0] + 30;
  function hit([sx, sy]) {
    if (sx < xa || sx > xb) return -1;
    let best = -1, bd = 16;
    floors.forEach((f) => { const d = Math.abs(sy - P(L / 2, D, f.z)[1]); if (d < bd) { bd = d; best = f.k; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    floors.forEach((f) => {
      const s = a < 0 ? REST[f.k] : f.k === a ? OUT : clamp(10 - 6 * Math.abs(f.k - a), 1, 10);
      tset(f.tw, s, now, from < 0 ? 0 : Math.abs(f.k - from) * stag);
      f.slab.sil.classList.toggle("hi", f.k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : 2 * (a + 1) + " flats";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "warehouseconversion",
  means: "A brick warehouse cut open into loft flats: the floor under the pointer slides out of the cut, the others follow after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[189, 143], [189, 165], [189, 187], null],
  mount,
});
