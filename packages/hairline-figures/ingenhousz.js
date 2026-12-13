/**
 * Conduction rods (Ingenhousz's apparatus): five metal rods run out of a hot
 * water trough over a rest, each coated in wax. The pointer is the heat's
 * reach: on every rod the wax melts back toward the pointer, the better
 * conductors farther, each on its own spring; the rod nearest it is bright.
 * At rest the melt fronts stand staggered, the best conductor bright. The
 * slider is how much heat the trough gives.
 */
const {
  Cam, clamp, facing, fit, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, L = 76, H = 14, SP = 11, Y0 = 3, K = [1, 0.8, 0.62, 0.46, 0.32];
const NAME = ["Ag", "Cu", "Al", "Fe", "Pb"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let heat = value, over = null;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-26, -8, 0], [L + 2, 54, 0], [-26, 54, 0], [L + 2, -8, 0], [-26, -8, 26], [-26, 54, 26]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };

  block(-26, -8, 0, 54, 5, 1.6, 0, 26);
  block(-22, -4, -4, 50, 3, 1, 26, 27.5);
  block(64, -6, 70, 52, 2, 0.8, 0, H);
  const rods = [];
  for (let i = 0; i < N; i++) {
    const yc = Y0 + i * SP;
    block(-2, yc - 1.3, L, yc + 1.3, 1.2, 0.4, H, H + 2.6);
    const rest = clamp(4 + 16 * K[i], 4, L - 6);
    rods.push({ i, yc, coat: solid(g), sp: spring(rest), rest, drawn: NaN });
  }

  function draw(r) {
    const m = clamp(r.sp.x, 2, L - 6);
    if (Math.abs(m - r.drawn) < 0.02) return;
    r.drawn = m;
    block(m, r.yc - 2.2, L + 1, r.yc + 2.2, 1.8, 0.7, H - 0.6, H + 3.2, r.coat);
  }
  const B = register(stage, (dt) => {
    let mv = false;
    for (const r of rods) { if (stepS(r.sp, dt)) mv = true; draw(r); }
    return mv;
  });
  bag.add(B.unregister);

  function retarget() {
    let near = null;
    if (over) near = rods[clamp(Math.round((over[1] - Y0) / SP), 0, N - 1)];
    for (const r of rods) {
      r.sp.t = over ? clamp(2 + (clamp(over[0], 0, L) - 2) * K[r.i] * (0.55 + 0.45 * heat), 2, L - 6) : r.rest;
      r.coat.sil.classList.toggle("hi", near ? r === near : r.i === 0);
    }
    read.textContent = near ? NAME[near.i] + " " + Math.round(near.sp.t / 4) + "cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], H); over = x > -10 && x < L + 10 && y > -10 && y < 56 ? [x, y] : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { heat = v; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "ingenhousz",
  means: "Five wax-coated rods out of a hot trough: the wax melts back toward the pointer, farthest on the best conductor.",
  rules: [1, 3, 5, 8],
  range: [0, 1, 1],
  tour: [[295, 182], [250, 192], [133, 166], null],
  mount,
});
