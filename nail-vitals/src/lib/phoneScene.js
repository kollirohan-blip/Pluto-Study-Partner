import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { glDpr } from './useNearViewport.js';

function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function planarUV(geo, w, h) {
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) / w + 0.5;
    uv[i * 2 + 1] = pos.getY(i) / h + 0.5;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/**
 * Generic phone mockup. rotation.y follows a scroll target through a damped
 * spring (slight overshoot). The screen texture swaps when the device faces away.
 */
export class PhoneScene {
  constructor({ container, screens, onState }) {
    this.container = container;
    this.onState = onState;
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const el = this.renderer.domElement;
    el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
    el.setAttribute('aria-hidden', 'true');
    container.appendChild(el);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTex;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
    this.camera.position.set(0, 0, 17);

    const W = 3, H = 6.2, R = 0.5, D = 0.24;
    this.textures = screens.map((c) => {
      // canvases or loaded <img> screenshots
      const t = c instanceof HTMLCanvasElement ? new THREE.CanvasTexture(c) : new THREE.Texture(c);
      t.needsUpdate = true;
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    });

    const group = new THREE.Group();
    // body
    const bodyGeo = new THREE.ExtrudeGeometry(roundedRect(W, H, R), {
      depth: D, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 5, curveSegments: 24,
    });
    bodyGeo.translate(0, 0, -D / 2);
    this.bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0x22272b, metalness: 0.75, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.15,
    });
    group.add(new THREE.Mesh(bodyGeo, this.bodyMat));
    // screen
    const sw = W - 0.16, sh = H - 0.16;
    const screenGeo = new THREE.ShapeGeometry(roundedRect(sw, sh, R - 0.07), 24);
    planarUV(screenGeo, sw, sh);
    this.screenMat = new THREE.MeshBasicMaterial({ map: this.textures[0], toneMapped: false });
    const screen = new THREE.Mesh(screenGeo, this.screenMat);
    screen.position.z = D / 2 + 0.061;
    group.add(screen);
    // back glass + camera plateau
    const backGeo = new THREE.ShapeGeometry(roundedRect(W - 0.1, H - 0.1, R - 0.05), 24);
    this.backMat = new THREE.MeshPhysicalMaterial({ color: 0x2c3237, roughness: 0.55, metalness: 0.2, clearcoat: 0.6 });
    const back = new THREE.Mesh(backGeo, this.backMat);
    back.rotation.y = Math.PI;
    back.position.z = -D / 2 - 0.061;
    group.add(back);
    const plateauGeo = new THREE.ExtrudeGeometry(roundedRect(1.25, 1.25, 0.3), { depth: 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 });
    const plateau = new THREE.Mesh(plateauGeo, this.bodyMat);
    plateau.position.set(0.72, 2.25, -D / 2 - 0.12);
    plateau.rotation.y = Math.PI;
    group.add(plateau);
    const lensGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.1, 32);
    lensGeo.rotateX(Math.PI / 2);
    this.lensMat = new THREE.MeshPhysicalMaterial({ color: 0x050607, metalness: 0.2, roughness: 0.05, clearcoat: 1 });
    for (const [x, y] of [[0.46, 2.5], [0.46, 2.0], [0.98, 2.25]]) {
      const l = new THREE.Mesh(lensGeo, this.lensMat);
      l.position.set(x, y, -D / 2 - 0.2);
      group.add(l);
    }
    this.geos = [bodyGeo, screenGeo, backGeo, plateauGeo, lensGeo];
    this.group = group;
    this.scene.add(group);

    // shadow disc
    const shGeo = new THREE.CircleGeometry(2.2, 48);
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    rg.addColorStop(0, 'rgba(0,0,0,0.35)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 128, 128);
    this.shTex = new THREE.CanvasTexture(c);
    this.shMat = new THREE.MeshBasicMaterial({ map: this.shTex, transparent: true, depthWrite: false });
    const shadow = new THREE.Mesh(shGeo, this.shMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -4.1;
    shadow.scale.set(1, 0.35, 1);
    this.scene.add(shadow);
    this.geos.push(shGeo);

    this.rot = 0;
    this.vel = 0;
    this.target = 0;
    this.state = 0;
    this.t = 0;
    this.resize();
  }

  resize() {
    const r = this.container.getBoundingClientRect();
    this.renderer.setPixelRatio(glDpr());
    this.renderer.setSize(r.width, r.height, false);
    this.camera.aspect = r.width / Math.max(1, r.height);
    // keep the phone a consistent fraction of the viewport height
    this.camera.position.z = r.width < 768 ? 25 : 17;
    this.baseY = r.width < 768 ? -2.7 : 0; // clear the headline and its text on phones
    this.camera.updateProjectionMatrix();
  }

  setTarget(rad) {
    this.target = rad;
  }

  tick(dt) {
    dt = Math.min(dt, 1 / 30);
    this.t += dt;
    // damped spring -> overshoot then settle
    const k = 70, c = 11;
    this.vel += ((this.target - this.rot) * k - this.vel * c) * dt;
    this.rot += this.vel * dt;
    const g = this.group;
    g.rotation.y = this.rot;
    g.rotation.x = -0.1 + Math.sin(this.rot) * 0.08;
    g.rotation.z = Math.sin(this.rot * 0.5) * 0.04;
    g.position.y = (this.baseY || 0) + Math.sin(this.t * 1.1) * 0.08;

    const s = Math.max(0, Math.min(2, Math.floor((this.rot + Math.PI) / (Math.PI * 2))));
    if (s !== this.state) {
      this.state = s;
      this.screenMat.map = this.textures[s];
      this.screenMat.needsUpdate = true;
      this.onState?.(s);
    }
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.geos.forEach((g) => g.dispose());
    this.textures.forEach((t) => t.dispose());
    [this.bodyMat, this.screenMat, this.backMat, this.lensMat, this.shMat].forEach((m) => m.dispose());
    this.shTex.dispose();
    this.envTex.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.renderer.domElement.remove();
  }
}
