/**
 * OrbitControls — Three.js r128 compatible
 * Simplified implementation (mouse + touch + wheel)
 */
(function () {
  'use strict';

  THREE.OrbitControls = function (camera, domElement) {
    this.camera     = camera;
    this.domElement = domElement;
    this.enabled    = true;

    this.target     = new THREE.Vector3();
    this.minDistance = 1;
    this.maxDistance = 60;
    this.minPolarAngle = 0.1;
    this.maxPolarAngle = Math.PI - 0.1;
    this.enableDamping = true;
    this.dampingFactor = 0.07;
    this.autoRotate    = false;
    this.autoRotateSpeed = 0.4;
    this.enableZoom    = true;
    this.zoomSpeed     = 1.0;

    const scope = this;
    const EPS   = 1e-6;

    let spherical    = new THREE.Spherical();
    let sphericalDelta = new THREE.Spherical();
    let scale        = 1;
    let isDragging   = false;
    let lastMouse    = new THREE.Vector2();

    // Init spherical from camera position
    function init() {
      const offset = new THREE.Vector3().copy(camera.position).sub(scope.target);
      spherical.setFromVector3(offset);
    }
    init();

    // ── Event handlers ──────────────────────────────────────
    function onMouseDown(e) {
      if (!scope.enabled) return;
      isDragging = true;
      lastMouse.set(e.clientX, e.clientY);
    }

    function onMouseMove(e) {
      if (!scope.enabled || !isDragging) return;
      const dx = e.clientX - lastMouse.x;
      const dy = e.clientY - lastMouse.y;
      lastMouse.set(e.clientX, e.clientY);

      const el = scope.domElement;
      sphericalDelta.theta -= 2 * Math.PI * dx / el.clientWidth;
      sphericalDelta.phi   -= 2 * Math.PI * dy / el.clientHeight;
    }

    function onMouseUp() { isDragging = false; }

    function onWheel(e) {
      if (!scope.enabled || !scope.enableZoom) return;
      e.preventDefault();
      if (e.deltaY > 0) scale *= 1 + 0.1 * scope.zoomSpeed;
      else              scale /= 1 + 0.1 * scope.zoomSpeed;
    }

    // Touch
    let lastTouch = null;
    let lastTouchDist = null;

    function onTouchStart(e) {
      if (e.touches.length === 1) {
        lastTouch = new THREE.Vector2(e.touches[0].clientX, e.touches[0].clientY);
      } else if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        lastTouchDist = Math.sqrt(dx*dx + dy*dy);
      }
    }

    function onTouchMove(e) {
      e.preventDefault();
      if (e.touches.length === 1 && lastTouch) {
        const dx = e.touches[0].clientX - lastTouch.x;
        const dy = e.touches[0].clientY - lastTouch.y;
        lastTouch.set(e.touches[0].clientX, e.touches[0].clientY);
        const el = scope.domElement;
        sphericalDelta.theta -= 2 * Math.PI * dx / el.clientWidth;
        sphericalDelta.phi   -= 2 * Math.PI * dy / el.clientHeight;
      } else if (e.touches.length === 2 && lastTouchDist !== null) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.sqrt(dx*dx + dy*dy);
        scale *= lastTouchDist / dist;
        lastTouchDist = dist;
      }
    }

    function onTouchEnd() { lastTouch = null; lastTouchDist = null; }

    domElement.addEventListener('mousedown',   onMouseDown);
    domElement.addEventListener('mousemove',   onMouseMove);
    domElement.addEventListener('mouseup',     onMouseUp);
    domElement.addEventListener('mouseleave',  onMouseUp);
    domElement.addEventListener('wheel',       onWheel, { passive: false });
    domElement.addEventListener('touchstart',  onTouchStart, { passive: false });
    domElement.addEventListener('touchmove',   onTouchMove,  { passive: false });
    domElement.addEventListener('touchend',    onTouchEnd);

    // ── Update ───────────────────────────────────────────────
    this.update = function () {
      const offset = new THREE.Vector3().copy(camera.position).sub(scope.target);
      spherical.setFromVector3(offset);

      if (scope.autoRotate) {
        sphericalDelta.theta -= (2 * Math.PI / 60) * scope.autoRotateSpeed / 60;
      }

      if (scope.enableDamping) {
        spherical.theta += sphericalDelta.theta * scope.dampingFactor;
        spherical.phi   += sphericalDelta.phi   * scope.dampingFactor;
        sphericalDelta.theta *= (1 - scope.dampingFactor);
        sphericalDelta.phi   *= (1 - scope.dampingFactor);
      } else {
        spherical.theta += sphericalDelta.theta;
        spherical.phi   += sphericalDelta.phi;
        sphericalDelta.set(0, 0, 0);
      }

      spherical.phi = Math.max(scope.minPolarAngle, Math.min(scope.maxPolarAngle, spherical.phi));
      spherical.radius *= scale;
      spherical.radius  = Math.max(scope.minDistance, Math.min(scope.maxDistance, spherical.radius));
      scale = 1;
      spherical.makeSafe();

      offset.setFromSpherical(spherical);
      camera.position.copy(scope.target).add(offset);
      camera.lookAt(scope.target);
    };

    this.dispose = function () {
      domElement.removeEventListener('mousedown',  onMouseDown);
      domElement.removeEventListener('mousemove',  onMouseMove);
      domElement.removeEventListener('mouseup',    onMouseUp);
      domElement.removeEventListener('mouseleave', onMouseUp);
      domElement.removeEventListener('wheel',      onWheel);
      domElement.removeEventListener('touchstart', onTouchStart);
      domElement.removeEventListener('touchmove',  onTouchMove);
      domElement.removeEventListener('touchend',   onTouchEnd);
    };
  };
})();
