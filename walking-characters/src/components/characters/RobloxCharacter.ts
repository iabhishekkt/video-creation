import * as THREE from 'three';
import { CharacterMaterials } from '../../constants/materials';
import { CharacterStyle } from '../../data/sceneConfig';
import { CharacterParts } from './Character';

export class RobloxCharacter extends THREE.Group {
  public parts: CharacterParts;
  private style: CharacterStyle;

  constructor(style?: CharacterStyle) {
    super();

    this.style = style || {
      name: 'Robloxian',
      gender: 'male',
      primaryColor: '#0284c7', // Bright blue shirt
      secondaryColor: '#1e293b', // Dark pants
      hairColor: '#8b4513',
      skinTone: '#f5cd2f' // Classic Roblox yellow
    };

    this.parts = this.createRobloxCharacter();
  }

  private createCustomMaterials() {
    return {
      shirt: new THREE.MeshStandardMaterial({
        color: this.style.primaryColor,
        roughness: 0.5,
        metalness: 0.1
      }),
      pants: new THREE.MeshStandardMaterial({
        color: this.style.secondaryColor,
        roughness: 0.6,
        metalness: 0.1
      }),
      skin: new THREE.MeshStandardMaterial({
        color: this.style.skinTone,
        roughness: 0.3,
        metalness: 0.05
      }),
      hair: new THREE.MeshStandardMaterial({
        color: this.style.hairColor,
        roughness: 0.7
      }),
      chestBadge: new THREE.MeshBasicMaterial({
        color: 0x00f0ff
      }),
      mouth: CharacterMaterials.mouth,
      shoe: CharacterMaterials.shoe
    };
  }

  private createMesh(geometry: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  private createRobloxCharacter(): CharacterParts {
    const customMaterials = this.createCustomMaterials();

    // 1. TORSO (Blocky R6 / R15 proportions)
    const torso = this.createMesh(
      new THREE.BoxGeometry(1.6, 1.7, 0.8),
      customMaterials.shirt
    );
    torso.position.y = 0.85;
    this.add(torso);

    // Glowing Chest Counter Screen (The iconic "In This Town" chest counter)
    const badge = this.createMesh(
      new THREE.BoxGeometry(0.9, 0.5, 0.05),
      customMaterials.chestBadge
    );
    badge.position.set(0, 0.95, 0.42);
    this.add(badge);

    // 2. HEAD (Blocky Cube)
    const headGroup = new THREE.Group();
    headGroup.position.y = 2.15;

    const head = this.createMesh(
      new THREE.BoxGeometry(0.95, 0.95, 0.95),
      customMaterials.skin
    );
    headGroup.add(head);

    // Blocky Hair on top
    const hair = this.createMesh(
      new THREE.BoxGeometry(1.02, 0.35, 1.02),
      customMaterials.hair
    );
    hair.position.y = 0.45;
    headGroup.add(hair);

    // Hair fringe
    const hairFringe = this.createMesh(
      new THREE.BoxGeometry(1.02, 0.25, 0.25),
      customMaterials.hair
    );
    hairFringe.position.set(0, 0.35, 0.45);
    headGroup.add(hairFringe);

    // Classic Roblox Eyes (Black rounded rectangles)
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    const leftEye = this.createMesh(new THREE.BoxGeometry(0.12, 0.18, 0.02), eyeMat);
    leftEye.position.set(-0.22, 0.05, 0.49);
    headGroup.add(leftEye);

    const rightEye = this.createMesh(new THREE.BoxGeometry(0.12, 0.18, 0.02), eyeMat);
    rightEye.position.set(0.22, 0.05, 0.49);
    headGroup.add(rightEye);

    // Eye Highlights
    const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const hlLeft = this.createMesh(new THREE.BoxGeometry(0.04, 0.06, 0.02), highlightMat);
    hlLeft.position.set(-0.20, 0.08, 0.50);
    headGroup.add(hlLeft);

    const hlRight = this.createMesh(new THREE.BoxGeometry(0.04, 0.06, 0.02), highlightMat);
    hlRight.position.set(0.24, 0.08, 0.50);
    headGroup.add(hlRight);

    // Classic Smile / Talking Mouth
    const mouth = this.createMesh(
      new THREE.BoxGeometry(0.28, 0.08, 0.02),
      customMaterials.mouth
    );
    mouth.name = 'mouth';
    mouth.position.set(0, -0.22, 0.49);
    headGroup.add(mouth);

    this.add(headGroup);

    // 3. ARMS (Left & Right - Blocky R6)
    const { armGroup: leftArmGroup, forearmGroup: leftForearmGroup } = this.createRobloxArm('left', customMaterials);
    const { armGroup: rightArmGroup, forearmGroup: rightForearmGroup } = this.createRobloxArm('right', customMaterials);
    this.add(leftArmGroup);
    this.add(rightArmGroup);

    // 4. LEGS (Left & Right - Blocky R6)
    const leftLegGroup = this.createRobloxLeg('left', customMaterials);
    const rightLegGroup = this.createRobloxLeg('right', customMaterials);
    this.add(leftLegGroup);
    this.add(rightLegGroup);

    // Shoes (bottom of legs)
    const leftShoe = this.createMesh(new THREE.BoxGeometry(0.72, 0.15, 0.72), customMaterials.shoe);
    leftShoe.position.set(-0.45, -0.85, 0);
    this.add(leftShoe);

    const rightShoe = this.createMesh(new THREE.BoxGeometry(0.72, 0.15, 0.72), customMaterials.shoe);
    rightShoe.position.set(0.45, -0.85, 0);
    this.add(rightShoe);

    return {
      headGroup,
      mouth,
      leftArmGroup,
      rightArmGroup,
      leftForearmGroup,
      rightForearmGroup,
      leftLegGroup,
      rightLegGroup,
      leftShoe,
      rightShoe
    };
  }

  private createRobloxArm(side: 'left' | 'right', materials: any): { armGroup: THREE.Group; forearmGroup: THREE.Group } {
    const armGroup = new THREE.Group();
    const xPos = side === 'left' ? -1.18 : 1.18;
    armGroup.position.set(xPos, 1.6, 0);

    // Upper arm (Sleeve)
    const upperArm = this.createMesh(
      new THREE.BoxGeometry(0.7, 0.85, 0.7),
      materials.shirt
    );
    upperArm.position.y = -0.42;
    armGroup.add(upperArm);

    // Forearm group (hinge for walk cycle / gestures)
    const forearmGroup = new THREE.Group();
    forearmGroup.position.y = -0.85;

    // Lower arm & Hand (Roblox block hand)
    const forearm = this.createMesh(
      new THREE.BoxGeometry(0.68, 0.85, 0.68),
      materials.skin
    );
    forearm.position.y = -0.42;
    forearmGroup.add(forearm);

    armGroup.add(forearmGroup);
    return { armGroup, forearmGroup };
  }

  private createRobloxLeg(side: 'left' | 'right', materials: any): THREE.Group {
    const legGroup = new THREE.Group();
    const xPos = side === 'left' ? -0.45 : 0.45;
    legGroup.position.set(xPos, 0.0, 0);

    // Blocky leg
    const leg = this.createMesh(
      new THREE.BoxGeometry(0.72, 1.6, 0.72),
      materials.pants
    );
    leg.position.y = -0.8;
    legGroup.add(leg);

    return legGroup;
  }
}
