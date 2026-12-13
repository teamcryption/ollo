/**
 * Flying pendulum clock: a turned two-step plinth, a tall spindle with a
 * crown, two slim posts at either side, and a ball on a thread hung from the
 * spindle's top. The pointer chooses a post: the ball whirls round on its
 * thread and wraps that post, the thread coiling on it. At rest the ball flies
 * out in front, taut, bright. The slider is how quickly the ball swings.
 *
 * The pattern: a continuous aim (a spring on the ball's angle, one on the
 * wrap); the hit is on the plinth's top plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, lerp, open, poly, prism, proj, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 34, HB = 12, PR = 24, PH = 50, SH = 86, R = 22, BZ = 46, BR = 4.5, REST = Math.PI * 0.06;
const POSTS = [Math.PI * 0.75, -Math.PI * 0.25];
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [0, 0, SH + 4]], 200, 166);
  const P = proj(C), front = facing(C), S = C.S;
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, RB, 64), disc(0, 0, RB - 2, 64), 0, HB * 0.55));
  put(solid(g), prism(P, front, disc(0, 0, RB - 6, 56), disc(0, 0, RB - 8, 56), HB * 0.55, HB));
  const fixed = mk("g", {}, g);
  const posts = POSTS.map((a, k) => {
    const x = PR * Math.cos(a), y = PR * Math.sin(a), s = solid(fixed);
    put(s, prism(P, front, disc(x, y, 1.6, 16), null, HB, PH));
    put(solid(fixed), prism(P, front, disc(x, y, 2.6, 16), disc(x, y, 1.8, 16), PH, PH + 2.2));
    return { k, a, x, y, s };
  });
  put(solid(fixed), prism(P, front, disc(0, 0, 4.5, 24), disc(0, 0, 3.3, 24), HB, HB + 4));
  put(solid(fixed), prism(P, front, disc(0, 0, 1.9, 16), null, HB + 4, SH));
  put(solid(fixed), prism(P, front, disc(0, 0, 4, 24), disc(0, 0, 2.8, 24), SH, SH + 2.4));
  const T = [0, 0, SH - 2];
  const bg = mk("g", {}, g);
  const thread = mk("path", { class: "nf" }, bg), coil = mk("path", { class: "nf lo" }, bg);
  const ball = mk("path", { class: "sil" }, bg);
  const ph = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) }), wr = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let post = posts[0], last = "", front0 = null;
  const circle = (c, r) => { const o = []; for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2; o.push([c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]); } return o; };

  function draw() {
    const a = ph.x, w = Math.max(0, Math.min(1, wr.x)), key = a.toFixed(4) + w.toFixed(4);
    if (key === last) return;
    last = key;
    const free = [R * Math.cos(a), R * Math.sin(a), BZ];
    const pa = post.a, tight = [(PR + 5) * Math.cos(pa), (PR + 5) * Math.sin(pa), PH - 12];
    const b = free.map((v, i) => lerp(v, tight[i], w));
    const W = [PR * Math.cos(pa), PR * Math.sin(pa), PH - 3];
    const mid = T.map((v, i) => lerp((v + b[i]) / 2, W[i], w));
    thread.setAttribute("d", open([P(...T), P(...mid), P(...b)]));
    let cd = "";
    if (w > 0.35) {
      const n = Math.round(1 + (w - 0.35) * 4.6);
      for (let i = 0; i < n; i++) cd += poly(disc(post.x, post.y, 2.4, 14).map((q) => P(q.u, q.v, PH - 4 - i * 2.4)));
    }
    coil.setAttribute("d", cd);
    ball.setAttribute("d", poly(circle(P(...b), BR * S)));
    const fr = b[0] + b[1] > 0;
    if (fr !== front0) { front0 = fr; if (fr) fixed.after(bg); else fixed.before(bg); }
  }

  const B = register(stage, (dt) => {
    const m1 = stepS(ph, dt), m2 = stepS(wr, dt);
    draw();
    return m1 || m2;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    if (over) {
      let bd = Infinity;
      for (const p of posts) { const d = Math.hypot(over[0] - p.x, over[1] - p.y); if (d < bd) { bd = d; if (p !== post) { post = p; last = ""; } } }
      ph.t = ph.t + wrap(post.a - ph.t);
      wr.t = 1;
      const rpm = Math.round(30 + 30 * Math.min(1, Math.hypot(over[0], over[1]) / RB));
      read.textContent = rpm + " rpm";
    } else {
      ph.t = ph.t + wrap(REST - ph.t);
      wr.t = 0;
      read.textContent = "rest";
    }
    ball.classList.toggle("hi", !over);
    for (const p of posts) p.s.sil.classList.toggle("hi", !!over && p === post);
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const c = P(0, 0, HB), top = P(0, 0, SH)[1];
      over = Math.abs(p[0] - c[0]) > RB * S * 1.5 || p[1] < top - 10 || p[1] > c[1] + RB * S * 0.6 ? null : unproj(C, p[0], c[1], HB);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw();
  return {
    set: (v) => { for (const s of [ph, wr]) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "flyingpendulum",
  means: "A flying pendulum clock: the ball whirls on its thread and wraps the post nearest the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 125], [262, 130], [150, 230], null],
  mount,
});
