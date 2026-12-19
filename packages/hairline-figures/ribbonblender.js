/**
 * Ribbon blender: a U-shaped trough on two saddles with a gear motor on its
 * end, closed by three hinged hatches, and inside it two spiral ribbons, an
 * outer and an inner one of opposite hand. The pointer along the trough opens
 * the hatches, the nearest widest, and the ribbons turn faster the closer it
 * is. At rest the middle hatch stands ajar and is bright. The slider is how
 * far along the trough the hatches open.
 *
 * The pattern: one spring per hatch (a falloff from the pointer's x on the
 * rim plane, which never moves) and one for the ribbons' turn.
 */
const { Cam, clamp, fit, hull, open, poly, prism, proj, rings, rrect, unproj, spring, stepS, disposer, mk, pointer, put, register, solid, facing } = HL;

const X0 = -50, X1 = 50, HW = 24, AZ = 34, RIM = 56, D = Math.PI / 180;
const LIDS = [[-50, -17], [-17, 16], [16, 50]], REST = [0, 0.3, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = 55 * value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[X0, -HW, 0], [66, HW, 0], [66, -HW, 0], [X0, HW, 0], [0, -HW - 2, RIM + 50], [X0, -HW, RIM + 50]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  for (const x of [-34, 34]) { const [r, i] = rings(x - 7, -HW + 2, x + 7, HW - 2, 3, 1.4); put(solid(g), prism(P, front, r, i, 0, 16)); }
  // the trough: the hull of its two U-shaped ends; the open top shows its inside
  const U = (x) => { const pts = [P(x, HW, RIM), P(x, -HW, RIM)]; for (let i = 0; i <= 16; i++) { const t = Math.PI + (i / 16) * Math.PI; pts.push(P(x, HW * Math.cos(t + Math.PI) * -1, AZ + HW * Math.sin(t))); } return pts; };
  mk("path", { class: "sil", d: poly(hull(U(X0).concat(U(X1)))) }, g);
  mk("path", { class: "lo", d: poly([P(X0 + 1.5, -HW + 1.5, RIM), P(X1 - 1.5, -HW + 1.5, RIM), P(X1 - 1.5, HW - 1.5, RIM), P(X0 + 1.5, HW - 1.5, RIM)]) }, g);
  const ribbons = mk("path", { class: "nf" }, g);
  const [mr, mi] = rings(X1, -11, 66, 11, 5, 1.6);
  put(solid(g), prism(P, front, mr, mi, 22, 48));
  const lids = LIDS.map(([a, b], k) => ({ k, a, b, mid: (a + b) / 2, el: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g), sp: spring(REST[k]) }));
  const turn = spring(0);
  let last = "";

  /** is a point inside the trough seen over its near wall and its near end */
  const seen = (x, y, z) => z + 0.817 * (HW - y) >= RIM && z + 0.817 * (X1 - x) >= RIM;
  function helix(r, turns, phase, hand) {
    let d = "", run = [];
    for (let i = 0; i <= 160; i++) {
      const x = X0 + 3 + (i / 160) * (X1 - X0 - 6), f = phase + hand * turns * 2 * Math.PI * ((x - X0) / (X1 - X0));
      const y = r * Math.cos(f), z = AZ + r * Math.sin(f);
      if (seen(x, y, z)) run.push(P(x, y, z)); else { if (run.length > 1) d += open(run); run = []; }
    }
    if (run.length > 1) d += open(run);
    return d;
  }
  function draw() {
    const key = lids.map((l) => l.sp.x.toFixed(3)).join() + turn.x.toFixed(3);
    if (key === last) return;
    last = key;
    ribbons.setAttribute("d", helix(21, 3, turn.x, 1) + helix(17, 3, turn.x, 1) + helix(11, 3, -turn.x + 1, -1) + helix(8, 3, -turn.x + 1, -1));
    for (const l of lids) {
      const an = l.sp.x * 105 * D, c = Math.cos(an), s = Math.sin(an);
      const ring = rrect(l.a + 1, 0, l.b - 1, 2 * HW, 3, 3), W = (q, t) => P(q.u, -HW + q.v * c - t * s, RIM + q.v * s + t * c);
      l.el.setAttribute("d", poly(hull(ring.map((q) => W(q, 0)).concat(ring.map((q) => W(q, 2))))));
      l.cr.setAttribute("d", poly(rrect(l.a + 4, 3, l.b - 4, 2 * HW - 3, 2, 3).map((q) => W(q, 2))));
    }
  }

  const B = register(stage, (dt) => { let m = stepS(turn, dt); for (const l of lids) m = stepS(l.sp, dt) || m; draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = 1, top = 0;
    if (over !== null) { let bd = Infinity; lids.forEach((l) => { const d = Math.abs(l.mid - over); if (d < bd) { bd = d; near = l.k; } }); }
    lids.forEach((l) => {
      l.sp.t = over === null ? REST[l.k] : clamp(1 - Math.abs(l.mid - over) / reach, 0.1, 1);
      top = Math.max(top, l.sp.t);
      l.el.classList.toggle("hi", l.k === near);
    });
    turn.t = over === null ? 0 : 1.5 + 3 * top;
    read.textContent = over === null ? "rest" : Math.round(18 + 42 * top) + " rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], RIM), [u, v] = unproj(C, p[0], p[1], 0);
      over = (x > X0 - 6 && x < 66 && Math.abs(y) < HW + 6) || (u > X0 - 6 && u < 66 && Math.abs(v) < HW + 6) ? clamp(Math.abs(y) < HW + 6 ? x : u, X0, X1) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = 55 * v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "ribbonblender",
  means: "A ribbon blender: hatches open along the trough toward the pointer, and the spiral ribbons inside turn faster.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[136, 130], [200, 160], [255, 190], null],
  mount,
});
