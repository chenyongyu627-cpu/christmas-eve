import * as THREE from 'three';

export class ChristmasScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x071016, 0.035);
    this.camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 100);
    this.camera.position.set(0, 2.2, 12.8);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.setClearColor(0x071016, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.clock = new THREE.Clock();

    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.treeGroup = new THREE.Group();
    this.group.add(this.treeGroup);
    this.fireworkGroup = new THREE.Group();
    this.scene.add(this.fireworkGroup);

    this.makeLights();
    this.makeTree();
    this.treeGroup.visible = false;
    this.makeSnow();
    this.makeApple();
    this.makeGroundGlow();

    this.mode = 'intro';
    this.fireworks = false;
    this.fireworkTimer = 0;
    this.lastBurst = 0;
    this.onIntroFinished = null;
    this.resize = () => this.onResize();
    window.addEventListener('resize', this.resize);
    this.animate();
  }

  makeLights() {
    this.scene.add(new THREE.AmbientLight(0x9db9a7, 1.2));
    const key = new THREE.PointLight(0xffd28a, 85, 24);
    key.position.set(3, 5, 5);
    this.scene.add(key);
    const green = new THREE.PointLight(0x2a9b70, 42, 18);
    green.position.set(-4, 1, -2);
    this.scene.add(green);
  }

  makeTree() {
    const count = 2600;
    this.treePositions = new Float32Array(count * 3);
    this.scatterPositions = new Float32Array(count * 3);
    this.colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#e9c779'),
      new THREE.Color('#fff0c2'),
      new THREE.Color('#b58a42'),
      new THREE.Color('#3d9a70'),
      new THREE.Color('#d9a94f')
    ];

    for (let i = 0; i < count; i++) {
      const y = Math.random() * 5.5;
      const radius = 2.0 * (1 - y / 5.5);
      const angle = Math.random() * Math.PI * 2;
      const r = radius * (0.35 + Math.random() * 0.65);
      const idx = i * 3;
      this.treePositions[idx] = Math.cos(angle) * r;
      this.treePositions[idx + 1] = y - 2.55;
      this.treePositions[idx + 2] = Math.sin(angle) * r;

      const v = new THREE.Vector3(
        (Math.random() - .5) * 9,
        (Math.random() - .5) * 8,
        (Math.random() - .5) * 5
      );
      this.scatterPositions[idx] = v.x;
      this.scatterPositions[idx + 1] = v.y;
      this.scatterPositions[idx + 2] = v.z;

      const c = palette[Math.floor(Math.random() * palette.length)];
      this.colors[idx] = c.r;
      this.colors[idx + 1] = c.g;
      this.colors[idx + 2] = c.b;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.scatterPositions.slice(), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    this.treeGeometry = geometry;
    const material = new THREE.PointsMaterial({
      size: 0.055, vertexColors: true, transparent: true,
      opacity: 0.95, blending: THREE.AdditiveBlending,
      depthWrite: false, sizeAttenuation: true
    });
    this.treePoints = new THREE.Points(geometry, material);
    this.treeGroup.add(this.treePoints);

    // A spiral garland of warm bulbs around the cone.
    const bulbPositions = [];
    const bulbColors = [];
    for (let i = 0; i < 190; i++) {
      const t = i / 189;
      const y = t * 5.25 - 2.5;
      const radius = 2.04 * (1 - t) + 0.04;
      const a = t * Math.PI * 2 * 7;
      bulbPositions.push(Math.cos(a) * radius, y, Math.sin(a) * radius);
      const c = new THREE.Color(i % 3 === 0 ? '#fff0b5' : i % 3 === 1 ? '#e9b95c' : '#b6e2bd');
      bulbColors.push(c.r, c.g, c.b);
    }
    const bulbGeo = new THREE.BufferGeometry();
    bulbGeo.setAttribute('position', new THREE.Float32BufferAttribute(bulbPositions, 3));
    bulbGeo.setAttribute('color', new THREE.Float32BufferAttribute(bulbColors, 3));
    this.bulbs = new THREE.Points(bulbGeo, new THREE.PointsMaterial({
      size: 0.09, vertexColors: true, blending: THREE.AdditiveBlending,
      transparent: true, depthWrite: false
    }));
    this.treeGroup.add(this.bulbs);

    // Tree topper: glowing star.
    this.star = new THREE.Group();
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 === 0 ? 0.36 : 0.16;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) starShape.moveTo(x, y); else starShape.lineTo(x, y);
    }
    starShape.closePath();
    const starGeo = new THREE.ShapeGeometry(starShape);
    const starMesh = new THREE.Mesh(starGeo, new THREE.MeshBasicMaterial({ color: 0xffe4a0, side: THREE.DoubleSide }));
    this.star.add(starMesh);
    const halo = new THREE.Mesh(new THREE.CircleGeometry(.52, 32), new THREE.MeshBasicMaterial({ color: 0xe6b75d, transparent: true, opacity: .13 }));
    halo.position.z = -.04;
    this.star.add(halo);
    this.star.position.set(0, 3.25, 0);
    this.treeGroup.add(this.star);

    // A few glossy ornaments.
    this.ornaments = [];
    const ornamentColors = [0xb33d35, 0xd7b15d, 0x8e2331, 0xe8d8a4];
    for (let i = 0; i < 24; i++) {
      const t = .12 + Math.random() * .78;
      const y = t * 5.0 - 2.5;
      const radius = 2.0 * (1 - t) * .94;
      const a = Math.random() * Math.PI * 2;
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(.075 + Math.random() * .035, 10, 8),
        new THREE.MeshStandardMaterial({ color: ornamentColors[i % ornamentColors.length], metalness: .55, roughness: .22, emissive: ornamentColors[i % ornamentColors.length], emissiveIntensity: .18 })
      );
      mesh.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius);
      this.treeGroup.add(mesh);
      this.ornaments.push(mesh);
    }
  }

  makeSnow() {
    const count = 420;
    const positions = new Float32Array(count * 3);
    this.snowData = [];
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - .5) * 13;
      const y = Math.random() * 10 - 4;
      const z = (Math.random() - .5) * 7;
      positions.set([x, y, z], i * 3);
      this.snowData.push({ speed: .35 + Math.random() * .8, drift: Math.random() * 1.5 });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.snow = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0xf4e9d2, size: .035, transparent: true, opacity: .62,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    this.scene.add(this.snow);
  }

  makeApple() {
    this.apple = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(.42, 24, 18),
      new THREE.MeshStandardMaterial({ color: 0xd52e32, roughness: .3, metalness: .05, emissive: 0x3a0306, emissiveIntensity: .3 })
    );
    body.scale.set(1, .88, .82);
    this.apple.add(body);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(.025, .035, .2, 7), new THREE.MeshStandardMaterial({ color: 0x5b3820 }));
    stem.position.y = .42;
    this.apple.add(stem);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), new THREE.MeshStandardMaterial({ color: 0x5f9b52, roughness: .5 }));
    leaf.scale.set(1.5, .35, .55);
    leaf.position.set(.12, .48, 0);
    leaf.rotation.z = .35;
    this.apple.add(leaf);
    this.scene.add(this.apple);
    this.apple.position.set(0, 5.7, 1.2);
  }

  makeGroundGlow() {
    const glow = new THREE.Mesh(
      new THREE.CircleGeometry(2.2, 48),
      new THREE.MeshBasicMaterial({ color: 0xb58a42, transparent: true, opacity: .09, side: THREE.DoubleSide })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = -2.65;
    this.scene.add(glow);
    this.groundGlow = glow;
  }

  setTreeVisible(value) {
    this.fireworks = false;
    this.mode = value ? 'tree' : 'idle';
  }

  setFireworks(value) {
    if (value && !this.fireworks) {
      this.fireworks = true;
      this.mode = 'fireworks';
      this.burst();
    } else if (!value && this.fireworks) {
      this.fireworks = false;
      this.mode = 'tree';
    }
  }

  burst() {
    const count = 240;
    const positions = new Float32Array(count * 3);
    const velocities = [];
    const colors = new Float32Array(count * 3);
    const palette = [new THREE.Color('#ffe5a0'), new THREE.Color('#e9b85c'), new THREE.Color('#e9f2d5'), new THREE.Color('#c65c4c')];
    for (let i = 0; i < count; i++) {
      positions.set([0, 0, 0], i * 3);
      const dir = new THREE.Vector3(Math.random() - .5, Math.random() - .25, Math.random() - .5).normalize();
      velocities.push(dir.multiplyScalar(1.3 + Math.random() * 3.0));
      const c = palette[Math.floor(Math.random() * palette.length)];
      colors.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const points = new THREE.Points(geo, new THREE.PointsMaterial({
      size: .09, vertexColors: true, transparent: true, opacity: 1,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    points.userData = { velocities, age: 0, life: 1.7 };
    this.fireworkGroup.add(points);
  }

  onResize() {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.position.z = innerWidth < 600 ? 14.2 : 12.8;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    this.renderer.setSize(innerWidth, innerHeight);
  }

  animate() {
    this.raf = requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), .04);
    const time = this.clock.elapsedTime;

    // Apple intro: bounce in, pause, then dissolve into the tree.
    if (time < 3.8) {
      const t = time / 3.8;
      this.apple.visible = true;
      const bounce = Math.abs(Math.sin(time * 5.5)) * .55;
      this.apple.position.y = 5.4 - t * 7.6 + bounce * (1 - t);
      this.apple.position.x = Math.sin(time * 2.1) * .22;
      this.apple.rotation.z = Math.sin(time * 4) * .18;
      this.apple.scale.setScalar(1 - Math.max(0, (t - .68) / .32) * .9);
      if (time > 2.6) this.treeGroup.visible = true;
      if (time > 3.45 && !this.introDone) {
        this.introDone = true;
        this.apple.visible = false;
        this.mode = 'tree';
        if (this.onIntroFinished) this.onIntroFinished();
      }
    } else {
      this.apple.visible = false;
      this.treeGroup.visible = true;
    }

    const position = this.treeGeometry.attributes.position.array;
    const target = this.fireworks ? this.scatterPositions : this.treePositions;
    for (let i = 0; i < position.length; i++) {
      position[i] += (target[i] - position[i]) * Math.min(1, dt * 2.8);
    }
    this.treeGeometry.attributes.position.needsUpdate = true;

    this.group.rotation.y = Math.sin(time * .18) * .16 + time * .035;
    this.star.rotation.z = Math.sin(time * 1.6) * .12;
    this.star.scale.setScalar(1 + Math.sin(time * 2.8) * .07);
    this.bulbs.material.opacity = .68 + Math.sin(time * 3.4) * .2;
    this.ornaments.forEach((o, i) => {
      o.material.emissiveIntensity = .15 + (Math.sin(time * 2.2 + i) + 1) * .15;
    });

    const snowPos = this.snow.geometry.attributes.position.array;
    for (let i = 0; i < this.snowData.length; i++) {
      const j = i * 3;
      snowPos[j + 1] -= this.snowData[i].speed * dt;
      snowPos[j] += Math.sin(time + this.snowData[i].drift) * dt * .12;
      if (snowPos[j + 1] < -4.5) {
        snowPos[j + 1] = 5.5;
        snowPos[j] = (Math.random() - .5) * 13;
      }
    }
    this.snow.geometry.attributes.position.needsUpdate = true;

    for (const p of [...this.fireworkGroup.children]) {
      p.userData.age += dt;
      const pos = p.geometry.attributes.position.array;
      const vels = p.userData.velocities;
      for (let i = 0; i < vels.length; i++) {
        const j = i * 3;
        vels[i].y -= dt * 1.1;
        pos[j] += vels[i].x * dt;
        pos[j + 1] += vels[i].y * dt;
        pos[j + 2] += vels[i].z * dt;
      }
      p.geometry.attributes.position.needsUpdate = true;
      p.material.opacity = Math.max(0, 1 - p.userData.age / p.userData.life);
      if (p.userData.age > p.userData.life) {
        this.fireworkGroup.remove(p);
        p.geometry.dispose();
        p.material.dispose();
      }
    }

    if (this.fireworks && time - this.lastBurst > .9) {
      this.burst();
      this.lastBurst = time;
    }
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resize);
    this.renderer.dispose();
  }
}
