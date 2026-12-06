// Modular 3D Toon World & Prop Set Builders for all 8 architectural/narrative environments.
import * as THREE from "three";
import { Batch, M4, V, boxGeo, emissiveMat, lam } from "./geo";
import {
  asphaltHD,
  brickWallHD,
  grassHD,
  planksHD,
  plasterWallHD,
  rep,
  screenPanelTex,
  skyFacadeHD,
  soilStrataHD,
  tileFloorHD,
} from "../core/paint";
import { Prop3DCue, SetKind, ShotSpec } from "../types/episode";
import { NOINK } from "../core/ink";

export class ModularSetManager {
  private group = new THREE.Group();
  private builtKey = "";
  private animTargets: Array<(f: number) => void> = [];

  constructor(parent: THREE.Object3D) {
    parent.add(this.group);
  }

  ensureSet(shot: ShotSpec, f: number) {
    const scrKey = shot.screenData ? `${shot.screenData.title}|${shot.screenData.value}` : "";
    const propKey = shot.props.map((p) => `${p.id}:${p.kind}:${p.x}:${p.z}:${p.value ?? ""}`).join(";");
    const key = `${shot.id}|${shot.set}|${shot.mood}|${scrKey}|${propKey}`;

    if (this.builtKey !== key) {
      this.builtKey = key;
      this.animTargets = [];
      while (this.group.children.length > 0) {
        this.group.remove(this.group.children[0]);
      }
      this.buildSet(shot);
    }

    for (const fn of this.animTargets) fn(f);
  }

  private buildSet(shot: ShotSpec) {
    const b = new Batch();
    const isNight = shot.mood === "night_neon";

    if (shot.set === "bedroom_night") {
      // Rich moody bedroom / motel room with neon-lit blinds, wooden floor, bed, desk + monitor, nightstand lamp
      const floor = lam("bedroom_floor", () => ({ map: rep(planksHD("#8f5e36"), 4, 4) }));
      const wall = lam("bedroom_wall_" + (isNight ? "n" : "d"), () => ({
        map: rep(plasterWallHD(isNight ? "#33293e" : "#e8dcc4"), 3, 2),
      }));
      const trim = lam("wood_trim", () => ({ color: "#4a3022" }));

      b.addBox(V(-6, -0.2, -5), V(6, 0, 5), floor, 1);
      b.addBox(V(-6, 0, -5), V(6, 4.4, -4.75), wall, 1);
      b.addBox(V(-6, 0, -5), V(-5.75, 4.4, 5), wall, 1);
      b.addBox(V(5.75, 0, -5), V(6, 4.4, 5), wall, 1);
      // Baseboards
      b.addBox(V(-5.75, 0, -4.75), V(5.75, 0.18, -4.68), trim);

      // Doorway on back-left
      const doorMat = lam("door_mat", () => ({ color: "#684a36" }));
      b.addBox(V(-4.2, 0, -4.72), V(-2.7, 2.55, -4.6), doorMat);
      const knob = lam("brass", () => ({ color: "#facc15" }));
      b.addBox(V(-2.9, 1.05, -4.58), V(-2.78, 1.15, -4.48), knob);

      // Back-right Window with glowing Venetian Blinds (HDR emissive neon pink/cyan or sky!)
      b.addBox(V(1.2, 1.2, -4.74), V(3.8, 3.3, -4.62), trim);
      const glow = emissiveMat("blind_glow_" + shot.mood, isNight ? "#e11d74" : "#bae6fd", isNight ? 1.7 : 1.2);
      b.addBox(V(1.32, 1.32, -4.69), V(3.68, 3.18, -4.65), glow);
      for (let i = 0; i < 9; i++) {
        const y = 1.4 + i * 0.2;
        b.addBox(V(1.32, y, -4.62), V(3.68, y + 0.06, -4.57), trim);
      }

      // Bed on right side
      const mattress = lam("mattress", () => ({ color: "#d8dee9" }));
      const blanket = lam("blanket", () => ({ color: "#991b3b" }));
      const bedFrame = lam("bedframe", () => ({ color: "#4c3224" }));
      b.addBox(V(2.1, 0, -3.9), V(4.8, 0.35, -1.2), bedFrame);
      b.addBox(V(2.2, 0.35, -3.8), V(4.7, 0.65, -1.3), mattress);
      b.addBox(V(2.18, 0.42, -3.0), V(4.72, 0.68, -1.26), blanket);
      b.addBox(V(2.35, 0.65, -3.65), V(3.35, 0.85, -3.15), mattress);
      b.addBox(V(3.55, 0.65, -3.65), V(4.55, 0.85, -3.15), mattress);

      // Nightstand + Warm Glowing Lamp
      b.addBox(V(5.0, 0, -4.2), V(5.7, 0.72, -3.4), bedFrame);
      const lampShade = emissiveMat("lamp_shade", "#fde047", 1.5);
      b.addBox(V(5.18, 0.72, -3.98), V(5.52, 0.92, -3.62), knob);
      b.addBox(V(5.1, 0.92, -4.05), V(5.6, 1.25, -3.55), lampShade);

      // Desk + Monitor on left
      b.addBox(V(-2.2, 0, -4.4), V(0.5, 0.85, -3.2), bedFrame);
      b.addBox(V(-1.55, 0.85, -4.2), V(-0.15, 1.75, -4.08), trim);
      if (shot.screenData) {
        const scrTex = screenPanelTex(
          "desk_" + shot.id,
          shot.screenData.title,
          shot.screenData.value,
          shot.screenData.sub,
          shot.screenData.accent ?? "#38bdf8"
        );
        const scrMat = new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false });
        const scrMesh = new THREE.Mesh(boxGeo(V(-1.48, 0.92, -4.07), V(-0.22, 1.68, -4.04)), scrMat);
        scrMesh.layers.set(NOINK);
        this.group.add(scrMesh);
      }
      b.build(this.group, true);
    } else if (shot.set === "boardroom") {
      // Skyscraper glass curtain wall, perspective executive conference table, swivel chairs, wall screen
      const floor = lam("office_carpet", () => ({ color: "#273043" }));
      const wall = lam("office_wall", () => ({ color: isNight ? "#1a2236" : "#dce5f2" }));
      const tableMat = lam("mahogany", () => ({ color: "#5e3824" }));
      const frame = lam("mullion", () => ({ color: "#151c2c" }));
      const chairCol = lam("chair_dark", () => ({ color: "#1e293b" }));

      b.addBox(V(-8, -0.2, -9), V(8, 0, 8), floor);
      // Cityscape backdrop behind glass wall
      const bldg1 = lam("bldg1", () => ({ map: skyFacadeHD(1, "#25314d", true) }));
      const bldg2 = lam("bldg2", () => ({ map: skyFacadeHD(2, "#1f2940", true) }));
      b.addBox(V(-12, -2, -16), V(-4, 18, -10), bldg1, 6);
      b.addBox(V(-2, -2, -18), V(6, 22, -11), bldg2, 6);
      b.addBox(V(7, -2, -15), V(13, 16, -9), bldg1, 6);

      // Curtain wall mullions & side walls
      b.addBox(V(-8, 0, -8), V(-7.7, 5, 8), wall);
      b.addBox(V(7.7, 0, -8), V(8, 5, 8), wall);
      b.addBox(V(-8, 4.6, -8), V(8, 5.2, 8), wall);
      for (let x = -6; x <= 6; x += 2.4) {
        b.addBox(V(x - 0.08, 0, -7.2), V(x + 0.08, 4.6, -7.05), frame);
      }
      b.addBox(V(-8, 0, -7.2), V(8, 0.35, -7.0), frame);

      // Long perspective conference table
      b.addBox(V(-1.45, 0.78, -5.2), V(1.45, 0.92, 2.2), tableMat);
      b.addBox(V(-1.1, 0, -4.6), V(1.1, 0.78, -4.1), frame);
      b.addBox(V(-1.1, 0, 1.2), V(1.1, 0.78, 1.7), frame);

      // Row of chairs along table sides
      for (const z of [-3.6, -1.8, 0.0]) {
        for (const sx of [-1.95, 1.95]) {
          b.addBox(V(sx - 0.32, 0.45, z - 0.32), V(sx + 0.32, 0.56, z + 0.32), chairCol);
          b.addBox(V(sx + (sx < 0 ? -0.32 : 0.2), 0.56, z - 0.32), V(sx + (sx < 0 ? -0.2 : 0.32), 1.35, z + 0.32), chairCol);
          b.addBox(V(sx - 0.08, 0, z - 0.08), V(sx + 0.08, 0.45, z + 0.08), frame);
        }
      }

      // Giant Wall Screen above back table
      b.addBox(V(-2.2, 1.9, -6.95), V(2.2, 4.1, -6.78), frame);
      if (shot.screenData) {
        const tex = screenPanelTex(
          "board_" + shot.id,
          shot.screenData.title,
          shot.screenData.value,
          shot.screenData.sub,
          shot.screenData.accent ?? "#22c55e"
        );
        const sm = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
        const smMesh = new THREE.Mesh(boxGeo(V(-2.05, 2.02, -6.77), V(2.05, 3.98, -6.73)), sm);
        smMesh.layers.set(NOINK);
        this.group.add(smMesh);
      }
      b.build(this.group, true);
    } else if (shot.set === "corridor_vault") {
      // Subway / Tactical Bunker / Vault Corridor: tiled brick walls, glowing fluorescent tubes, steel vault door
      const floor = lam("corr_floor", () => ({ map: rep(tileFloorHD("#3b444f", "#2c343d"), 6, 10) }));
      const wall = lam("corr_brick", () => ({ map: rep(brickWallHD("#697573", "#2b3036"), 8, 3) }));
      const stripe = lam("corr_stripe", () => ({ color: "#1d5c46" }));
      const steel = lam("vault_steel", () => ({ color: "#64748b" }));
      const redBox = lam("red_phone", () => ({ color: "#dc2626" }));
      const tube = emissiveMat("tube", "#e0f2fe", 1.7);

      b.addBox(V(-3.4, -0.2, -10), V(3.4, 0, 8), floor, 1);
      b.addBox(V(-3.6, 0, -10), V(-3.3, 4.2, 8), wall, 1);
      b.addBox(V(3.3, 0, -10), V(3.6, 4.2, 8), wall, 1);
      b.addBox(V(-3.6, 4.0, -10), V(3.6, 4.3, 8), steel);
      // Green horizontal stripe on walls
      b.addBox(V(-3.28, 1.35, -10), V(-3.24, 1.65, 8), stripe);
      b.addBox(V(3.24, 1.35, -10), V(3.28, 1.65, 8), stripe);
      // Back vault bulkhead
      b.addBox(V(-3.4, 0, -9.8), V(3.4, 4.1, -9.4), wall, 1);
      b.addBox(V(-1.3, 0, -9.38), V(1.3, 2.9, -9.1), steel);
      // Emergency red wall box + overhead lights
      b.addBox(V(-3.24, 1.25, -3.2), V(-2.92, 2.05, -2.5), redBox);
      for (const z of [-6, -1.5, 3]) {
        b.addBox(V(-1.2, 3.92, z - 0.14), V(1.2, 4.0, z + 0.14), tube);
      }
      if (shot.screenData) {
        const tex = screenPanelTex(
          "corr_" + shot.id,
          shot.screenData.title,
          shot.screenData.value,
          shot.screenData.sub,
          shot.screenData.accent ?? "#38bdf8"
        );
        const sm = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
        const smMesh = new THREE.Mesh(boxGeo(V(-3.24, 1.4, -5.6), V(-3.18, 2.5, -3.8)), sm);
        smMesh.layers.set(NOINK);
        this.group.add(smMesh);
      }
      b.build(this.group, true);
    } else if (shot.set === "house_patio") {
      // Suburban House Interior/Exterior + Concrete Patio Slab + 3D Sub-Surface Soil Strata (below y=0!)
      const grass = lam("patio_grass", () => ({ map: rep(grassHD(), 10, 10) }));
      const slab = lam("patio_slab", () => ({ color: "#94a3b8" }));
      const soil = lam("soil_strata", () => ({ map: rep(soilStrataHD(), 6, 2) }));
      const houseWall = lam("house_wall", () => ({ map: rep(plasterWallHD("#e6d2aa"), 3, 2) }));
      const roofMat = lam("roof_tile", () => ({ color: "#8c3b34" }));
      const tile = lam("bath_tile", () => ({ map: rep(tileFloorHD("#f1f5f9", "#38bdf8"), 4, 4) }));

      // Split: back half (z < -1) is suburban house, front/right is concrete patio & underground cutaway!
      b.addBox(V(-14, -0.15, -14), V(14, 0, -1), grass, 2);
      b.addBox(V(-14, -0.15, -1), V(-3.5, 0, 10), grass, 2);
      // Concrete Patio Slab with cut edge facing +z / front cutaway!
      b.addBox(V(-3.5, -0.25, -1.0), V(5.5, 0.04, 3.8), slab);
      // Subterranean 3D soil cutaway trench right under the patio slab!
      b.addBox(V(-5.5, -6.5, -2.5), V(7.5, -0.25, -0.4), soil, 2);
      b.addBox(V(-5.5, -6.5, 2.8), V(-3.5, -0.25, 6), soil, 2);
      b.addBox(V(5.5, -6.5, -2.5), V(7.5, -0.25, 6), soil, 2);
      b.addBox(V(-5.5, -6.8, -2.5), V(7.5, -6.5, 6), soil, 2);

      // House facade & cutaway room at z = -7..-1
      b.addBox(V(-6, 0, -7), V(4, 0.05, -1.2), tile, 1);
      b.addBox(V(-6, 0, -7), V(4, 3.6, -6.75), houseWall, 1);
      b.addBox(V(-6, 0, -7), V(-5.75, 3.6, -1.2), houseWall, 1);
      b.addBox(V(-6.4, 3.6, -7.4), V(4.4, 4.4, -0.8), roofMat);

      // Architectural richness on interior wall: wood trim doorway left, torn drywall stud cavity center, glowing patio sliding glass right!
      const woodStud = lam("wood_stud", () => ({ color: "#8b5a36" }));
      const cavityDark = lam("cavity_dark", () => ({ color: "#1c1917" }));
      const doorDark = lam("door_dark", () => ({ color: "#4a3022" }));
      const glassCyan = emissiveMat("patio_glass", "#38bdf8", 1.15);

      // Baseboard & crown trim
      b.addBox(V(-5.75, 0.05, -6.75), V(4, 0.22, -6.68), doorDark);
      // Left hallway closet door
      b.addBox(V(-4.9, 0.05, -6.74), V(-3.3, 2.65, -6.62), doorDark);
      // Center torn-open drywall cavity with vertical timber studs (classic secret stash opening!)
      b.addBox(V(-1.75, 0.18, -6.74), V(0.55, 2.35, -6.67), cavityDark);
      for (const sx of [-1.72, -1.0, -0.25, 0.5]) {
        b.addBox(V(sx - 0.05, 0.18, -6.69), V(sx + 0.05, 2.35, -6.60), woodStud);
      }
      // Air Vent upper left & right sliding glass door
      const metal = lam("vent_metal", () => ({ color: "#475569" }));
      b.addBox(V(-4.2, 2.85, -6.74), V(-3.1, 3.25, -6.66), metal);
      b.addBox(V(1.3, 0.1, -6.74), V(3.4, 2.75, -6.64), doorDark);
      b.addBox(V(1.45, 0.25, -6.68), V(3.25, 2.6, -6.61), glassCyan);

      b.build(this.group, true);
    } else if (shot.set === "city_street") {
      // Asphalt road, sidewalks, painted brick/plaster townhouses, glowing streetlamps, stylized trees
      const road = lam("asphalt", () => ({ map: rep(asphaltHD(true), 2, 12) }));
      const walk = lam("sidewalk", () => ({ color: "#b6b1a6" }));
      const roofRed = lam("roof_r", () => ({ color: "#a13d34" }));
      const roofSlate = lam("roof_s", () => ({ color: "#434c5e" }));
      const lampBulb = emissiveMat("streetlamp", "#fde047", 1.8);
      const poleMat = lam("pole", () => ({ color: "#1e293b" }));

      b.addBox(V(-3.6, -0.05, -40), V(3.6, 0, 20), road, 4);
      b.addBox(V(-14, -0.02, -40), V(-3.6, 0.14, 20), walk, 2);
      b.addBox(V(3.6, -0.02, -40), V(14, 0.14, 20), walk, 2);

      const cols = ["#c96d54", "#e3c998", "#8aa4b8", "#d49a6a", "#b05c5c"];
      for (let i = 0; i < 6; i++) {
        const z = -26 + i * 7.5;
        for (const side of [-1, 1]) {
          const x0 = side < 0 ? -11.5 : 5.2;
          const x1 = side < 0 ? -5.2 : 11.5;
          const h = 5.5 + ((i * 3 + (side > 0 ? 1 : 0)) % 3) * 1.4;
          const wallMat = lam(`bldg_st_${i}_${side}`, () => ({ map: skyFacadeHD(i * 2 + (side > 0 ? 1 : 0), cols[(i + (side > 0 ? 2 : 0)) % cols.length], isNight) }));
          b.addBox(V(x0, 0.14, z - 3.2), V(x1, h, z + 3.2), wallMat);
          b.addBox(V(x0 - 0.2, h, z - 3.4), V(x1 + 0.2, h + 0.65, z + 3.4), i % 2 ? roofRed : roofSlate);
        }
        // Streetlamps along sidewalk edge
        for (const lx of [-3.9, 3.9]) {
          b.addBox(V(lx - 0.08, 0.14, z - 0.08), V(lx + 0.08, 4.2, z + 0.08), poleMat);
          b.addBox(V(lx - 0.22, 4.15, z - 0.22), V(lx + 0.22, 4.45, z + 0.22), lampBulb);
        }
      }
      b.build(this.group, true);
    } else if (shot.set === "car_interior") {
      // Driver cockpit looking out windshield onto glowing moving highway lights!
      const dash = lam("dash", () => ({ color: "#1e293b" }));
      const seat = lam("car_seat", () => ({ color: "#334155" }));
      const road = lam("hw_road", () => ({ map: rep(asphaltHD(true), 2, 20) }));
      const gauge = emissiveMat("gauge_em", "#38bdf8", 1.5);
      const cityGlow = emissiveMat("hw_light", "#fde047", 1.8);
      const tailGlow = emissiveMat("tail_light", "#ef4444", 1.8);

      // Exterior moving highway underneath & ahead
      b.addBox(V(-12, -1.0, -60), V(12, -0.8, 10), road, 4);
      // Car interior shell (left, right pillars, roof, hood, dashboard)
      b.addBox(V(-1.6, 0, -1.8), V(1.6, 1.05, -0.5), dash);
      b.addBox(V(-1.7, 0, -2.0), V(-1.45, 2.5, 1.5), dash); // Left A-pillar & door
      b.addBox(V(1.45, 0, -2.0), V(1.7, 2.5, 1.5), dash); // Right A-pillar
      b.addBox(V(-1.7, 2.35, -2.0), V(1.7, 2.6, 1.5), dash); // Roof
      b.addBox(V(-1.25, 0.72, -0.55), V(-0.25, 1.02, -0.48), gauge); // Glowing speedometer cluster
      // Steering wheel torus
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 24), dash);
      wheel.position.set(-0.75, 1.05, -0.35);
      this.group.add(wheel);
      // Seats
      b.addBox(V(-1.25, 0.1, 0.1), V(-0.25, 0.6, 1.1), seat);
      b.addBox(V(0.25, 0.1, 0.1), V(1.25, 0.6, 1.1), seat);
      b.build(this.group, true);

      // Animated streaming highway streetlights rushing toward camera!
      const lightsGroup = new THREE.Group();
      for (let i = 0; i < 14; i++) {
        const z = -55 + i * 4.2;
        const postL = new THREE.Mesh(boxGeo(V(-5.2, -0.8, z - 0.1), V(-5.0, 4.2, z + 0.1)), dash);
        const bulbL = new THREE.Mesh(boxGeo(V(-5.0, 4.0, z - 0.15), V(-4.2, 4.2, z + 0.15)), cityGlow);
        const bulbR = new THREE.Mesh(boxGeo(V(4.2, 4.0, z - 0.15), V(5.0, 4.2, z + 0.15)), tailGlow);
        bulbL.layers.set(NOINK);
        bulbR.layers.set(NOINK);
        lightsGroup.add(postL, bulbL, bulbR);
      }
      this.group.add(lightsGroup);
      this.animTargets.push((f) => {
        lightsGroup.position.z = (f * 0.45) % 4.2;
      });
    } else if (shot.set === "nature_valley") {
      // Rolling green hills, dirt track, trees, stones
      const grass = lam("nat_grass", () => ({ map: rep(grassHD(), 16, 16) }));
      const path = lam("nat_path", () => ({ map: rep(planksHD("#8a6845"), 2, 16) }));
      const trunk = lam("trunk", () => ({ color: "#6d462b" }));
      const leaf = lam("leaf", () => ({ color: "#4e9c42" }));

      b.addBox(V(-40, -0.2, -50), V(40, 0, 20), grass, 4);
      b.addBox(V(-2.2, -0.05, -50), V(2.2, 0.03, 20), path, 2);
      for (let i = 0; i < 14; i++) {
        const z = -38 + i * 4.5;
        const sx = (i % 2 ? 1 : -1) * (4.5 + (i % 4) * 2.1);
        b.addBox(V(sx - 0.25, 0, z - 0.25), V(sx + 0.25, 2.2, z + 0.25), trunk);
        b.addBox(V(sx - 1.2, 2.0, z - 1.2), V(sx + 1.2, 4.4, z + 1.2), leaf);
      }
      b.build(this.group, true);
    } else {
      // void_stage: dramatic architectural grid floor + glowing holographic pillars
      const darkFloor = lam("void_fl", () => ({ color: "#0b132b" }));
      const trim = emissiveMat("void_rim", "#38bdf8", 1.5);
      b.addBox(V(-14, -0.2, -14), V(14, 0, 14), darkFloor);
      for (let x = -8; x <= 8; x += 4) {
        b.addBox(V(x - 0.04, 0, -10), V(x + 0.04, 0.02, 10), trim);
      }
      for (let z = -10; z <= 10; z += 4) {
        b.addBox(V(-8, 0, z - 0.04), V(8, 0.02, z + 0.04), trim);
      }
      b.build(this.group, true);
    }

    // Dynamic 3D Props spawned cleanly by Prop3DCue array
    for (const cue of shot.props) {
      this.spawnProp(cue);
    }
  }

  private spawnProp(p: Prop3DCue) {
    const b = new Batch();
    const g = new THREE.Group();
    const sc = p.scale ?? 1;

    if (p.kind === "safe") {
      const safeBody = lam("safe_steel", () => ({ color: p.color ?? "#334155" }));
      const goldDial = emissiveMat("safe_dial", p.accent ?? "#facc15", 1.4);
      b.addBox(V(-0.7, 0, -0.6), V(0.7, 1.15, 0.6), safeBody);
      b.addBox(V(-0.18, 0.42, 0.6), V(0.18, 0.78, 0.68), goldDial);
    } else if (p.kind === "duffel") {
      const bag = lam("duffel", () => ({ color: p.color ?? "#1f2937" }));
      const cash = lam("cash_top", () => ({ color: "#22c55e" }));
      b.addBox(V(-0.45, 0, -0.28), V(0.45, 0.42, 0.28), bag);
      b.addBox(V(-0.34, 0.38, -0.2), V(0.34, 0.48, 0.2), cash);
    } else if (p.kind === "desk" || p.kind === "table") {
      const wood = lam("prop_wood", () => ({ color: p.color ?? "#7a4b2a" }));
      b.addBox(V(-1.0, 0.72, -0.55), V(1.0, 0.85, 0.55), wood);
      for (const lx of [-0.9, 0.8]) {
        for (const lz of [-0.45, 0.35]) {
          b.addBox(V(lx, 0, lz), V(lx + 0.1, 0.72, lz + 0.1), wood);
        }
      }
    } else if (p.kind === "screen" || p.kind === "phone_giant") {
      const frame = lam("scr_frame", () => ({ color: "#0f172a" }));
      const w = p.kind === "phone_giant" ? 0.9 : 1.6;
      const h = p.kind === "phone_giant" ? 1.7 : 1.05;
      b.addBox(V(-w / 2 - 0.08, 0, -0.08), V(w / 2 + 0.08, h + 0.08, 0.08), frame);
      const tex = screenPanelTex(
        p.id,
        p.label ?? "STATUS",
        p.value ?? "ACTIVE",
        "",
        p.accent ?? "#38bdf8"
      );
      const sm = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
      const scr = new THREE.Mesh(boxGeo(V(-w / 2, 0.06, 0.08), V(w / 2, h, 0.1)), sm);
      scr.layers.set(NOINK);
      g.add(scr);
    } else if (p.kind === "scanner_cone") {
      const coneMat = new THREE.MeshBasicMaterial({
        color: p.accent ?? "#ef4444",
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.4, 20, 1, true), coneMat);
      cone.position.y = 1.2;
      cone.rotation.x = Math.PI;
      cone.layers.set(NOINK);
      g.add(cone);
      this.animTargets.push((f) => {
        g.rotation.y = (p.rotY ?? 0) + Math.sin(f * 0.08) * 0.45;
      });
    } else if (p.kind === "car") {
      // Sleek sculpted dark sedan: matte body, glass windshield cabin, 4 tires, emissive headlights & taillights
      const paint = lam("car_paint_" + p.id, () => ({ color: p.color ?? "#111827" }));
      const cabinGlass = lam("car_glass", () => ({ color: "#38bdf8" }));
      const tireMat = lam("car_tire", () => ({ color: "#090d16" }));
      const headEm = emissiveMat("car_headlight", "#fef08a", 2.0);
      const tailEm = emissiveMat("car_taillight", "#ef4444", 1.8);
      // Lower chassis + hood + trunk
      b.addBox(V(-0.92, 0.22, -2.05), V(0.92, 0.78, 2.05), paint);
      // Upper greenhouse cabin
      b.addBox(V(-0.78, 0.78, -0.95), V(0.78, 1.32, 0.9), paint);
      // Tinted front & rear glass insets
      b.addBox(V(-0.72, 0.82, -1.02), V(0.72, 1.24, 0.96), cabinGlass);
      // 4 Tires
      for (const wx of [-0.95, 0.75]) {
        for (const wz of [-1.45, 0.95]) {
          b.addBox(V(wx, 0.0, wz), V(wx + 0.2, 0.44, wz + 0.48), tireMat);
        }
      }
      // Headlights (+z facing viewer / front) & taillights (-z)
      b.addBox(V(-0.82, 0.45, 2.04), V(-0.42, 0.65, 2.1), headEm);
      b.addBox(V(0.42, 0.45, 2.04), V(0.82, 0.65, 2.1), headEm);
      b.addBox(V(-0.82, 0.45, -2.1), V(-0.42, 0.65, -2.04), tailEm);
      b.addBox(V(0.42, 0.45, -2.1), V(0.82, 0.65, -2.04), tailEm);
    } else if (p.kind === "door") {
      const dr = lam("prop_door", () => ({ color: p.color ?? "#5c3a21" }));
      const knob = lam("prop_knob", () => ({ color: "#facc15" }));
      b.addBox(V(-0.58, 0, -0.08), V(0.58, 2.35, 0.08), dr);
      b.addBox(V(0.32, 1.0, 0.08), V(0.44, 1.12, 0.16), knob);
    } else if (p.kind === "lamp") {
      const base = lam("prop_lamp_base", () => ({ color: "#334155" }));
      const shade = emissiveMat("prop_lamp_shade", p.accent ?? "#fde047", 1.5);
      b.addBox(V(-0.14, 0, -0.14), V(0.14, 1.35, 0.14), base);
      b.addBox(V(-0.32, 1.35, -0.32), V(0.32, 1.75, 0.32), shade);
    } else if (p.kind === "tree") {
      const trk = lam("prop_trunk", () => ({ color: "#6d462b" }));
      const leaf = lam("prop_leaf", () => ({ color: p.color ?? "#3f8f3b" }));
      b.addBox(V(-0.22, 0, -0.22), V(0.22, 2.0, 0.22), trk);
      b.addBox(V(-1.1, 1.8, -1.1), V(1.1, 4.0, 1.1), leaf);
    } else {
      // crate / generic block prop
      const crateMat = lam("crate", () => ({ color: p.color ?? "#b45309" }));
      b.addBox(V(-0.45, 0, -0.45), V(0.45, 0.9, 0.45), crateMat);
    }

    b.build(g, true);
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = p.rotY ?? 0;
    g.scale.setScalar(sc);
    if (p.appearFrame !== undefined) {
      const af = p.appearFrame;
      this.animTargets.push((f) => {
        g.visible = f >= af;
        if (f >= af && f < af + 8) {
          const s = 0.2 + 0.8 * ((f - af) / 8);
          g.scale.setScalar(sc * s);
        } else {
          g.scale.setScalar(sc);
        }
      });
    }
    this.group.add(g);
  }
}
