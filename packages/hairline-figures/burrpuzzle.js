/**
 * Burr puzzle: six square sticks locked in a three-way cross, three pairs
 * meeting in a solid core. The key stick, on top of the pair along x, slides
 * along its own axis toward the pointer, out of one face of the core and into
 * the other. At rest it stands a little way out, bright. The slider is how
 * far it may travel.
 *
 * The pattern: one continuous value on a spring; the hit is on the ground
 * plane under the puzzle, which never moves.
 */
const {
  Cam, clamp, fit, facing, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const U = 6, IN = 2 * U, OUT = 6 * U, REST = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = 10 * value;
  const C = Cam(45, 0.5, 2.9);
  const E = OUT + 12;
  fit(C, [[-E, -OUT, 0], [E, OUT, 0], [-OUT, -OUT, -OUT], [OUT, OUT, OUT], [E, 0, 2 * U], [-OUT, OUT, -OUT], [OUT, -OUT, OUT]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // boxes [x0, x1, y0, y1, z0, z1]; key ends carry a slide
  const parts = [{ core: true, b: [-IN, IN, -IN, IN, -IN, IN] }];
  const add = (b, key) => parts.push({ b, key });
  add([IN, OUT, -U, U, 0, IN], 1); add([-OUT, -IN, -U, U, 0, IN], -1);
  add([IN, OUT, -U, U, -IN, 0]); add([-OUT, -IN, -U, U, -IN, 0]);
  for (const x0 of [0, -IN]) { add([x0, x0 + IN, IN, OUT, -U, U]); add([x0, x0 + IN, -OUT, -IN, -U, U]); }
  for (const y0 of [0, -IN]) { add([-U, U, y0, y0 + IN, IN, OUT]); add([-U, U, y0, y0 + IN, -OUT, -IN]); }
  const mid = (b) => (b[0] + b[1]) / 2 + (b[2] + b[3]) / 2 + 1.2 * (b[4] + b[5]) / 2;
  parts.sort((a, b) => mid(a.b) - mid(b.b));
  for (const p of parts) { p.s = solid(g); if (p.key) p.s.sil.classList.add("hi"); }
  const sp = spring(REST);
  let last = NaN;

  function box(s, [x0, x1, y0, y1, z0, z1]) {
    const [r, i] = rings(x0, y0, x1, y1, 1.4, 1);
    put(s, prism(P, front, r, i, z0, z1));
  }
  function draw() {
    const s = Math.round(sp.x * 100) / 100;
    if (s === last) return;
    last = s;
    for (const p of parts) {
      const b = p.b.slice();
      if (p.key === 1) b[1] = Math.max(IN + 1.5, OUT + s);
      if (p.key === -1) b[0] = Math.min(-IN - 1.5, -OUT + s);
      box(p.s, b);
    }
  }
  draw();
  const R = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(R.unregister);

  function aim(t, over) {
    sp.t = t;
    read.textContent = over ? `${Math.round(Math.abs(t))} mm` : "rest";
    R.wake();
  }
  aim(REST, false);
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.abs(y) > 40 || Math.abs(x) > 90) return aim(REST, false);
      aim(clamp(Math.sign(x) * Math.max(0, Math.abs(x) - IN) * 0.5, -max, max), true);
    },
    leave: () => aim(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = 10 * v; }, destroy: bag.dispose };
}

hairline({
  name: "burrpuzzle",
  means: "A six-stick burr puzzle: the key stick slides along its axis out of the locked core toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.2],
  tour: [[282, 205], [323, 226], [77, 102], null],
  mount,
});
