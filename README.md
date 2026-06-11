# ◈ Galeria 3D — Arte Procedural

> 5 obras de arte procedural interativas em WebGL, construídas com Three.js r128 e shaders GLSL customizados — sem frameworks, sem bundler.

## 🎨 As obras

| # | Obra | Técnica principal |
|---|---|---|
| 01 | **Esfera de Ruído** | Vertex displacement · fBm · Cosine palette |
| 02 | **Nó Toroidal** | TorusKnotGeometry · UV colour · Edge glow |
| 03 | **Atrator de Lorenz** | Points · RK4 integration · Additive blending |
| 04 | **Plano de Ondas** | Wave vertex shader · Grid SDF · Sine superposition |
| 05 | **Cubo de Cristal** | Fresnel · fBm interior · Multi-layer transparency |

## ✨ Funcionalidades

- **Navegação orbital** — arrastar, scroll e touch
- **Tour automático** — cicla entre obras a cada 8 segundos (`T`)
- **Pós-processamento** — Reinhard tone mapping + fog atmosférico (`P`)
- **Grade de obras** — visão geral clicável (`G`)
- **Painel de informações** — descrição técnica de cada obra
- **Parâmetros ao vivo** — sliders por obra (deslocamento, amplitude, paleta)
- **Atalhos de teclado** — `1–5`, `T`, `P`, `G`, `Esc`

## 🚀 Como rodar

### Direto no browser (recomendado para dev)

```bash
git clone https://github.com/seu-usuario/galeria-3d.git
cd galeria-3d

# Servidor local necessário por causa do CORS com módulos JS
python3 -m http.server 3000
# ou: npx serve .
```

Acesse `http://localhost:3000`

> ⚠️ **Não** abra o `index.html` diretamente no browser — alguns recursos exigem um servidor HTTP.

### Deploy no GitHub Pages

```bash
git init
git add .
git commit -m "feat: galeria 3d arte procedural"
git remote add origin https://github.com/seu-usuario/galeria-3d.git
git push -u origin main

# GitHub → Settings → Pages → Source: main / root
```

URL: `https://seu-usuario.github.io/galeria-3d`

## 🗂️ Estrutura

```
galeria-3d/
├── index.html    # Estrutura HTML + carregamento de scripts
├── style.css     # Tema escuro, HUD, painel, grid
├── orbit.js      # OrbitControls (r128 compatível, sem import)
├── shaders.js    # Todos os vertex/fragment shaders GLSL
├── works.js      # Definição e construção das 5 obras
├── app.js        # Cena Three.js, loop, UI, navegação
└── README.md
```

## 🔬 Arquitetura

```
index.html
   ├── Three.js r128 (CDN)
   ├── orbit.js    ← OrbitControls inline (sem módulos ES)
   ├── shaders.js  ← window.SHADERS = { noiseSphere, torusKnot, ... }
   ├── works.js    ← window.WORKS   = [ { meta, build(), update() }, ... ]
   └── app.js      ← init(), loop(), showWork(), UI events
```

Cada obra em `WORKS` segue a interface:
```javascript
{
  meta:    { num, title, tech, desc, color },
  build(scene) → THREE.Group,   // chamado uma vez no init
  update(dt)   → void,          // chamado a cada frame
  _uniforms,                     // passados para os shaders
  _controls,                     // gera sliders no painel
}
```

## 🛠️ Técnicas GLSL utilizadas

### fBm (Fractional Brownian Motion)
```glsl
float fbm(vec3 p) {
  float v=0.0, a=0.5;
  for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.0; a*=0.5; }
  return v;
}
```
5 oitavas de value noise 3D. Usado na esfera e no cristal.

### Cosine Palette (Inigo Quilez)
```glsl
vec3 palette(float t, vec3 a, vec3 b, vec3 c, vec3 d) {
  return a + b * cos(6.28318 * (c * t + d));
}
```
Gera gradientes suaves e periódicos. Todas as obras usam variantes diferentes.

### Atrator de Lorenz (Runge-Kutta 4)
```
σ=10, ρ=28, β=8/3
dx/dt = σ(y−x)
dy/dt = x(ρ−z)−y
dz/dt = xy−βz
```
12 trajectórias com 1.000 pontos cada, integradas com dt=0.008.

### Fresnel
```glsl
float fresnel = pow(1.0 - max(dot(n, viewDir), 0.0), 3.0);
```
Simula reflexão dependente do ângulo de visão (bordas brilham mais).

## 📦 Dependências

Apenas **Three.js r128** via CDN:
```html
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
```
Nenhum bundler, nenhum npm, nenhum framework.

## 🌍 Compatibilidade

| Browser | Suporte |
|---|---|
| Chrome 80+ | ✅ WebGL 2.0 |
| Firefox 75+ | ✅ |
| Edge 80+ | ✅ |
| Safari 15+ | ✅ |

## 📄 Licença

MIT
