/**
 * Dog walker: a walker standing on a path slab, one hand out holding four
 * leads that fan out to four dogs, each a body on four legs with a head and
 * a tail. The pointer picks a dog by its direction from the walker: that dog
 * runs out to the end of its lead and the others fan away from it, staggered.
 * At rest one dog pulls ahead, bright. The slider is the stagger.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const A = [6, 32, 58, 84], RR = [40, 52, 42, 38], FAV = 1, OUT = 64, HAND = [6, 6, 25];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-14, -14, 0], [74, 14, 0], [14, 74, 0], [52, 52, 0], [0, 0, 46], [-14, 74, 0], [74, -14, 0]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(par), prism(P, front, o, i, z0, z1)); };
  box(g, -16, -16, 76, 76, -3, 0, 14, 1.6);
  // the walker: two legs, a torso, a round head, an arm out to the hand
  box(g, -3, -5, 1, -1, 0, 21, 1.6, 0.6);
  box(g, -3, 1, 1, 5, 0, 21, 1.6, 0.6);
  box(g, -4, -6, 3, 6, 19, 36, 3, 1);
  const hc = P(-0.5, 0, 41.5), hp = [];
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; hp.push([hc[0] + 9 * Math.cos(a), hc[1] + 9 * Math.sin(a)]); }
  mk("path", { class: "sil", d: poly(hp) }, g);
  mk("path", { class: "nf", d: seg(P(1, 5, 33), P(...HAND)) }, g);
  const leads = mk("g", {}, g), dogsG = mk("g", {}, g);
  const dogs = A.map((a, k) => ({ k, g: mk("g", {}, dogsG), lead: mk("path", { class: "nf lo" }, leads), r: tween(RR[k]), a: tween(a), last: "", sil: null }));

  function draw(d, r, a) {
    const key = r.toFixed(2) + "," + a.toFixed(2);
    if (key === d.last) return false;
    d.last = key;
    d.g.replaceChildren();
    const t = (a * Math.PI) / 180, x = r * Math.cos(t), y = r * Math.sin(t), alongX = a < 45;
    const L = (u, v) => (alongX ? [x + u, y + v] : [x + v, y + u]);
    const blk = (u0, v0, u1, v1, z0, z1, rr, b) => { const p = L(u0, v0), q = L(u1, v1); const [o, i] = rings(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), rr, b); const s = solid(d.g); put(s, prism(P, front, o, i, z0, z1)); return s; };
    for (const [u, v] of [[-6, -3], [4, -3], [-6, 1.2], [4, 1.2]]) blk(u, v, u + 2.2, v + 1.8, 0, 7, 0.8, 0.4);
    const tl = L(-7, 0);
    mk("path", { class: "nf", d: seg(P(tl[0], tl[1], 11), P(...L(-11, 0), 16)) }, d.g);
    const body = blk(-8, -3.4, 7, 3.4, 6, 13, 3, 1);
    const head = blk(5, -2.8, 12, 2.8, 11, 18, 2.4, 0.8);
    d.sil = [body.sil, head.sil];
    const c = L(6, 0);
    d.lead.setAttribute("d", seg(P(...HAND), P(c[0], c[1], 14)));
    return true;
  }

  let order = "", act = -2;
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const d of dogs) { draw(d, tval(d.r, now), tval(d.a, now)); if (!tdone(d.r, now) || !tdone(d.a, now)) moving = true; }
    const depth = (d) => { const t = (tval(d.a, now) * Math.PI) / 180; return tval(d.r, now) * (Math.cos(t) + Math.sin(t)); };
    const o = dogs.slice().sort((p, q) => depth(p) - depth(q));
    const key = o.map((d) => d.k).join();
    if (key !== order) { order = key; o.forEach((d) => dogsG.appendChild(d.g)); }
    paint();
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer on a fixed plane at dog height, picked by its angle from the walker
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 10), r = Math.hypot(x, y);
    if (r < 18 || r > OUT + 14 || x < -10 || y < -10) return -1;
    const a = (Math.atan2(y, x) * 180) / Math.PI;
    let best = 0;
    A.forEach((v, k) => { if (Math.abs(v - a) < Math.abs(A[best] - a)) best = k; });
    return best;
  }

  function paint() {
    const on = act < 0 ? FAV : act;
    dogs.forEach((d, k) => { d.sil.forEach((s) => s.classList.toggle("hi", k === on)); d.lead.setAttribute("class", k === on ? "nf hi" : "nf lo"); });
  }
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    dogs.forEach((d, k) => {
      const delay = from < 0 ? 0 : Math.abs(k - from) * stag;
      tset(d.r, a < 0 ? RR[k] : k === a ? OUT : 40 + (k % 2) * 4, now, delay);
      tset(d.a, a < 0 ? A[k] : clamp(A[k] + Math.sign(k - a) * 7, 0, 90), now, delay);
    });
    paint();
    read.textContent = a < 0 ? "rest" : "dog " + (a + 1);
    B.wake();
  }
  dogs.forEach((d) => draw(d, RR[d.k], A[d.k]));
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "dogwalker",
  means: "A walker with four dogs on fanned leads: the dog under the pointer runs out to the end of its lead, the others fan away.",
  rules: [1, 2, 5, 6],
  range: [0, 40, 80],
  tour: [[290, 190], [226, 210], [150, 200], null],
  mount,
});
