/**
 * app.js — Galeria 3D de Arte Procedural
 * Three.js r128 · OrbitControls · Shader Materials
 */
'use strict';

/* ── Scene globals ──────────────────────────────────────────── */
let renderer, scene, camera, controls;
let rafId      = null;
let lastTime   = 0;
let bloomPass  = null; // optional post-fx

let currentWork = -1;
let tourActive  = false;
let tourTimer   = 0;
const TOUR_INTERVAL = 8; // seconds per work

/* ── Loading helpers ────────────────────────────────────────── */
let loadProgress = 0;
function setProgress(p, msg) {
  loadProgress = p;
  document.getElementById('loading-fill').style.width = p + '%';
  if (msg) document.getElementById('loading-msg').textContent = msg;
}

/* ── Init ───────────────────────────────────────────────────── */
function init() {
  setProgress(10, 'Criando renderer…');

  const canvas = document.getElementById('canvas');

  // Renderer
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x080810, 1);
  renderer.outputEncoding = THREE.sRGBEncoding;

  setProgress(25, 'Construindo cena…');

  // Scene
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x080810, 0.04);

  // Camera
  camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 200);
  camera.position.set(0, 0, 5);

  // Lights
  const ambient = new THREE.AmbientLight(0x222244, 1.2);
  scene.add(ambient);
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
  dirLight.position.set(5, 8, 5);
  scene.add(dirLight);
  const rimLight = new THREE.PointLight(0x4040ff, 1.5, 20);
  rimLight.position.set(-4, 2, -4);
  scene.add(rimLight);

  // Controls
  controls = new THREE.OrbitControls(camera, canvas);
  controls.enableDamping  = true;
  controls.dampingFactor  = 0.07;
  controls.minDistance    = 2;
  controls.maxDistance    = 14;
  controls.autoRotate     = true;
  controls.autoRotateSpeed = 0.5;

  setProgress(50, 'Gerando geometrias…');

  // Build all works
  WORKS.forEach((w, i) => {
    w.build(scene);
    setProgress(50 + Math.round((i + 1) / WORKS.length * 35), `Obra ${i + 1} de ${WORKS.length}…`);
  });

  setProgress(90, 'Construindo UI…');
  buildUI();

  setProgress(100, 'Pronto!');

  // Show work 0 after short delay
  setTimeout(() => {
    document.getElementById('loading-screen').classList.add('fade-out');
    setTimeout(() => {
      document.getElementById('loading-screen').style.display = 'none';
      showWork(0);
    }, 650);
  }, 300);

  // Resize
  window.addEventListener('resize', onResize);

  // Keyboard
  window.addEventListener('keydown', onKeyDown);

  // Buttons
  document.getElementById('btn-tour').addEventListener('click',   toggleTour);
  document.getElementById('btn-postfx').addEventListener('click', toggleFX);
  document.getElementById('btn-grid').addEventListener('click',   toggleGrid);
  document.getElementById('grid-close').addEventListener('click', toggleGrid);
  document.getElementById('info-close').addEventListener('click', closePanel);

  // Start loop
  rafId = requestAnimationFrame(loop);
}

/* ── Build UI ────────────────────────────────────────────────── */
function buildUI() {
  // HUD pills
  const nav = document.getElementById('hud-works');
  WORKS.forEach((w, i) => {
    const btn = document.createElement('button');
    btn.className      = 'work-pill';
    btn.textContent    = `${w.meta.num} ${w.meta.title}`;
    btn.dataset.index  = i;
    btn.addEventListener('click', () => showWork(i));
    nav.appendChild(btn);
  });

  // Grid overlay
  const grid = document.getElementById('grid-items');
  WORKS.forEach((w, i) => {
    const card = document.createElement('div');
    card.className  = 'grid-card';
    card.innerHTML  = `
      <div class="grid-card-dot" style="background:${w.meta.color};opacity:0.85"></div>
      <div class="grid-card-num">${w.meta.num}</div>
      <div class="grid-card-title">${w.meta.title}</div>
      <div class="grid-card-tech">${w.meta.tech}</div>
    `;
    card.addEventListener('click', () => { showWork(i); toggleGrid(); });
    grid.appendChild(card);
  });
}

/* ── Show work ──────────────────────────────────────────────── */
function showWork(index) {
  if (index < 0 || index >= WORKS.length) return;

  // Hide all groups
  WORKS.forEach(w => { if (w._group) w._group.visible = false; });

  currentWork = index;
  const w = WORKS[index];
  w._group.visible = true;

  // Reset camera target
  controls.target.set(0, 0, 0);

  // Info panel
  document.getElementById('info-num').textContent   = w.meta.num;
  document.getElementById('info-title').textContent = w.meta.title;
  document.getElementById('info-tech').textContent  = w.meta.tech;
  document.getElementById('info-desc').textContent  = w.meta.desc;

  // Dynamic sliders
  const cont = document.getElementById('info-sliders');
  cont.innerHTML = '';
  if (w._controls) {
    const label = document.createElement('p');
    label.className   = 'ctrl-label';
    label.textContent = 'Parâmetros';
    cont.appendChild(label);

    w._controls.forEach(ctrl => {
      const wrap = document.createElement('div');
      wrap.className = 'slider-group';
      const id = 'sl-' + ctrl.key;
      wrap.innerHTML = `
        <label for="${id}">${ctrl.label}</label>
        <input type="range" id="${id}" min="${ctrl.min}" max="${ctrl.max}" step="${ctrl.step}" value="${w._uniforms[ctrl.key].value}" />
      `;
      wrap.querySelector('input').addEventListener('input', (e) => {
        w._uniforms[ctrl.key].value = parseFloat(e.target.value);
      });
      cont.appendChild(wrap);
    });
  }

  // Open panel
  document.getElementById('info-panel').classList.add('open');

  // Update pills
  document.querySelectorAll('.work-pill').forEach((btn, i) => {
    btn.classList.toggle('active', i === index);
  });

  // Hide hint
  const hint = document.getElementById('hint');
  hint.classList.add('hidden');
  setTimeout(() => {
    hint.textContent = `${w.meta.num} — ${w.meta.title}`;
    hint.classList.remove('hidden');
    setTimeout(() => hint.classList.add('hidden'), 3000);
  }, 200);
}

function closePanel() {
  document.getElementById('info-panel').classList.remove('open');
}

/* ── Tour ────────────────────────────────────────────────────── */
function toggleTour() {
  tourActive = !tourActive;
  tourTimer  = 0;
  const btn  = document.getElementById('btn-tour');
  btn.classList.toggle('active', tourActive);
  btn.textContent = tourActive ? '■ Tour' : 'Tour';
  controls.autoRotate = tourActive;
}

/* ── Post-FX (simple bloom via renderer tone mapping) ───────── */
let fxEnabled = false;
function toggleFX() {
  fxEnabled = !fxEnabled;
  renderer.toneMapping         = fxEnabled ? THREE.ReinhardToneMapping : THREE.NoToneMapping;
  renderer.toneMappingExposure = fxEnabled ? 1.4 : 1.0;
  document.getElementById('btn-postfx').classList.toggle('active', fxEnabled);

  // Adjust fog for atmosphere
  if (scene.fog) scene.fog.density = fxEnabled ? 0.02 : 0.04;
}

/* ── Grid overlay ────────────────────────────────────────────── */
let gridOpen = false;
function toggleGrid() {
  gridOpen = !gridOpen;
  const overlay = document.getElementById('grid-overlay');
  overlay.style.display = gridOpen ? 'block' : 'none';
  document.getElementById('btn-grid').classList.toggle('active', gridOpen);
}

/* ── Keyboard ────────────────────────────────────────────────── */
function onKeyDown(e) {
  if (e.target.tagName === 'INPUT') return;
  const k = e.key;
  if (k >= '1' && k <= '5') { showWork(parseInt(k) - 1); return; }
  switch (k.toLowerCase()) {
    case 't': toggleTour();  break;
    case 'p': toggleFX();    break;
    case 'g': toggleGrid();  break;
    case 'escape': closePanel(); if (gridOpen) toggleGrid(); break;
  }
}

/* ── Resize ──────────────────────────────────────────────────── */
function onResize() {
  const W = window.innerWidth, H = window.innerHeight;
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  renderer.setSize(W, H);
}

/* ── Render loop ─────────────────────────────────────────────── */
function loop(ts) {
  rafId = requestAnimationFrame(loop);

  const dt = Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;

  // Update active work
  if (currentWork >= 0) {
    WORKS[currentWork].update(dt);
  }

  // Tour logic
  if (tourActive) {
    tourTimer += dt;
    if (tourTimer >= TOUR_INTERVAL) {
      tourTimer = 0;
      showWork((currentWork + 1) % WORKS.length);
    }
  }

  controls.update();
  renderer.render(scene, camera);
}

/* ── Kick off ────────────────────────────────────────────────── */
window.addEventListener('DOMContentLoaded', init);
