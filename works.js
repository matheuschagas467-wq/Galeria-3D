/**
 * works.js — Define e constrói as 5 obras procedurais
 * Cada obra expõe: { meta, build(scene), update(dt), uniforms, controls[] }
 */
'use strict';

window.WORKS = [];

/* ── Helpers ─────────────────────────────────────────────── */
function makeShaderMat(vert, frag, uniforms, opts = {}) {
  return new THREE.ShaderMaterial({
    vertexShader:   vert,
    fragmentShader: frag,
    uniforms:       uniforms,
    side:           opts.side       || THREE.FrontSide,
    transparent:    opts.transparent || false,
    depthWrite:     opts.depthWrite !== undefined ? opts.depthWrite : true,
    blending:       opts.blending   || THREE.NormalBlending,
  });
}

/* ────────────────────────────────────────────────────────────
   OBRA 1 — Esfera de Ruído
──────────────────────────────────────────────────────────── */
WORKS.push({
  meta: {
    num:   '01',
    title: 'Esfera de Ruído',
    tech:  'Vertex Displacement · fBm · Cosine Palette',
    desc:  'Uma esfera subdividida deformada por fractional Brownian motion (fBm). Cada vértice é deslocado ao longo de sua normal com base em noise 3D acumulado em 5 oitavas, criando uma superfície orgânica em constante mutação.',
    color: '#a78bfa',
  },
  _group: null,
  _mat:   null,

  build(scene) {
    this._group = new THREE.Group();

    const uniforms = {
      uTime:     { value: 0 },
      uDisplace: { value: 0.55 },
      uPalette:  { value: 0.0 },
    };
    this._uniforms = uniforms;
    this._controls = [
      { label: 'Deslocamento', key: 'uDisplace', min: 0, max: 1.2, step: 0.01 },
      { label: 'Paleta',       key: 'uPalette',  min: 0, max: 1,   step: 0.01 },
    ];

    const geo = new THREE.SphereGeometry(1.6, 128, 128);
    const mat = makeShaderMat(SHADERS.noiseSphere.vertex, SHADERS.noiseSphere.fragment, uniforms);
    this._mat = mat;

    const mesh = new THREE.Mesh(geo, mat);
    this._group.add(mesh);

    // Wireframe overlay
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x7c3aed, wireframe: true, opacity: 0.06, transparent: true });
    const wire    = new THREE.Mesh(new THREE.SphereGeometry(1.62, 32, 32), wireMat);
    this._group.add(wire);

    scene.add(this._group);
    this._group.visible = false;
    return this._group;
  },

  update(dt) {
    if (!this._uniforms) return;
    this._uniforms.uTime.value += dt;
    this._group.rotation.y += dt * 0.06;
  },
});

/* ────────────────────────────────────────────────────────────
   OBRA 2 — Nó Toroidal
──────────────────────────────────────────────────────────── */
WORKS.push({
  meta: {
    num:   '02',
    title: 'Nó Toroidal',
    tech:  'TorusKnotGeometry · UV Colour · Edge Glow',
    desc:  'Um torus knot (p=3, q=5) com cor calculada pelo eixo U das coordenadas UV, percorrida no tempo. O brilho nas arestas usa a diferença entre a normal do fragmento e a direção da câmera para simular um rim light procedural.',
    color: '#f59e0b',
  },
  _group:    null,
  _uniforms: null,

  build(scene) {
    this._group = new THREE.Group();

    const uniforms = {
      uTime:    { value: 0 },
      uPalette: { value: 0.0 },
    };
    this._uniforms = uniforms;
    this._controls = [
      { label: 'Paleta', key: 'uPalette', min: 0, max: 1, step: 0.01 },
    ];

    const geo = new THREE.TorusKnotGeometry(1.2, 0.38, 300, 32, 3, 5);
    const mat = makeShaderMat(SHADERS.torusKnot.vertex, SHADERS.torusKnot.fragment, uniforms);

    const mesh = new THREE.Mesh(geo, mat);
    this._group.add(mesh);

    scene.add(this._group);
    this._group.visible = false;
    return this._group;
  },

  update(dt) {
    if (!this._uniforms) return;
    this._uniforms.uTime.value += dt;
    this._group.rotation.x += dt * 0.04;
    this._group.rotation.y += dt * 0.09;
  },
});

/* ────────────────────────────────────────────────────────────
   OBRA 3 — Atrator de Lorenz
──────────────────────────────────────────────────────────── */
WORKS.push({
  meta: {
    num:   '03',
    title: 'Atrator de Lorenz',
    tech:  'Points · Sistema de Equações Diferenciais · Alpha Blending',
    desc:  'Visualização do sistema caótico de Lorenz (σ=10, ρ=28, β=8/3) com 12.000 pontos integrados por Runge-Kutta. Partículas inicializadas com pequenas perturbações revelam a sensibilidade às condições iniciais — coração do caos determinístico.',
    color: '#34d399',
  },
  _group:    null,
  _uniforms: null,
  _N:        12000,

  build(scene) {
    this._group = new THREE.Group();

    // Integrar atrator de Lorenz (RK4)
    const N   = this._N;
    const pos = new Float32Array(N * 3);
    const idx = new Float32Array(N);

    const sigma = 10, rho = 28, beta = 8 / 3;
    function lorenzDeriv(x, y, z) {
      return [sigma * (y - x), x * (rho - z) - y, x * y - beta * z];
    }

    // Múltiplas trajectórias com seeds diferentes
    const trajCount = 12;
    const trajLen   = Math.floor(N / trajCount);

    for (let t = 0; t < trajCount; t++) {
      let x = 0.1 + t * 0.02, y = 0 + t * 0.01, z = 20 + t * 0.5;
      const dt = 0.008;

      for (let i = 0; i < trajLen; i++) {
        const gi = (t * trajLen + i) * 3;
        // Normalise into [-1,1] range (Lorenz range ~±20)
        pos[gi]     = x / 22;
        pos[gi + 1] = (z - 25) / 22;
        pos[gi + 2] = y / 22;
        idx[t * trajLen + i] = i / trajLen;

        const [dx1, dy1, dz1] = lorenzDeriv(x, y, z);
        const [dx2, dy2, dz2] = lorenzDeriv(x + dx1*dt/2, y + dy1*dt/2, z + dz1*dt/2);
        const [dx3, dy3, dz3] = lorenzDeriv(x + dx2*dt/2, y + dy2*dt/2, z + dz2*dt/2);
        const [dx4, dy4, dz4] = lorenzDeriv(x + dx3*dt,   y + dy3*dt,   z + dz3*dt);
        x += dt * (dx1 + 2*dx2 + 2*dx3 + dx4) / 6;
        y += dt * (dy1 + 2*dy2 + 2*dy3 + dy4) / 6;
        z += dt * (dz1 + 2*dz2 + 2*dz3 + dz4) / 6;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aIndex',   new THREE.BufferAttribute(idx, 1));

    const uniforms = {
      uTime:    { value: 0 },
      uPalette: { value: 0.3 },
    };
    this._uniforms = uniforms;
    this._controls = [
      { label: 'Paleta', key: 'uPalette', min: 0, max: 1, step: 0.01 },
    ];

    const mat = makeShaderMat(SHADERS.lorenz.vertex, SHADERS.lorenz.fragment, uniforms, {
      transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geo, mat);
    points.scale.setScalar(2.2);
    this._group.add(points);

    scene.add(this._group);
    this._group.visible = false;
    return this._group;
  },

  update(dt) {
    if (!this._uniforms) return;
    this._uniforms.uTime.value += dt;
    this._group.rotation.y += dt * 0.07;
    this._group.rotation.x  = Math.sin(this._uniforms.uTime.value * 0.07) * 0.2;
  },
});

/* ────────────────────────────────────────────────────────────
   OBRA 4 — Plano de Ondas
──────────────────────────────────────────────────────────── */
WORKS.push({
  meta: {
    num:   '04',
    title: 'Plano de Ondas',
    tech:  'PlaneGeometry · Vertex Shader Waves · Grid SDF',
    desc:  'Uma malha plana de alta subdivisão deformada por três ondas senoidais sobrepostas no vertex shader. A cor usa paleta de Inigo Quilez com variação pela altura, e linhas de grade são desenhadas via SDF no fragment shader.',
    color: '#38bdf8',
  },
  _group:    null,
  _uniforms: null,

  build(scene) {
    this._group = new THREE.Group();

    const uniforms = {
      uTime:      { value: 0 },
      uAmplitude: { value: 0.7 },
      uPalette:   { value: 0.0 },
    };
    this._uniforms = uniforms;
    this._controls = [
      { label: 'Amplitude', key: 'uAmplitude', min: 0, max: 2,   step: 0.01 },
      { label: 'Paleta',    key: 'uPalette',   min: 0, max: 1,   step: 0.01 },
    ];

    const geo = new THREE.PlaneGeometry(6, 6, 180, 180);
    // Rotate to lie flat
    geo.rotateX(-Math.PI / 2);

    const mat = makeShaderMat(SHADERS.wavePlane.vertex, SHADERS.wavePlane.fragment, uniforms);
    const mesh = new THREE.Mesh(geo, mat);
    this._group.add(mesh);

    scene.add(this._group);
    this._group.visible = false;
    return this._group;
  },

  update(dt) {
    if (!this._uniforms) return;
    this._uniforms.uTime.value += dt;
  },
});

/* ────────────────────────────────────────────────────────────
   OBRA 5 — Cubo de Cristal
──────────────────────────────────────────────────────────── */
WORKS.push({
  meta: {
    num:   '05',
    title: 'Cubo de Cristal',
    tech:  'BoxGeometry · Fresnel · fBm Interior · Transparência',
    desc:  'Um cubo com material semitransparente que simula o interior de um cristal. O shader calcula Fresnel em tempo real para o brilho nas arestas e usa fBm 3D para variações internas de cor, criando a ilusão de inclusões minerais.',
    color: '#c084fc',
  },
  _group:    null,
  _uniforms: null,

  build(scene) {
    this._group = new THREE.Group();

    const uniforms = {
      uTime:    { value: 0 },
      uPalette: { value: 0.0 },
    };
    this._uniforms = uniforms;
    this._controls = [
      { label: 'Paleta', key: 'uPalette', min: 0, max: 1, step: 0.01 },
    ];

    // Multiple nested cubes for depth effect
    const sizes = [1.8, 1.3, 0.85];
    sizes.forEach((s, i) => {
      const geo = new THREE.BoxGeometry(s, s, s, 4, 4, 4);
      const mat = makeShaderMat(SHADERS.crystalCube.vertex, SHADERS.crystalCube.fragment, uniforms, {
        transparent: true, side: THREE.DoubleSide, depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      this._group.add(mesh);
    });

    // Edges highlight
    const edgesGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.82, 1.82, 1.82));
    const edgesMat = new THREE.LineBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.5 });
    const edges    = new THREE.LineSegments(edgesGeo, edgesMat);
    this._group.add(edges);

    scene.add(this._group);
    this._group.visible = false;
    return this._group;
  },

  update(dt) {
    if (!this._uniforms) return;
    this._uniforms.uTime.value += dt;
    this._group.rotation.x += dt * 0.07;
    this._group.rotation.y += dt * 0.11;
    this._group.rotation.z += dt * 0.04;
  },
});
