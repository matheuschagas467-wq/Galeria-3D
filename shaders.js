/**
 * shaders.js — GLSL shader strings for each procedural artwork
 * Cosine palette by Inigo Quilez: cos(2π(t·c + d)) · b + a
 */
'use strict';

window.SHADERS = {};

/* ── Shared GLSL utilities ─────────────────────────────────── */
const GLSL_UTILS = /* glsl */`
  // Cosine colour palette (Inigo Quilez)
  vec3 palette(float t, vec3 a, vec3 b, vec3 c, vec3 d) {
    return a + b * cos(6.28318 * (c * t + d));
  }

  // 3D value noise
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 p) {
    vec3 i = floor(p); vec3 f = fract(p);
    f = f*f*(3.0-2.0*f);
    return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x),
                   mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x),
                   mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) {
    float v=0.0, a=0.5;
    for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.0; a*=0.5; }
    return v;
  }
`;

/* ── 1. Noise Sphere (displacement) ───────────────────────── */
SHADERS.noiseSphere = {
  vertex: /* glsl */`
    uniform float uTime;
    uniform float uDisplace;
    varying vec3  vNormal;
    varying vec3  vPos;
    varying float vNoise;

    ${GLSL_UTILS}

    void main() {
      vPos    = position;
      vNormal = normal;
      float n = fbm(position * 1.8 + uTime * 0.18);
      vNoise  = n;
      vec3 displaced = position + normal * n * uDisplace;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
    }
  `,
  fragment: /* glsl */`
    uniform float uTime;
    uniform float uPalette;
    varying vec3  vNormal;
    varying vec3  vPos;
    varying float vNoise;

    ${GLSL_UTILS}

    void main() {
      vec3 col = palette(vNoise + uPalette,
        vec3(0.5,0.5,0.5), vec3(0.5,0.5,0.5),
        vec3(1.0,1.0,0.5), vec3(0.8,0.90,0.30));
      float rim = pow(1.0 - abs(dot(normalize(vNormal), vec3(0,0,1))), 2.0);
      col += rim * vec3(0.4, 0.2, 0.8) * 0.6;
      gl_FragColor = vec4(col, 1.0);
    }
  `
};

/* ── 2. Torus Knot (colour by curvature) ──────────────────── */
SHADERS.torusKnot = {
  vertex: /* glsl */`
    uniform float uTime;
    varying vec3  vNormal;
    varying vec2  vUv;
    varying float vEdge;

    void main() {
      vNormal = normalMatrix * normal;
      vUv     = uv;
      vEdge   = 1.0 - abs(dot(normalize(normalMatrix * normal), vec3(0,0,1)));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragment: /* glsl */`
    uniform float uTime;
    uniform float uPalette;
    varying vec3  vNormal;
    varying vec2  vUv;
    varying float vEdge;

    ${GLSL_UTILS}

    void main() {
      float t   = vUv.x + uTime * 0.08 + uPalette;
      vec3  col = palette(t,
        vec3(0.5,0.5,0.5), vec3(0.5,0.5,0.5),
        vec3(2.0,1.0,0.0), vec3(0.5,0.2,0.25));
      col  = mix(col, vec3(1.0), vEdge * 0.35);
      col += vec3(0.1, 0.05, 0.2) * (1.0 - vEdge);
      gl_FragColor = vec4(col, 1.0);
    }
  `
};

/* ── 3. Lorenz Attractor (points) ─────────────────────────── */
SHADERS.lorenz = {
  vertex: /* glsl */`
    uniform float uTime;
    attribute float aIndex;
    varying float  vIndex;
    varying float  vAlpha;

    void main() {
      vIndex = aIndex;
      vAlpha = 0.3 + 0.7 * sin(aIndex * 3.14159 + uTime * 0.5);
      vec4 mvPos   = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = max(1.5, 3.0 / -mvPos.z);
      gl_Position  = projectionMatrix * mvPos;
    }
  `,
  fragment: /* glsl */`
    uniform float uPalette;
    varying float vIndex;
    varying float vAlpha;

    ${GLSL_UTILS}

    void main() {
      vec2  uv  = gl_PointCoord - 0.5;
      float d   = length(uv);
      if (d > 0.5) discard;
      float soft = 1.0 - smoothstep(0.2, 0.5, d);
      vec3  col  = palette(vIndex + uPalette,
        vec3(0.5,0.5,0.5), vec3(0.5,0.5,0.5),
        vec3(1.0,1.0,1.0), vec3(0.0,0.33,0.67));
      gl_FragColor = vec4(col, soft * vAlpha);
    }
  `
};

/* ── 4. Wave Plane ────────────────────────────────────────── */
SHADERS.wavePlane = {
  vertex: /* glsl */`
    uniform float uTime;
    uniform float uAmplitude;
    varying vec2  vUv;
    varying float vHeight;
    varying vec3  vNormal;

    void main() {
      vUv = uv;
      float x = position.x, z = position.z;
      float h = sin(x * 1.5 + uTime)       * 0.4
              + sin(z * 2.0 + uTime * 0.7) * 0.3
              + sin((x+z) * 1.0 + uTime * 1.3) * 0.2;
      h *= uAmplitude;
      vHeight = h;
      vec3 pos = vec3(x, h, z);
      // Approximate normal
      float eps = 0.05;
      float hx = sin((x+eps)*1.5+uTime)*0.4 + sin(z*2.0+uTime*0.7)*0.3 + sin((x+eps+z)*1.0+uTime*1.3)*0.2;
      float hz = sin(x*1.5+uTime)*0.4 + sin((z+eps)*2.0+uTime*0.7)*0.3 + sin((x+z+eps)*1.0+uTime*1.3)*0.2;
      hx *= uAmplitude; hz *= uAmplitude;
      vec3 tangX = normalize(vec3(eps, hx - h, 0.0));
      vec3 tangZ = normalize(vec3(0.0, hz - h, eps));
      vNormal = normalize(cross(tangZ, tangX));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `,
  fragment: /* glsl */`
    uniform float uTime;
    uniform float uPalette;
    varying vec2  vUv;
    varying float vHeight;
    varying vec3  vNormal;

    ${GLSL_UTILS}

    void main() {
      float t   = vHeight * 0.8 + uPalette + uTime * 0.04;
      vec3  col = palette(t,
        vec3(0.3,0.5,0.6), vec3(0.4,0.3,0.2),
        vec3(2.0,2.0,2.0), vec3(0.0,0.25,0.5));
      // Simple diffuse
      float diff = dot(normalize(vNormal), normalize(vec3(1,1,1))) * 0.5 + 0.5;
      col  *= 0.5 + 0.5 * diff;
      // Grid lines
      vec2 grid = abs(fract(vUv * 20.0) - 0.5);
      float line = smoothstep(0.48, 0.45, max(grid.x, grid.y));
      col  = mix(col, vec3(0.0), line * 0.35);
      gl_FragColor = vec4(col, 1.0);
    }
  `
};

/* ── 5. Crystal Cube (subdivision + refraction-like) ──────── */
SHADERS.crystalCube = {
  vertex: /* glsl */`
    uniform float uTime;
    varying vec3  vNormal;
    varying vec3  vPos;
    varying vec3  vWorldPos;

    void main() {
      vNormal   = normalMatrix * normal;
      vPos      = position;
      vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragment: /* glsl */`
    uniform float uTime;
    uniform float uPalette;
    varying vec3  vNormal;
    varying vec3  vPos;
    varying vec3  vWorldPos;

    ${GLSL_UTILS}

    void main() {
      vec3 n = normalize(vNormal);
      vec3 viewDir = normalize(cameraPosition - vWorldPos);

      // Fresnel
      float fresnel = pow(1.0 - max(dot(n, viewDir), 0.0), 3.0);

      // Interior noise
      float interior = fbm(vPos * 3.0 + uTime * 0.12);

      float t   = interior * 0.6 + fresnel * 0.4 + uPalette;
      vec3  col = palette(t,
        vec3(0.6,0.5,0.8), vec3(0.4,0.3,0.5),
        vec3(1.0,2.0,1.0), vec3(0.0,0.5,1.0));

      // Edge glow
      col += fresnel * vec3(0.6, 0.8, 1.0) * 1.2;
      // Face highlight
      float highlight = pow(max(dot(n, normalize(vec3(1,1,0.5))), 0.0), 12.0);
      col += highlight * 0.5;

      gl_FragColor = vec4(col, 0.88);
    }
  `
};
