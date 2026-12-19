/**
 * Spring reverb: a long flat tank with three coiled springs strung along it
 * between two transducers. The pointer taps the tank: the spring under it
 * shakes hardest, its neighbours after it and less, and all ring down. At
 * rest the springs sag a little, unevenly, the middle one bright. The
 * slider is the damping: a looser tank rings longer.
 *
 * The pattern: an impulse into springs; the hit is on the tank's top plane,
 * which never moves. The springs are underdamped on purpose (c below 18):
 * ringing is the concept.
 */
const {
  Cam, clamp, facing, fit, open, prism, proj, rings, rrect, ringAt, poly, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -62, X1 = 62, Y = 22, TZ = 8, SZ = 14, CR = 2.6, TURNS = 30, YS = [-11, 0, 11];
const SAG = [0.6, 1.6, 0.9], FAV = 1, KICK = 90;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let damp = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[X0, -Y, 0], [X1, Y, 0], [X1, -Y, 0], [X0, Y, 0], [X0, -Y, SZ + 8], [X1, Y, SZ + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [tr, ti] = rings(X0, -Y, X1, Y, 5, 1.6);
  const tank = solid(g);
  put(tank, prism(P, front, tr, ti, 0, TZ));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(X0 + 6, -Y + 5, X1 - 6, Y - 5, 2, 4), TZ)) }, tank.g);
  const tx = (x0, x1) => { const [r, i] = rings(x0, -Y + 6, x1, Y - 6, 1.5, 0.6); put(solid(g), prism(P, front, r, i, TZ, SZ + 5)); };
  tx(X0 + 7, X0 + 15);
  const springs = YS.map((y, k) => ({ k, y, el: mk("path", { class: "nf lo" }, g), d: spring(SAG[k], { c: damp }), last: NaN }));
  tx(X1 - 15, X1 - 7);
  springs[FAV].el.classList.replace("lo", "sil");

  function draw(s) {
    const o = Math.round(s.d.x * 40) / 40;
    if (o === s.last) return;
    s.last = o;
    const pts = [], xa = X0 + 15, xb = X1 - 15, n = TURNS * 10;
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = u * TURNS * Math.PI * 2, env = Math.sin(Math.PI * u);
      pts.push(P(xa + (xb - xa) * u, s.y + CR * Math.cos(a) + o * env * 0.8, SZ - o * env + CR * Math.sin(a)));
    }
    s.el.setAttribute("d", open(pts));
  }
  const B = register(stage, (dt) => {
    let moving = false;
    springs.forEach((s) => { if (stepS(s.d, dt)) moving = true; draw(s); });
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TZ);
    if (x < X0 || x > X1 || y < -Y || y > Y) return -1;
    let best = 0;
    YS.forEach((yy, k) => { if (Math.abs(y - yy) < Math.abs(y - YS[best])) best = k; });
    return best;
  }
  let act = -2;
  function tap(a) {
    if (a === act) return;
    act = a;
    springs.forEach((s, k) => {
      if (a >= 0) s.d.v += KICK / (1 + 2 * Math.abs(k - a));
      s.d.t = SAG[k] + (a < 0 ? 0 : 5 / (1 + 2 * Math.abs(k - a)));
      s.el.classList.toggle("sil", k === (a < 0 ? FAV : a));
      s.el.classList.toggle("lo", k !== (a < 0 ? FAV : a));
      s.el.classList.toggle("hi", k === a);
    });
    read.textContent = a < 0 ? "rest" : (9.2 / damp).toFixed(1) + " s";
    B.wake();
  }
  tap(-1);
  springs[FAV].el.classList.add("hi");
  bag.add(pointer(stage, { move: (p) => tap(hit(p)), leave: () => { tap(-1); springs[FAV].el.classList.add("hi"); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { damp = clamp(v, 2, 8); springs.forEach((s) => { s.d.c = damp; }); }, destroy: bag.dispose };
}

hairline({
  name: "springreverb",
  means: "A spring reverb tank: tap it and the springs under the pointer shake hardest, then all ring down.",
  rules: [1, 2, 5, 7],
  range: [2.5, 4, 7],
  tour: [[187, 151], [200, 171], [213, 191], null],
  mount,
});
