/**
 * Bow rehair jig: a violin bow held on a long jig board between two end
 * clamps, its tall head at one end, the frog and button at the other, the
 * hair ribbon slung under the cambered stick. The frog slides along the stick
 * toward the pointer: the hair draws tight and the stick straightens; away,
 * the hair sags slack. At rest the frog is part way, the hair bright. The
 * slider is how deep the stick's camber is.
 *
 * The pattern: a continuous slide (a spring on one number); the hit is on the
 * board's top plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 176, YC = 12, HX = 14, SX1 = 162, F0 = 108, TRAVEL = 24, REST = 0.4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let cam = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-4, 0, 0], [L + 4, 24, 0], [L + 4, 0, 0], [-4, 24, 0], [0, 4, 30], [L, 4, 30]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [ri, ii] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, ri, ii, z0, z1)); return el; };

  box(-4, 0, L + 4, 24, 3, 1.2, 0, 5);               // the jig board
  box(0, 4, 6, 20, 1.5, 0.7, 5, 27);                 // head clamp
  const hair = mk("path", { class: "hi" }, g);
  box(6, YC - 3, HX, YC + 3, 1.5, 0.7, 12, 31);      // the bow's head
  const stick = mk("path", { class: "sil" }, g);
  const frog = solid(g), eye = mk("path", { class: "nf lo" }, g);
  const button = solid(g);
  const tail = solid(g);

  const sz = (x, t) => 23 - (1 + 3.4 * cam * (1 - t)) * Math.sin(Math.PI * clamp((x - HX) / (SX1 - HX), 0, 1));
  const sp = spring(REST);
  let last = "";
  function draw() {
    const t = sp.x, key = t.toFixed(3) + "," + cam;
    if (key === last) return;
    last = key;
    const fx = F0 + TRAVEL * t, N = 24, top = [], bot = [], hu = [], hd = [];
    for (let i = 0; i <= N; i++) {
      const x = HX + ((SX1 - HX) * i) / N, z = sz(x, t);
      top.push(P(x, YC, z + 1.4)); bot.unshift(P(x, YC, z - 1.4));
      const hx = HX + ((fx - HX) * i) / N, u = i / N, hz = 14 - 2 * u - (0.4 + 7 * (1 - t)) * Math.sin(Math.PI * u);
      hu.push(P(hx, YC - 2, hz)); hd.unshift(P(hx, YC + 2, hz));
    }
    stick.setAttribute("d", poly(top.concat(bot)));
    hair.setAttribute("d", poly(hu.concat(hd)));
    box(fx, YC - 4, fx + 16, YC + 4, 1.8, 0.8, 10, sz(fx + 8, t) - 1.2, frog);
    const e = [P(fx + 9, YC + 4, 15), P(fx + 12, YC + 4, 15)];
    eye.setAttribute("d", `M${e[0][0]} ${e[0][1]}A1.6 1.6 0 1 0 ${e[1][0]} ${e[1][1]}A1.6 1.6 0 1 0 ${e[0][0]} ${e[0][1]}`);
    box(SX1, YC - 2, SX1 + 6, YC + 2, 2, 0.6, 21.4, 25, button);
    box(SX1 + 6, 4, L, 20, 1.5, 0.7, 5, 26, tail);
  }

  const B = register(stage, (dt) => { const mv = stepS(sp, dt); draw(); return mv; });
  bag.add(B.unregister);

  function aim(x) {
    const on = x !== null;
    sp.t = on ? clamp((x - 20) / 130, 0, 1) : REST;
    read.textContent = on ? Math.round(TRAVEL * sp.t) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 5); aim(x > -8 && x < L + 8 && y > -16 && y < 44 ? x : null); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { cam = v; last = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "bowrehairjig",
  means: "A bow in a rehair jig: the frog slides toward the pointer, the hair draws tight and the stick straightens.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.4],
  tour: [[140, 110], [220, 155], [300, 200], null],
  mount,
});
