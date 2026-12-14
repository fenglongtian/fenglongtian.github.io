/**
 * 宇宙科技树 · three.js 首屏场景
 * ------------------------------------------------------------
 * 依赖：本地 three.min.js（r128 UMD，全局 THREE），无其他外部请求
 * 视觉结构：
 *   1. 树根扎在一个旋转的螺旋星系里（差速自转的粒子盘）
 *   2. 树干、枝条是发光能量管，光脉冲从树根流向枝头
 *   3. 五大技术分支 + 十五个技能节点，枝头叶子是闪烁的星团
 *   4. 树顶是「超级人工智能」之星，点击进入 /super-ai/
 *   5. 开场生长动画；拖动旋转、悬停点亮整条路径；萤火沿枝条上升
 *   6. 远景星空、星云、流星；移动端降配、减少动态偏好、离屏暂停
 */

(function () {
  'use strict';

  // ===================== 树数据（可改） =====================
  var DATA = {
    root: '前端工程',
    crown: { name: '超级人工智能', link: '/super-ai/' },
    branches: [
      { name: '框架生态', color: 0x66ccff, children: ['Vue', 'React', '状态管理'] },
      { name: '工程化',   color: 0x7f9bff, children: ['Vite', 'Webpack', 'CI / CD'] },
      { name: 'AI 智能体', color: 0xb07fff, children: ['Agent', 'RAG', '多模态'] },
      { name: '全栈后端', color: 0x4fd6c0, children: ['Node.js', 'API', '数据库'] },
      { name: '可视化',   color: 0xffc866, children: ['Three.js', 'Canvas', '动效'] }
    ]
  };

  if (typeof THREE === 'undefined') return;

  var TAU = Math.PI * 2;
  function mq(q) { return !!(window.matchMedia && window.matchMedia(q).matches); }
  var reducedMotion = mq('(prefers-reduced-motion: reduce)');
  var isMobile = mq('(max-width: 768px)');

  // ===================== 容器与标题 =====================
  var stage = document.getElementById('tech-tree');
  if (!stage) {
    stage = document.createElement('section');
    stage.id = 'tech-tree';
    var mainEl = document.querySelector('main');
    if (mainEl) mainEl.parentNode.insertBefore(stage, mainEl);
    else document.body.insertBefore(stage, document.body.firstChild);
  }

  // 标题层用 DOM API 创建，避免被 Hexo 渲染器误解析
  var brandEl = document.querySelector('.navbar-brand strong');
  var sloganEl = document.getElementById('subtitle');
  var hero = document.createElement('div');
  hero.className = 'tt-hero';
  var heroH1 = document.createElement('h1');
  heroH1.textContent = brandEl ? brandEl.textContent.trim() : 'fenglongtian-Blog';
  var heroP = document.createElement('p');
  heroP.textContent = sloganEl ? sloganEl.getAttribute('data-typed-text') : '前端工程师 · 持续构建中的个人小站';
  hero.appendChild(heroH1);
  hero.appendChild(heroP);
  stage.appendChild(hero);

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (err) {
    return; // WebGL 不可用：只保留标题和 CSS 渐变背景
  }

  var stageW = stage.clientWidth || 1000;
  var stageH = stage.clientHeight || 700;
  var PR = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75);
  renderer.setPixelRatio(PR);
  renderer.setSize(stageW, stageH);
  stage.appendChild(renderer.domElement);

  var hint = document.createElement('div');
  hint.className = 'tt-hint';
  hint.textContent = isMobile
    ? '左右滑动旋转 · 点顶端的星，进入「超级人工智能」'
    : '拖动旋转 · 悬停点亮枝条 · 点击顶端的星，进入「超级人工智能」';
  stage.appendChild(hint);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(50, stageW / stageH, 0.1, 200);
  scene.add(camera); // 流星挂在相机上，永远在背景里

  var world = new THREE.Group();
  scene.add(world);

  // ===================== 贴图 =====================
  function canvasTex(size, draw) {
    var c = document.createElement('canvas');
    c.width = c.height = size;
    draw(c.getContext('2d'), size);
    return new THREE.CanvasTexture(c);
  }

  var glowTex = canvasTex(128, function (ctx) {
    var g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });

  var ringTex = canvasTex(128, function (ctx) {
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(64, 64, 50, 0, TAU * 0.72); ctx.stroke();
    ctx.beginPath(); ctx.arc(64, 64, 50, TAU * 0.8, TAU * 0.93); ctx.stroke();
  });

  var flareTex = canvasTex(256, function (ctx) {
    var g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.07, 'rgba(255,255,255,0.85)');
    g.addColorStop(0.22, 'rgba(255,255,255,0.12)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    ctx.globalCompositeOperation = 'lighter';
    var h = ctx.createLinearGradient(0, 0, 256, 0);
    h.addColorStop(0, 'rgba(255,255,255,0)');
    h.addColorStop(0.5, 'rgba(255,255,255,0.9)');
    h.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = h;
    ctx.fillRect(0, 126, 256, 4);
    var v = ctx.createLinearGradient(0, 0, 0, 256);
    v.addColorStop(0, 'rgba(255,255,255,0)');
    v.addColorStop(0.5, 'rgba(255,255,255,0.9)');
    v.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = v;
    ctx.fillRect(126, 0, 4, 256);
  });

  function makeSprite(tex, color, opacity) {
    return new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, color: color, transparent: true, opacity: opacity,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
  }

  function V(x, y, z) { return new THREE.Vector3(x, y, z); }
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }
  function easeOutBack(x) { var c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); }
  function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) * 1.15; }
  function cssColor(hex, a) {
    var c = new THREE.Color(hex);
    return 'rgba(' + Math.round(c.r * 255) + ',' + Math.round(c.g * 255) + ',' + Math.round(c.b * 255) + ',' + a + ')';
  }

  // ===================== 能量枝条（着色器） =====================
  var BRANCH_VS = [
    'varying vec2 vUv;',
    'varying vec3 vN;',
    'varying vec3 vV;',
    'void main() {',
    '  vUv = uv;',
    '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
    '  vV = -mv.xyz;',
    '  vN = normalize(normalMatrix * normal);',
    '  gl_Position = projectionMatrix * mv;',
    '}'
  ].join('\n');

  var BRANCH_FS = [
    'uniform vec3 uColor;',
    'uniform float uGrow, uTime, uStart, uLen, uFlow, uHi, uAlpha;',
    'varying vec2 vUv;',
    'varying vec3 vN;',
    'varying vec3 vV;',
    'void main() {',
    '  if (vUv.x > uGrow) discard;',
    '  float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.5);',
    '  float s = uStart + vUv.x * uLen;',
    '  float p = fract(s * 0.32 - uFlow * uTime * 0.55);',
    '  float pulse = exp(-(1.0 - p) * 12.0);',
    '  float tip = smoothstep(uGrow - 0.06, uGrow, vUv.x) * step(uGrow, 0.999);',
    '  vec3 c = uColor * (0.45 + fres * 1.3 + uHi * 0.9) + vec3(1.0, 0.97, 0.9) * (pulse * (0.9 + uHi) + tip * 1.5);',
    '  float a = (0.35 + fres * 0.65) * uAlpha + pulse * 0.5 + tip + uHi * 0.3;',
    '  gl_FragColor = vec4(c, clamp(a, 0.0, 1.0));',
    '}'
  ].join('\n');

  // 管道沿长度从 r0 收细到 r1
  function makeTube(curve, r0, r1, segs, radial) {
    var geo = new THREE.TubeGeometry(curve, segs, 1, radial, false);
    var pos = geo.attributes.position;
    var uv = geo.attributes.uv;
    var c = new THREE.Vector3();
    var p = new THREE.Vector3();
    for (var i = 0; i < pos.count; i++) {
      var u = uv.getX(i);
      curve.getPointAt(u, c);
      p.fromBufferAttribute(pos, i).sub(c).multiplyScalar(r0 + (r1 - r0) * u).add(c);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    return geo;
  }

  var branches = [];
  function addBranch(o) {
    var len = o.curve.getLength();
    var mat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(o.color) },
        uGrow: { value: 0 },
        uTime: { value: 0 },
        uStart: { value: o.start || 0 },
        uLen: { value: len },
        uFlow: { value: o.flow || 1 },
        uHi: { value: 0 },
        uAlpha: { value: o.alpha || 1 }
      },
      vertexShader: BRANCH_VS,
      fragmentShader: BRANCH_FS,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    var mesh = new THREE.Mesh(makeTube(o.curve, o.r0, o.r1, o.segs || 32, o.radial || 8), mat);
    world.add(mesh);
    var b = { curve: o.curve, mat: mat, t0: o.t0, dur: o.dur, len: len, hiTarget: 0 };
    branches.push(b);
    return b;
  }

  // ===================== 星点（着色器） =====================
  var STAR_VS = [
    'attribute float aSize;',
    'attribute float aPhase;',
    'attribute float aAppear;',
    'attribute vec3 aColor;',
    'uniform float uTime, uT, uPR;',
    'varying vec3 vColor;',
    'varying float vA;',
    'void main() {',
    '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
    '  float tw = 0.65 + 0.35 * sin(uTime * (1.2 + fract(aPhase * 7.3) * 2.0) + aPhase);',
    '  float ap = clamp((uT - aAppear) / 0.8, 0.0, 1.0);',
    '  vA = tw * ap;',
    '  vColor = aColor;',
    '  gl_PointSize = aSize * uPR * (0.6 + 0.4 * tw) * ap * (260.0 / -mv.z);',
    '  gl_Position = projectionMatrix * mv;',
    '}'
  ].join('\n');

  var STAR_FS = [
    'varying vec3 vColor;',
    'varying float vA;',
    'void main() {',
    '  float r = length(gl_PointCoord - 0.5);',
    '  float a = smoothstep(0.5, 0.0, r);',
    '  float core = smoothstep(0.14, 0.0, r);',
    '  float alpha = (a * a + core) * vA;',
    '  if (alpha < 0.01) discard;',
    '  gl_FragColor = vec4(vColor + core * 0.6, alpha);',
    '}'
  ].join('\n');

  var pointMats = [];
  function makeStarPoints(list) {
    var n = list.length;
    var pos = new Float32Array(n * 3);
    var col = new Float32Array(n * 3);
    var size = new Float32Array(n);
    var phase = new Float32Array(n);
    var appear = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      var s = list[i];
      pos[i * 3] = s.p.x; pos[i * 3 + 1] = s.p.y; pos[i * 3 + 2] = s.p.z;
      col[i * 3] = s.c.r; col[i * 3 + 1] = s.c.g; col[i * 3 + 2] = s.c.b;
      size[i] = s.size;
      phase[i] = Math.random() * TAU;
      appear[i] = s.appear;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aAppear', new THREE.BufferAttribute(appear, 1));
    var mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uT: { value: 0 }, uPR: { value: PR } },
      vertexShader: STAR_VS,
      fragmentShader: STAR_FS,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    pointMats.push(mat);
    var pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    return pts;
  }

  // ===================== 节点 =====================
  var nodeList = [];
  var pickables = [];

  function makeTag(n) {
    var el = document.createElement(n.link ? 'a' : 'div');
    el.className = 'tt-tag' + (n.major ? ' tt-major' : '') + (n.link ? ' tt-crown' : '');
    el.textContent = n.link ? n.name + ' →' : n.name;
    if (n.link) el.href = n.link;
    if (!n.link) el.style.borderColor = cssColor(n.color, 0.55);
    stage.appendChild(el);
    return el;
  }

  function addNode(o) {
    var g = new THREE.Group();
    g.position.copy(o.pos);
    g.scale.setScalar(0.001);
    world.add(g);

    var core = new THREE.Mesh(
      new THREE.SphereGeometry(o.size, 20, 20),
      new THREE.MeshBasicMaterial({ color: o.color })
    );
    g.add(core);
    var halo = makeSprite(glowTex, o.color, 0.55);
    halo.scale.setScalar(o.size * 7);
    g.add(halo);
    var ring = null;
    if (o.major) {
      ring = makeSprite(ringTex, o.color, 0.7);
      ring.scale.setScalar(o.size * 4.4);
      g.add(ring);
    }
    var hit = new THREE.Mesh(new THREE.SphereGeometry(Math.max(o.size * 2.4, 0.38), 8, 8));
    hit.visible = false;
    g.add(hit);

    var n = {
      group: g, core: core, halo: halo, ring: ring, name: o.name, size: o.size,
      color: o.color, major: !!o.major, path: o.path, parent: o.parent || null,
      appear: o.appear, link: o.link || null, below: !!o.below,
      phase: Math.random() * TAU, k: 0, hover: 0, tagOpacity: -1
    };
    n.tag = makeTag(n);
    hit.userData.node = n;
    pickables.push(hit);
    nodeList.push(n);
    return n;
  }

  // ===================== 生长出一棵树 =====================
  var BASE_Y = -4.2;
  var DISK_Y = BASE_Y - 1.05;
  var GOLD = 0xffd99a;

  var leaves = [];      // 星团
  var flowPaths = [];   // 萤火路径

  function addCluster(center, color, count, radius, appear) {
    var base = new THREE.Color(color);
    for (var i = 0; i < count; i++) {
      var p = V(gauss() * radius, gauss() * radius * 0.8, gauss() * radius).add(center);
      var c = base.clone().lerp(new THREE.Color(0xffffff), Math.random() * 0.5);
      leaves.push({ p: p, c: c, size: 0.1 + Math.random() * 0.22, appear: appear + Math.random() * 0.6 });
    }
  }

  // 树根：从星系表面汇入树干
  var rootBranches = [];
  for (var ri = 0; ri < 7; ri++) {
    var ra = ri / 7 * TAU + 0.3;
    var rl = 2.6 + Math.random() * 1.8;
    var rc = new THREE.QuadraticBezierCurve3(
      V(0, BASE_Y, 0),
      V(Math.cos(ra) * rl * 0.3, BASE_Y - 0.75, Math.sin(ra) * rl * 0.3),
      V(Math.cos(ra) * rl, DISK_Y + 0.05, Math.sin(ra) * rl)
    );
    rootBranches.push(addBranch({ curve: rc, r0: 0.17, r1: 0.012, color: 0xffc070, t0: 0, dur: 0.9, flow: -1, segs: 24, radial: 6, alpha: 0.8 }));
  }

  // 树干
  var trunkCurve = new THREE.CatmullRomCurve3([
    V(0, BASE_Y, 0), V(0.18, -2.7, 0.1), V(-0.12, -1.1, -0.08), V(0.08, 0.5, 0.05), V(0, 2.3, 0)
  ]);
  var trunkLen = trunkCurve.getLength();
  var trunk = addBranch({ curve: trunkCurve, r0: 0.28, r1: 0.11, color: GOLD, t0: 0.3, dur: 1.4, segs: 72, radial: 14 });

  var rootNode = addNode({
    name: DATA.root, pos: V(0, BASE_Y, 0), color: GOLD, size: 0.26, major: true, below: true,
    path: rootBranches.concat([trunk]), appear: 0.2
  });

  // 五大分支
  var N = DATA.branches.length;
  var heights = [0.5, 0.76, 0.6, 0.86, 0.68];
  DATA.branches.forEach(function (bd, i) {
    var ang = i * TAU / N + 0.35;
    var uT = heights[i % heights.length];
    var p0 = trunkCurve.getPointAt(uT);
    var dir = V(Math.cos(ang), 0, Math.sin(ang));
    var R = 3.3 + (i % 2) * 0.5;
    var rise = 1.4 + (1 - uT) * 1.6;
    var p2 = p0.clone().addScaledVector(dir, R).add(V(0, rise, 0));
    var p1 = p0.clone().addScaledVector(dir, R * 0.45).add(V(0, rise * 0.15, 0));
    var limbCurve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
    var limbStart = trunkLen * uT;
    var t0 = 0.3 + 1.4 * uT;
    var limb = addBranch({ curve: limbCurve, r0: 0.11, r1: 0.045, color: bd.color, t0: t0, dur: 1.1, start: limbStart, segs: 48, radial: 8 });
    var limbPath = [trunk, limb];
    var limbNode = addNode({ name: bd.name, pos: p2, color: bd.color, size: 0.2, major: true, path: limbPath, appear: t0 + 1.0 });
    addCluster(p2, bd.color, isMobile ? 10 : 22, 0.45, t0 + 1.1);

    var childColor = new THREE.Color(bd.color).lerp(new THREE.Color(0xffffff), 0.3).getHex();
    var sides = [-0.95, 0.95, 0.15];
    var lifts = [1.1, 1.35, 1.0];
    var lens = [1.5, 1.6, 1.35];
    var uLs = [0.45, 0.72, 1.0];
    bd.children.forEach(function (cn, j) {
      var uL = uLs[j];
      var q0 = limbCurve.getPointAt(uL);
      var tan = limbCurve.getTangentAt(uL);
      var d = V(tan.x, 0, tan.z).normalize().applyAxisAngle(V(0, 1, 0), sides[j]);
      var end = q0.clone().addScaledVector(d, lens[j]).add(V(0, lifts[j], 0));
      var ctrl = q0.clone().addScaledVector(d, lens[j] * 0.55).add(V(0, lifts[j] * 0.2, 0));
      var cc = new THREE.QuadraticBezierCurve3(q0, ctrl, end);
      var tc = t0 + 1.1 * uL;
      var child = addBranch({ curve: cc, r0: 0.05, r1: 0.022, color: childColor, t0: tc, dur: 0.8, start: limbStart + limb.len * uL, segs: 28, radial: 6 });
      addNode({ name: cn, pos: end, color: childColor, size: 0.12, path: limbPath.concat([child]), parent: limbNode, appear: tc + 0.75 });
      addCluster(end, bd.color, isMobile ? 16 : 38, 0.55, tc + 0.8);

      // 枝头细梢，末端挂一小簇星
      for (var k = 0; k < 2; k++) {
        var ta = Math.random() * TAU;
        var tEnd = end.clone().add(V(Math.cos(ta) * 0.55, 0.35 + Math.random() * 0.4, Math.sin(ta) * 0.55));
        var tCtrl = end.clone().lerp(tEnd, 0.5).add(V(0, -0.12, 0));
        addBranch({ curve: new THREE.QuadraticBezierCurve3(end.clone(), tCtrl, tEnd), r0: 0.022, r1: 0.006, color: childColor, t0: tc + 0.8, dur: 0.5, start: limbStart + limb.len * uL + child.len, segs: 12, radial: 5, alpha: 0.8 });
        addCluster(tEnd, bd.color, isMobile ? 4 : 10, 0.25, tc + 1.2);
      }

      flowPaths.push({
        color: new THREE.Color(childColor),
        segs: [
          { c: trunkCurve, u0: 0, u1: uT, len: trunkLen * uT },
          { c: limbCurve, u0: 0, u1: uL, len: limb.len * uL },
          { c: cc, u0: 0, u1: 1, len: child.len }
        ]
      });
    });
  });

  // 树顶：超级人工智能
  var stemCurve = new THREE.CatmullRomCurve3([V(0, 2.3, 0), V(0.1, 3.4, 0.05), V(0, 4.55, 0)]);
  var stem = addBranch({ curve: stemCurve, r0: 0.11, r1: 0.05, color: GOLD, t0: 1.7, dur: 0.9, start: trunkLen, segs: 32, radial: 10 });
  var CROWN_POS = V(0, 4.95, 0);
  var crown = addNode({
    name: DATA.crown.name, link: DATA.crown.link, pos: CROWN_POS, color: 0xfff1c9, size: 0.36,
    major: true, path: [trunk, stem], appear: 2.6
  });
  crown.halo.scale.setScalar(4.2);
  var crownFlare = makeSprite(flareTex, 0xfff1d6, 0.95);
  crownFlare.scale.setScalar(4.6);
  crown.group.add(crownFlare);
  var crownRings = [];
  [1.0, 1.4].forEach(function (r, i) {
    var pts = [];
    for (var a = 0; a <= 96; a++) pts.push(V(Math.cos(a / 96 * TAU) * r, 0, Math.sin(a / 96 * TAU) * r));
    var line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({
      color: i ? 0x9fd4ff : 0xffd99a, transparent: true, opacity: 0.6,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    line.rotation.set(i ? 1.1 : 0.35, 0, i ? -0.4 : 0.25);
    crown.group.add(line);
    crownRings.push(line);
  });
  addCluster(CROWN_POS, 0xffe3a6, isMobile ? 18 : 40, 0.8, 3.0);
  flowPaths.push({
    color: new THREE.Color(0xffe8b8),
    segs: [
      { c: trunkCurve, u0: 0, u1: 1, len: trunkLen },
      { c: stemCurve, u0: 0, u1: 1, len: stem.len }
    ]
  });

  world.add(makeStarPoints(leaves));

  // ===================== 萤火：沿枝条上升 =====================
  var fireflies = [];
  var ffPoints;
  (function () {
    var count = isMobile ? 40 : 110;
    var list = [];
    for (var i = 0; i < count; i++) {
      var path = flowPaths[i % flowPaths.length];
      var total = 0;
      path.segs.forEach(function (s) { total += s.len; });
      fireflies.push({ path: path, total: total, s: Math.random() * total, speed: 1.1 + Math.random() * 1.2 });
      list.push({ p: V(0, BASE_Y, 0), c: path.color.clone().lerp(new THREE.Color(0xffffff), 0.4), size: 0.28 + Math.random() * 0.18, appear: 3.6 + i * 0.015 });
    }
    ffPoints = makeStarPoints(list);
    world.add(ffPoints);
  })();

  var tmpP = new THREE.Vector3();
  function pathPoint(f, out) {
    var s = f.s;
    var segs = f.path.segs;
    for (var i = 0; i < segs.length; i++) {
      var g = segs[i];
      if (s <= g.len || i === segs.length - 1) {
        var k = clamp01(s / g.len);
        return g.c.getPointAt(g.u0 + (g.u1 - g.u0) * k, out);
      }
      s -= g.len;
    }
    return out;
  }

  // ===================== 螺旋星系（树根所在） =====================
  var galaxyMat;
  (function () {
    var count = isMobile ? 3500 : 9000;
    var pos = new Float32Array(count * 3);
    var col = new Float32Array(count * 3);
    var aR = new Float32Array(count);
    var aAng = new Float32Array(count);
    var aSize = new Float32Array(count);
    var aPhase = new Float32Array(count);
    var inner = new THREE.Color(0xffd9a0);
    var outers = [new THREE.Color(0x5a7bff), new THREE.Color(0x9f7bff), new THREE.Color(0x4fd6c0)];
    var c = new THREE.Color();
    for (var i = 0; i < count; i++) {
      var arm = i % 3;
      var r = 0.35 + Math.pow(Math.random(), 1.6) * 9.6;
      var ang = Math.random() < 0.22
        ? Math.random() * TAU
        : arm * TAU / 3 + r * 0.75 + gauss() * (0.18 + 0.5 / (r * 0.6 + 0.4));
      pos[i * 3 + 1] = DISK_Y + gauss() * 0.13 * (1.25 - r / 10);
      aR[i] = r;
      aAng[i] = ang;
      c.copy(inner).lerp(outers[(Math.random() * 3) | 0], Math.min(r / 7.5, 1));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      aSize[i] = Math.random() < 0.03 ? 0.42 : 0.08 + Math.random() * 0.16;
      aPhase[i] = Math.random() * TAU;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aR', new THREE.BufferAttribute(aR, 1));
    geo.setAttribute('aAng', new THREE.BufferAttribute(aAng, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(aPhase, 1));
    galaxyMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uT: { value: 0 }, uPR: { value: PR } },
      vertexShader: [
        'attribute float aR, aAng, aSize, aPhase;',
        'attribute vec3 aColor;',
        'uniform float uTime, uT, uPR;',
        'varying vec3 vColor;',
        'varying float vA;',
        'void main() {',
        '  float ang = aAng + uTime * 0.22 / (0.5 + aR * 0.25);',
        '  vec3 p = vec3(cos(ang) * aR, position.y, sin(ang) * aR);',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  float rev = smoothstep(aR - 1.5, aR, uT * 7.0);',
        '  float tw = 0.75 + 0.25 * sin(uTime * 1.7 + aPhase);',
        '  vA = rev * tw;',
        '  vColor = aColor;',
        '  gl_PointSize = aSize * uPR * (260.0 / -mv.z) * rev;',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: STAR_FS,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    var pts = new THREE.Points(geo, galaxyMat);
    pts.frustumCulled = false;
    world.add(pts);

    var coreGlow = makeSprite(glowTex, 0xffc98a, 0.55);
    coreGlow.scale.set(11, 3.4, 1);
    coreGlow.position.set(0, DISK_Y, 0);
    world.add(coreGlow);
  })();

  // ===================== 远景：星空、星云 =====================
  (function () {
    var count = isMobile ? 700 : 1600;
    var list = [];
    var palette = [0xffffff, 0xcfe0ff, 0xffe6c8, 0xb8c8ff];
    for (var i = 0; i < count; i++) {
      var r = 38 + Math.random() * 40;
      var th = Math.random() * TAU;
      var ph = Math.acos(2 * Math.random() - 1);
      list.push({
        p: V(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)),
        c: new THREE.Color(palette[(Math.random() * palette.length) | 0]),
        size: Math.random() < 0.05 ? 1.6 : 0.35 + Math.random() * 0.7,
        appear: -10
      });
    }
    scene.add(makeStarPoints(list));

    var neb = [0x3b2a7a, 0x1d4a7a, 0x5a2a6a, 0x1f5a6a, 0x2a3f8a, 0x40307a, 0x184a66, 0x4a2a5a];
    var n = isMobile ? 5 : 8;
    for (var j = 0; j < n; j++) {
      var s = makeSprite(glowTex, neb[j % neb.length], 0.2);
      var a = j / n * TAU;
      s.position.set(Math.cos(a) * 34, 2 + (Math.random() - 0.3) * 14, Math.sin(a) * 34);
      s.scale.setScalar(26 + Math.random() * 14);
      scene.add(s);
    }
  })();

  // 流星：挂在相机上，从背景划过
  var meteors = [];
  function resetMeteor(m) {
    m.wait = 2.5 + Math.random() * 6;
    m.life = 0;
    m.sprite.material.opacity = 0;
    m.sprite.position.set((Math.random() - 0.5) * 50, 12 + Math.random() * 10, -45);
    var sx = m.sprite.position.x > 0 ? -1 : 1;
    m.dir.set(sx * (0.7 + Math.random() * 0.5), -(0.7 + Math.random() * 0.4), 0).normalize();
    m.sprite.material.rotation = Math.atan2(m.dir.y, m.dir.x);
  }
  for (var mi = 0; mi < (isMobile ? 2 : 4); mi++) {
    var ms = makeSprite(glowTex, 0xffffff, 0);
    ms.scale.set(3.2, 0.35, 1);
    camera.add(ms);
    var m = { sprite: ms, dir: new THREE.Vector3(), wait: 0, life: 0 };
    resetMeteor(m);
    m.wait = Math.random() * 4;
    meteors.push(m);
  }

  // ===================== 相机与交互 =====================
  var target = new THREE.Vector3(0, 1, 0);
  var baseDist = 17;
  var yaw = 0.55, pitch = 0.13, yawV = 0, pitchV = 0;
  var autoSpin = reducedMotion ? 0 : 0.06;

  function fitCamera() {
    camera.aspect = stageW / stageH;
    camera.updateProjectionMatrix();
    var h = 2 * Math.tan(camera.fov * Math.PI / 360);
    baseDist = Math.max(19.5 / h, (camera.aspect < 0.8 ? 12.6 : 14.5) / (h * camera.aspect));
    var H = baseDist * h;
    target.y = CROWN_POS.y - 0.13 * H; // 树顶落在标题下方约 37% 处
  }
  fitCamera();

  var raycaster = new THREE.Raycaster();
  var pointer = new THREE.Vector2(-9, -9);
  var hovered = null;
  var dragging = false, moved = false, everDragged = false, touchMode = false;
  var lastX = 0, lastY = 0, downX = 0, downY = 0;
  var dirty = true;

  function setPointer(ev) {
    var rect = stage.getBoundingClientRect();
    pointer.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
  }

  function pick() {
    raycaster.setFromCamera(pointer, camera);
    var hits = raycaster.intersectObjects(pickables, false);
    var n = hits.length ? hits[0].object.userData.node : null;
    return n && n.k > 0.5 ? n : null;
  }

  var canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', function (ev) {
    if (ev.button !== 0) return;
    touchMode = ev.pointerType === 'touch';
    dragging = true;
    moved = false;
    lastX = downX = ev.clientX;
    lastY = downY = ev.clientY;
    yawV = pitchV = 0;
    stage.classList.add('tt-dragging');
  });

  window.addEventListener('pointermove', function (ev) {
    if (dragging) {
      var dx = ev.clientX - lastX;
      var dy = ev.clientY - lastY;
      lastX = ev.clientX;
      lastY = ev.clientY;
      yawV = -dx * 0.006;
      pitchV = dy * 0.003;
      yaw += yawV;
      pitch += pitchV;
      if (Math.abs(ev.clientX - downX) + Math.abs(ev.clientY - downY) > 6) {
        moved = true;
        if (!everDragged) { everDragged = true; hint.classList.add('tt-hide'); }
      }
      dirty = true;
    }
  });

  canvas.addEventListener('pointermove', function (ev) {
    if (ev.pointerType === 'touch') return;
    touchMode = false;
    setPointer(ev);
    dirty = true;
  });

  window.addEventListener('pointerup', function (ev) {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove('tt-dragging');
    if (!moved && ev.target === canvas) {
      setPointer(ev);
      var n = pick();
      if (n && n.link) { window.location.href = n.link; return; }
      if (ev.pointerType === 'touch') hovered = n; // 触屏：点一下显示这一支
    }
    dirty = true;
  });
  window.addEventListener('pointercancel', function () {
    dragging = false;
    stage.classList.remove('tt-dragging');
  });

  canvas.addEventListener('pointerleave', function (ev) {
    if (ev.pointerType === 'touch') return;
    pointer.set(-9, -9);
    dirty = true;
  });

  // ===================== 每帧 =====================
  // 预览用：?tt-t=秒数 直接跳到生长动画的某一时刻
  var jump = /[?&]tt-t=([\d.]+)/.exec(window.location.search);
  var clock = jump ? parseFloat(jump[1]) : 0;
  var lastTs = performance.now();
  var inView = true;
  var tmpV = new THREE.Vector3();

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
    }).observe(stage);
  }

  function updateTags() {
    for (var i = 0; i < nodeList.length; i++) {
      var n = nodeList[i];
      var show = n.k > 0.9 && (n.major || hovered === n || (hovered && hovered === n.parent));
      tmpV.copy(n.group.position).project(camera);
      if (tmpV.z > 1) show = false;
      var x = (tmpV.x * 0.5 + 0.5) * stageW;
      var y = (-tmpV.y * 0.5 + 0.5) * stageH;
      var off = n.link ? 34 : n.major ? 20 : 12;
      n.tag.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,' +
        (n.below ? off + 'px' : 'calc(-100% - ' + off + 'px)') + ')';
      var depth = camera.position.distanceTo(n.group.position) - baseDist;
      var o = show ? Math.max(0.4, Math.min(1, 1 - depth / 9)) : 0;
      if (hovered === n) o = 1;
      o = Math.round(o * 20) / 20;
      n.tag.style.zIndex = n.link ? 6 : depth < 0 ? 5 : 3;
      if (o !== n.tagOpacity) {
        n.tagOpacity = o;
        n.tag.style.opacity = o;
        n.tag.classList.toggle('tt-on', hovered === n);
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (!inView || document.hidden) { lastTs = now; return; }
    var dt = Math.max(0, Math.min((now - lastTs) / 1000, 0.1));
    lastTs = now;

    var still = reducedMotion && !dirty && !dragging && Math.abs(yawV) < 1e-4 && Math.abs(pitchV) < 1e-4;
    if (still) return;
    dirty = false;

    if (!reducedMotion) clock += dt;
    var T = reducedMotion ? 99 : clock;
    var time = reducedMotion ? 0 : clock;

    // 相机：自转 + 拖动惯性 + 开场推近
    if (!dragging) {
      yaw += yawV;
      pitch += pitchV;
      yawV *= 0.93;
      pitchV *= 0.9;
      yaw += autoSpin * dt;
    }
    pitch = Math.max(-0.12, Math.min(0.62, pitch));
    var intro = reducedMotion ? 1 : easeOutCubic(Math.min(T / 3.8, 1));
    var d = baseDist * (1 + 0.45 * (1 - intro));
    var pt = pitch + 0.3 * (1 - intro);
    camera.position.set(
      target.x + Math.sin(yaw) * Math.cos(pt) * d,
      target.y + Math.sin(pt) * d,
      target.z + Math.cos(yaw) * Math.cos(pt) * d
    );
    camera.lookAt(target);

    // 悬停
    // 鼠标：每帧按指针位置拾取；触屏：点选结果由 pointerup 写入，保持到下次点击
    if (!dragging && !touchMode) hovered = pointer.x > -2 ? pick() : null;
    stage.classList.toggle('tt-pointer', !!(hovered && hovered.link));

    // 枝条生长、光脉冲、路径高亮
    var hiSet = hovered ? hovered.path : null;
    for (var i = 0; i < branches.length; i++) {
      var b = branches[i];
      var u = b.mat.uniforms;
      u.uGrow.value = clamp01((T - b.t0) / b.dur);
      u.uTime.value = time;
      b.hiTarget = hiSet && hiSet.indexOf(b) >= 0 ? 1 : 0;
      u.uHi.value = reducedMotion ? b.hiTarget : u.uHi.value + (b.hiTarget - u.uHi.value) * 0.12;
    }

    // 节点：弹出 + 呼吸 + 悬停放大
    for (var j = 0; j < nodeList.length; j++) {
      var nd = nodeList[j];
      var k = clamp01((T - nd.appear) / 0.6);
      nd.k = k;
      nd.hover += ((hovered === nd ? 1 : 0) - nd.hover) * (reducedMotion ? 1 : 0.15);
      var breath = reducedMotion ? 1 : 1 + Math.sin(time * 1.6 + nd.phase) * 0.07;
      nd.group.scale.setScalar(Math.max(0.001, easeOutBack(k)) * breath * (1 + nd.hover * 0.35));
      nd.halo.material.opacity = 0.5 + nd.hover * 0.4;
      if (nd.ring) nd.ring.material.rotation = time * 0.8 + nd.phase;
    }
    crownFlare.material.rotation = time * 0.15;
    crownFlare.material.opacity = 0.75 + Math.sin(time * 1.3) * 0.2;
    crownRings[0].rotation.y = time * 0.6;
    crownRings[1].rotation.y = -time * 0.45;

    // 星点
    for (var p = 0; p < pointMats.length; p++) {
      pointMats[p].uniforms.uTime.value = time;
      pointMats[p].uniforms.uT.value = T;
    }
    galaxyMat.uniforms.uTime.value = time;
    galaxyMat.uniforms.uT.value = T;

    // 萤火上升
    if (!reducedMotion) {
      var arr = ffPoints.geometry.attributes.position;
      for (var f = 0; f < fireflies.length; f++) {
        var ff = fireflies[f];
        ff.s += ff.speed * dt;
        if (ff.s > ff.total) ff.s = 0;
        pathPoint(ff, tmpP);
        arr.setXYZ(f, tmpP.x, tmpP.y, tmpP.z);
      }
      arr.needsUpdate = true;

      for (var q = 0; q < meteors.length; q++) {
        var mt = meteors[q];
        if (mt.wait > 0) { mt.wait -= dt; continue; }
        mt.life += dt;
        mt.sprite.position.addScaledVector(mt.dir, 38 * dt);
        mt.sprite.material.opacity = Math.sin(Math.min(mt.life / 1.1, 1) * Math.PI) * 0.85;
        if (mt.life > 1.1) resetMeteor(mt);
      }
    } else {
      // 静态模式：萤火停在各自位置
      var arr2 = ffPoints.geometry.attributes.position;
      for (var f2 = 0; f2 < fireflies.length; f2++) {
        pathPoint(fireflies[f2], tmpP);
        arr2.setXYZ(f2, tmpP.x, tmpP.y, tmpP.z);
      }
      arr2.needsUpdate = true;
    }

    updateTags();
    renderer.render(scene, camera);
  }

  requestAnimationFrame(frame);

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { lastTs = performance.now(); dirty = true; }
  });

  window.addEventListener('resize', function () {
    stageW = stage.clientWidth || stageW;
    stageH = stage.clientHeight || stageH;
    renderer.setSize(stageW, stageH);
    fitCamera();
    dirty = true;
  });
})();
