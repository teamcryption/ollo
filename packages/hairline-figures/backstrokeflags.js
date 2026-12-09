/**
 * Backstroke flags: a pennant line strung between two posts across a pool,
 * five metres short of the end wall, over the lane lines. The pointer is the
 * wind: the line sways toward it, each pennant on its own spring, the ones
 * nearest the pointer swinging furthest, and the nearest is bright. At rest
 * the line bellies a little in a light breeze. The slider is how far it sways.
 *
 * The pattern: a continuous lean with a falloff (a spring per pennant); the
 * hit is on the water's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, poly, open, prism, proj, rings, unproj, clamp, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = 40, PY = 62, XF = 24, YP = 66, ZL = 46, N = 13, DROP = 9, FAV = 6;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value, over = null;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-PX - 6, -PY - 6, -3], [PX + 6, PY + 6, -3], [PX + 6, -PY - 6, -3], [-PX - 6, PY + 6, -3], [XF, -YP, ZL + 3], [XF, YP, ZL + 3]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-PX - 6, -PY - 6, PX + 6, PY + 6, 8, 6);
  put(solid(g), prism(P, front, pr, pi, -3, 0));
  let lanes = "";
  for (let y = -PY + 15.5; y < PY - 10; y += 15.5) lanes += open([P(-PX + 3, y, 0), P(PX - 3, y, 0)]);
  mk("path", { class: "nf lo", d: lanes }, g);
  const post = (y) => put(solid(g), prism(P, front, disc(XF, y, 1.6), null, 0, ZL + 3));
  post(-YP);
  const line = mk("path", { class: "nf" }, g);
  const env = (y) => Math.cos((Math.PI / 2) * (y / YP));
  const zl = (y) => ZL + 2 - 3 * (1 - (y / YP) ** 2);
  const flags = [];
  for (let i = 0; i < N; i++) {
    const y = -PY + 4 + (i * (2 * PY - 8)) / (N - 1), rest = 3 + 1.6 * Math.sin(i * 1.3);
    flags.push({ i, y, rest, sp: spring(rest), el: mk("path", { class: "" }, g) });
  }
  post(YP);

  let lastKey = "";
  function draw() {
    const key = flags.map((f) => f.sp.x.toFixed(2)).join();
    if (key === lastKey) return;
    lastKey = key;
    const lp = [P(XF, -YP, ZL + 2)];
    for (const f of flags) {
      const o = f.sp.x * env(f.y), a = [XF + o, f.y - 3.5, zl(f.y - 3.5)], b = [XF + o, f.y + 3.5, zl(f.y + 3.5)];
      lp.push(P(...a), P(...b));
      f.el.setAttribute("d", poly([P(...a), P(...b), P(XF + o * 1.7, f.y, zl(f.y) - DROP)]));
    }
    lp.push(P(XF, YP, ZL + 2));
    line.setAttribute("d", open(lp));
  }
  const B = register(stage, (dt) => { let m = false; for (const f of flags) if (stepS(f.sp, dt)) m = true; draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    let near = null;
    if (over) {
      const [x, y] = over, D = clamp((x - XF) * 0.5, -amp, amp);
      let bd = Infinity;
      for (const f of flags) {
        f.sp.t = D * Math.max(0.25, 1 - Math.abs(y - f.y) / 70);
        if (Math.abs(y - f.y) < bd) { bd = Math.abs(y - f.y); near = f; }
      }
      read.textContent = (Math.abs(x - XF) / 3.2).toFixed(1) + " m";
    } else { for (const f of flags) f.sp.t = f.rest; read.textContent = "rest"; }
    for (const f of flags) f.el.classList.toggle("hi", near ? f === near : f.i === FAV);
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = Math.abs(x) > PX + 30 || Math.abs(y) > PY + 20 ? null : [x, y]; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amp = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "backstrokeflags",
  means: "Backstroke flags strung across a pool: the pennant line sways toward the pointer, the nearest pennants swinging furthest.",
  rules: [1, 2, 3, 5, 8],
  range: [6, 12, 18],
  tour: [[247, 116], [117, 143], [283, 225], null],
  mount,
});
