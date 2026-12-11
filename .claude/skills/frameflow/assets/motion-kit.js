/* motion-kit.js: small helpers for HyperFrames promo videos (GSAP timeline in, pure function of time).
   Rules baked in: every tween is deterministic; initial states come from fromTo() so frame 0 is right after seek(0);
   no letter-spacing/left/top tweens (use x/y/scale/opacity/filter). Load after gsap, before the scene script. */
(function () {
  const MK = (window.MK = {});
  const EZ = { out: 'power3.out', back: 'back.out(1.7)', soft: 'expo.out', io: 'power2.inOut' };
  MK.EZ = EZ;

  // wrap words of an element in inline-block spans (keeps <br> and nested tags)
  MK.words = (el) => {
    const out = [];
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span');
            s.className = 'w'; s.style.display = 'inline-block'; s.textContent = p;
            frag.appendChild(s); out.push(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
    return out;
  };

  // kinetic text: words slide up and go blur-to-sharp. Max ~6 words on screen at once.
  MK.kinetic = (tl, el, t, o = {}) => {
    const ws = MK.words(el);
    tl.fromTo(ws, { opacity: 0, y: o.y ?? 34, filter: 'blur(12px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: o.d ?? 0.55, ease: EZ.out, stagger: o.s ?? 0.07 }, t);
    if (o.out !== undefined) tl.to(ws, { opacity: 0, y: -20, filter: 'blur(8px)', duration: 0.3, ease: 'power2.in', stagger: 0.02 }, o.out);
    return ws;
  };

  // number counter
  MK.count = (tl, el, from, to, t, d, fmt) => {
    const f = fmt || ((v) => Math.round(v).toString());
    const o = { v: from };
    el.textContent = f(from);
    tl.to(o, { v: to, duration: d, ease: 'power2.out', onUpdate: () => { el.textContent = f(o.v); } }, t);
  };

  // pop-in with spring (stagger via t)
  MK.pop = (tl, el, t, o = {}) => tl.fromTo(el, { opacity: 0, scale: o.s ?? 0.6, y: o.y ?? 12 }, { opacity: 1, scale: 1, y: 0, duration: o.d ?? 0.45, ease: EZ.back }, t);

  // SVG path draws itself
  MK.draw = (tl, path, t, d) => {
    const len = path.getTotalLength();
    tl.fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: d, ease: EZ.io }, t);
  };

  // glowing pulse travelling along a path
  MK.pulse = (tl, path, t, d) => {
    const len = path.getTotalLength();
    const p = path.cloneNode(); p.removeAttribute('id'); p.setAttribute('class', 'pulse');
    path.parentNode.appendChild(p);
    gsap.set(p, { strokeDasharray: `46 ${len + 90}`, strokeDashoffset: 46, opacity: 0 });
    tl.set(p, { opacity: 1 }, t).to(p, { strokeDashoffset: -len, duration: d, ease: 'none' }, t).set(p, { opacity: 0 }, t + d);
  };

  // click ripple at stage coords
  MK.ripple = (tl, stage, x, y, t, cls) => {
    const r = document.createElement('div');
    r.className = 'ripple ' + (cls || '');
    r.style.left = x - 28 + 'px'; r.style.top = y - 28 + 'px';
    stage.appendChild(r);
    tl.fromTo(r, { scale: 0.2, opacity: 0 }, { scale: 1, opacity: 0.9, duration: 0.12, ease: 'none' }, t)
      .to(r, { scale: 2.4, opacity: 0, duration: 0.55, ease: 'power2.out' }, t + 0.12);
  };

  // cursor travels pts=[{t,x,y}], first point fades it in. Clicks: [{t}] squash + ripple at cursor location
  MK.cursor = (tl, stage, cur, pts, clicks = []) => {
    const at = (t) => { let p = pts[0]; for (const q of pts) if (q.t <= t) p = q; return p; };
    tl.fromTo(cur, { x: pts[0].x, y: pts[0].y, opacity: 0 }, { opacity: 1, duration: 0.2 }, pts[0].t);
    for (let i = 1; i < pts.length; i++) tl.to(cur, { x: pts[i].x, y: pts[i].y, duration: pts[i].t - pts[i - 1].t, ease: 'power2.inOut' }, pts[i - 1].t);
    clicks.forEach((c) => {
      const p = at(c.t);
      tl.to(cur, { scale: 0.82, duration: 0.07 }, c.t).to(cur, { scale: 1, duration: 0.18, ease: EZ.back }, c.t + 0.07);
      MK.ripple(tl, stage, p.x + 4, p.y + 4, c.t);
    });
    if (pts.out !== undefined) tl.to(cur, { opacity: 0, duration: 0.25 }, pts.out);
  };

  // floating 3D screen: starts tilted, eases flat
  MK.float3d = (tl, el, t, d, from = {}, to = {}) => {
    tl.fromTo(el, { transformPerspective: 1700, rotationY: from.ry ?? -14, rotationX: from.rx ?? 8, y: from.y ?? 70, x: from.x ?? 0, scale: from.s ?? 0.9, opacity: 0 },
      { transformPerspective: 1700, rotationY: to.ry ?? 0, rotationX: to.rx ?? 0, y: to.y ?? 0, x: to.x ?? 0, scale: to.s ?? 1, opacity: 1, duration: d, ease: EZ.soft }, t);
  };

  // slow camera push-in on any element
  MK.push = (tl, el, t, d, s = 1.06, o = {}) => tl.to(el, { scale: s, x: o.x ?? 0, y: o.y ?? 0, duration: d, ease: 'sine.inOut', transformOrigin: o.origin || '50% 50%' }, t);

  // group transition: zoom-through out / in (never a plain crossfade)
  MK.zoomOut = (tl, el, t, d = 0.45) => tl.to(el, { opacity: 0, scale: 1.12, filter: 'blur(10px)', duration: d, ease: 'power2.in' }, t);
  MK.zoomIn = (tl, el, t, d = 0.55) => tl.fromTo(el, { opacity: 0, scale: 0.9, filter: 'blur(10px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: d, ease: EZ.soft }, t);

  // shimmer sweep across a button (el has overflow hidden, child .shine)
  MK.shimmer = (tl, shine, t, d = 0.9, reps = 1) => {
    for (let i = 0; i < reps; i++) tl.fromTo(shine, { x: -260, opacity: 0.9 }, { x: 520, opacity: 0.9, duration: d, ease: 'power2.inOut' }, t + i * 1.6);
  };

  // ---- v2 helpers: camera, travelling objects, particles, QR (added for the UPI demo) ----
  // seeded random so every render is identical
  MK.rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // point at progress p (0..1) along a polyline
  MK.along = (pts, p) => {
    let L = 0; const seg = [];
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
    let r = p * L;
    for (let i = 0; i < seg.length; i++) {
      if (r <= seg[i] || i === seg.length - 1) { const f = seg[i] ? Math.min(1, r / seg[i]) : 0; return { x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f, a: Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]) * 180 / Math.PI }; }
      r -= seg[i];
    }
  };

  // curved path between two points, sampled to a polyline (h = bulge height, negative = downwards)
  MK.arc = (a, b, h = 120, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(Math.PI * u) * h]; });

  // Camera over a big "world" div. views: {cx,cy,s}. Layers (parallax) follow with factor f.
  // cam.at(view) sets the start view, cam.go(t, d, view, ease) moves; moves must not overlap.
  MK.camera = (tl, world, layers = [], vw = 1920, vh = 1080) => {
    const xy = (v) => ({ x: vw / 2 - v.cx * v.s, y: vh / 2 - v.cy * v.s, scale: v.s });
    let cur = null;
    const lay = (v) => layers.map((l) => ({ el: l.el, x: -v.cx * l.f, y: -(v.cy - vh / 2) * l.f * 0.5, scale: 1 + (v.s - 1) * l.f * 0.4 }));
    return {
      at(v) { cur = v; tl.set(world, { ...xy(v), transformOrigin: '0 0' }, 0); lay(v).forEach((l) => tl.set(l.el, { x: l.x, y: l.y, scale: l.scale }, 0)); },
      go(t, d, v, ease = 'power3.inOut') {
        tl.fromTo(world, { ...xy(cur) }, { ...xy(v), duration: d, ease, immediateRender: false }, t);
        const a = lay(cur), b = lay(v);
        a.forEach((l, i) => tl.fromTo(l.el, { x: l.x, y: l.y, scale: l.scale }, { x: b[i].x, y: b[i].y, scale: b[i].scale, duration: d, ease, immediateRender: false }, t));
        cur = v;
      },
      get view() { return cur; },
    };
  };

  // small glowing object flies along a polyline, with a fading trail of ghosts. el: absolutely placed at 0,0 (x/y are tweened).
  MK.fly = (tl, el, pts, t, d, o = {}) => {
    const st = { p: 0 };
    const off = o.off || [0, 0];
    const set = () => { const q = MK.along(pts, st.p); const p = { x: q.x + off[0], y: q.y + off[1] }; if (o.rot) p.rotation = q.a + (o.rotOff || 0); gsap.set(el, p); };
    tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.12 }, t);
    tl.to(st, { p: 1, duration: d, ease: o.ease || 'power2.inOut', onUpdate: set }, t);
    if (o.trail) {
      const host = el.parentNode;
      for (let k = 1; k <= o.trail; k++) {
        const g = document.createElement('div');
        g.style.cssText = `position:absolute;left:0;top:0;width:${o.gsz || 34}px;height:${o.gsz || 34}px;margin:${-(o.gsz || 34) / 2}px 0 0 ${-(o.gsz || 34) / 2}px;border-radius:50%;background:${o.gcol || 'rgba(255,200,80,.9)'};box-shadow:0 0 22px ${o.gcol || 'rgba(255,190,60,.9)'};opacity:0;pointer-events:none`;
        host.insertBefore(g, el);
        const sg = { p: 0 };
        tl.set(g, { opacity: 0.5 * (1 - k / (o.trail + 1)), scale: 1 - k / (o.trail + 2) }, t + 0.05 * k);
        tl.to(sg, { p: 1, duration: d, ease: o.ease || 'power2.inOut', onUpdate: () => { const q = MK.along(pts, sg.p); gsap.set(g, { x: q.x + off[0], y: q.y + off[1] }); } }, t + 0.045 * k);
        tl.set(g, { opacity: 0 }, t + d + 0.045 * k + 0.02);
      }
    }
    return st;
  };

  // burst of sparkles from a point (host in world/stage coordinates)
  MK.burst = (tl, host, x, y, t, o = {}) => {
    const r = MK.rng(o.seed || 7), n = o.n || 18, cols = o.cols || ['#ffd166', '#22c55e', '#38bdf8', '#f472b6', '#fff'];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.5, dist = (o.r || 200) * (0.5 + r() * 0.7), sz = 8 + r() * 12;
      const d = document.createElement('div');
      d.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${sz}px;height:${sz}px;margin:${-sz / 2}px 0 0 ${-sz / 2}px;border-radius:${r() > 0.5 ? '50%' : '3px'};background:${cols[i % cols.length]};box-shadow:0 0 12px ${cols[i % cols.length]};opacity:0;pointer-events:none`;
      host.appendChild(d);
      tl.fromTo(d, { opacity: 1, x: 0, y: 0, scale: 1, rotation: 0 }, { opacity: 0, x: Math.cos(a) * dist, y: Math.sin(a) * dist + 40, scale: 0.2, rotation: r() * 360, duration: o.d || 0.9, ease: 'power3.out', immediateRender: false }, t + r() * 0.08);
    }
  };

  // QR-looking code as inline SVG (decorative, not scannable): finder squares + seeded modules
  MK.qr = (seed = 3, n = 25, fg = '#0b1030') => {
    const r = MK.rng(seed); let d = '';
    const fin = (x, y) => x < 8 && y < 8 || x >= n - 8 && y < 8 || x < 8 && y >= n - 8;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fin(x, y) && r() > 0.52) d += `M${x} ${y}h1v1h-1z`;
    const eye = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" fill="${fg}"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="${fg}"/>`;
    return `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" width="100%" height="100%"><rect x="-1" y="-1" width="${n + 2}" height="${n + 2}" fill="#fff"/><path d="${d}" fill="${fg}"/>${eye(0, 0)}${eye(n - 7, 0)}${eye(0, n - 7)}</svg>`;
  };
})();
