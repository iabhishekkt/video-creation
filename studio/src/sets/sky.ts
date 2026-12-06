// Atmospheric 5-stop sky dome, clouds, directional key sun + hemisphere light rig synced with TONE/CHAR shaders.
import * as THREE from "three";
import { LIGHTS, LOOK, MoodPreset } from "../core/lights";
import { TONE, CHAR, untone } from "../core/shade";
import { NOINK } from "../core/ink";
import { cloudHD, ctex } from "../core/paint";

const discTex = () =>
  ctex(
    "sunDisc",
    128,
    128,
    (g) => {
      const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
    },
    false
  );

const haloTex = () =>
  ctex(
    "sunHalo",
    256,
    256,
    (g) => {
      const im = g.createImageData(256, 256);
      for (let y = 0; y < 256; y++) {
        for (let x = 0; x < 256; x++) {
          const u = Math.hypot(x - 127.5, y - 127.5) / 128;
          const a =
            (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) *
            (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
          const i = (y * 256 + x) * 4;
          im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
          im.data[i + 3] = Math.round(255 * Math.min(1, a));
        }
      }
      g.putImageData(im, 0, 0);
    },
    false
  );

export class SkyAndLightRig {
  hemi: THREE.HemisphereLight;
  sun: THREE.DirectionalLight;
  sunDir = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
  private skyMat: THREE.ShaderMaterial;
  private sky: THREE.Mesh;
  private fog = new THREE.Fog("#bccbec", 25, 300);
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private clouds: THREE.Mesh[] = [];
  private cloudMaps: Record<MoodPreset, THREE.Texture[]>;

  constructor(private root: THREE.Group, scene: THREE.Scene) {
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        c0: { value: new THREE.Color() },
        c1: { value: new THREE.Color() },
        c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() },
        c4: { value: new THREE.Color() },
        e: { value: new THREE.Vector4() },
      },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), this.skyMat);
    this.sky.renderOrder = -1;
    this.sky.frustumCulled = false;
    this.sky.layers.set(NOINK);
    this.root.add(this.sky);

    this.sunDisc = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(5, 3.8, 2.2), fog: false, depthWrite: false })
    );
    this.sunHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex(),
        color: new THREE.Color(1, 1, 1),
        fog: false,
        depthWrite: false,
        transparent: true,
        blending: THREE.AdditiveBlending,
      })
    );
    for (const s of [this.sunDisc, this.sunHalo]) {
      s.frustumCulled = false;
      s.layers.set(NOINK);
      this.root.add(s);
    }

    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 0.7);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 160;
    const d = 24;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.root.add(this.hemi, this.sun, this.sun.target);

    this.cloudMaps = {
      day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)),
      golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)),
      night_neon: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night_neon.cloud)),
      indoor_warm: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.indoor_warm.cloud)),
    };

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const dist = 480 + (i % 3) * 60;
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          map: this.cloudMaps.day[i % 4],
          transparent: true,
          depthWrite: false,
          fog: false,
        })
      );
      const w = 110 + (i % 3) * 35;
      m.position.set(Math.cos(a) * dist, 100 + (i % 4) * 34, Math.sin(a) * dist);
      m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m);
      this.root.add(m);
    }
    scene.fog = this.fog;
  }

  update(mood: MoodPreset, cam: THREE.PerspectiveCamera, target: THREE.Vector3, f: number, exterior: boolean) {
    const L = LIGHTS[mood];
    const lk = LOOK[mood];

    // Sky stops & fog
    const u = this.skyMat.uniforms;
    [u.c0, u.c1, u.c2, u.c3, u.c4].forEach((uni, i) => untone(lk.sky.c[i], uni.value as THREE.Color));
    const elR = lk.sky.e.slice(1).map((d) => (d * Math.PI) / 180);
    (u.e.value as THREE.Vector4).set(elR[0], elR[1], elR[2], elR[3]);
    untone(L.fog, this.fog.color);
    this.fog.near = L.fogNear;
    this.fog.far = L.fogFar;

    this.sky.position.copy(cam.position);
    this.clouds.forEach((c, i) => {
      c.visible = exterior;
      if (exterior) {
        c.lookAt(cam.position);
        const mat = c.material as THREE.MeshBasicMaterial;
        mat.map = this.cloudMaps[mood][i % 4];
        c.position.x += Math.sin(f * 0.004 + i) * 0.04;
      }
    });

    // Camera-relative sun
    const fw = new THREE.Vector3(target.x - cam.position.x, 0, target.z - cam.position.z).normalize();
    if (fw.lengthSq() < 1e-4) fw.set(0, 0, -1);
    const rt = new THREE.Vector3(fw.z, 0, -fw.x);
    const azR = (L.az * Math.PI) / 180;
    const elRad = (L.el * Math.PI) / 180;
    this.sunDir
      .set(0, Math.sin(elRad), 0)
      .addScaledVector(fw, Math.cos(azR) * Math.cos(elRad))
      .addScaledVector(rt, Math.sin(azR) * Math.cos(elRad))
      .normalize();

    this.sun.position.copy(target).addScaledVector(this.sunDir, 50);
    this.sun.target.position.copy(target);
    this.sun.target.updateMatrixWorld();
    this.sun.color.set(L.sunCol);
    this.sun.intensity = L.sunI;
    this.sun.shadow.bias = L.bias;
    this.sun.shadow.normalBias = L.normalBias;
    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI;

    const showSun = exterior && L.sunDisc !== "#000000";
    this.sunDisc.visible = showSun;
    this.sunHalo.visible = mood === "golden" && exterior;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(this.sunDir, 700);
      this.sunDisc.scale.setScalar(42);
      this.sunHalo.position.copy(cam.position).addScaledVector(this.sunDir, 690);
      this.sunHalo.scale.setScalar(260);
    }

    // Sync TONE and CHAR uniforms
    TONE.uLitCol.value.set(...L.lit);
    TONE.uShadeCol.value.set(...L.shade);
    TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK;
    TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...lk.bounce);
    TONE.uSat.value = lk.sat;

    CHAR.uCharTint.value.set(...L.charTint);
    CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad;
    CHAR.uSideTint.value.set(...L.sideTint);
  }
}
