import { staticFile } from "remotion";
import { AnchorSlotName, FernSetKind } from "./types";

export const resolveFernAsset = (relPath: string): string => {
  if (/^(data:|blob:|https?:|\/api\/|\/exports\/|\/audio\/)/i.test(relPath)) return relPath;
  const clean = relPath.replace(/^\/+/, "");
  if (typeof window !== "undefined") {
    const port = window.location.port;
    if (port === "8765" || port === "5173" || port === "4173") {
      return `/${clean}`;
    }
  }
  return staticFile(clean);
};

export const SET_ANCHOR_SLOTS: Record<
  FernSetKind,
  Record<AnchorSlotName, { pos: [number, number, number]; facingDeg: number }>
> = {
  subway_corridor: {
    Primary: { pos: [0.0, 0, -4.6], facingDeg: 0 },
    Doorway: { pos: [-1.4, 0, -6.9], facingDeg: 30 },
    Desk: { pos: [0.9, 0, -5.2], facingDeg: -25 },
    Confrontation: { pos: [0.85, 0, -5.3], facingDeg: -140 },
  },
  isometric_cutaway: {
    Primary: { pos: [0.2, 0, -4.8], facingDeg: -20 },
    Doorway: { pos: [-1.6, 0, -6.1], facingDeg: 65 },
    Desk: { pos: [1.3, 0, -5.8], facingDeg: -95 },
    Confrontation: { pos: [0.9, 0, -4.6], facingDeg: -120 },
  },
  office_control: {
    Primary: { pos: [-0.3, 0, -3.05], facingDeg: 180 },
    Doorway: { pos: [2.2, 0, -5.2], facingDeg: -65 },
    Desk: { pos: [-0.3, 0, -3.05], facingDeg: 180 },
    Confrontation: { pos: [0.95, 0, -4.2], facingDeg: -115 },
  },
  alley_street: {
    Primary: { pos: [0.0, 0, -5.0], facingDeg: 12 },
    Doorway: { pos: [-1.8, 0, -7.2], facingDeg: 45 },
    Desk: { pos: [1.35, 0, -5.9], facingDeg: -35 },
    Confrontation: { pos: [0.95, 0, -5.6], facingDeg: -135 },
  },
  interrogation_dossier: {
    Primary: { pos: [0.0, 0, -3.2], facingDeg: 180 },
    Doorway: { pos: [1.85, 0, -4.9], facingDeg: -90 },
    Desk: { pos: [0.0, 0, -3.2], facingDeg: 180 },
    Confrontation: { pos: [0.0, 0, -1.0], facingDeg: 0 },
  },
  city_block_map: {
    Primary: { pos: [0.0, 0.3, -6.2], facingDeg: 0 },
    Doorway: { pos: [-2.6, 0.3, -7.4], facingDeg: 90 },
    Desk: { pos: [2.2, 0.3, -5.4], facingDeg: -90 },
    Confrontation: { pos: [0.9, 0.3, -6.1], facingDeg: -135 },
  },
  apartment_night: {
    Primary: { pos: [-0.2, 0, -3.8], facingDeg: 15 },
    Doorway: { pos: [2.1, 0, -5.2], facingDeg: -75 },
    Desk: { pos: [-1.1, 0, -4.1], facingDeg: 180 },
    Confrontation: { pos: [0.95, 0, -4.5], facingDeg: -115 },
  },
  car_interior_rain: {
    Primary: { pos: [-0.36, -0.35, -3.2], facingDeg: 10 },
    Doorway: { pos: [0.36, -0.35, -3.2], facingDeg: -10 },
    Desk: { pos: [-0.36, -0.35, -3.2], facingDeg: 0 },
    Confrontation: { pos: [0.36, -0.35, -3.2], facingDeg: -25 },
  },
  evidence_room: {
    Primary: { pos: [-0.35, 0, -3.5], facingDeg: 15 },
    Doorway: { pos: [2.0, 0, -4.9], facingDeg: -85 },
    Desk: { pos: [0.1, 0, -3.2], facingDeg: 180 },
    Confrontation: { pos: [0.95, 0, -3.9], facingDeg: -120 },
  },
  rooftop_night: {
    Primary: { pos: [0.0, 0, -4.6], facingDeg: 0 },
    Doorway: { pos: [-1.9, 0, -6.2], facingDeg: 55 },
    Desk: { pos: [1.2, 0, -4.8], facingDeg: -45 },
    Confrontation: { pos: [0.8, 0, -5.3], facingDeg: -135 },
  },
  parking_garage: {
    Primary: { pos: [-1.12, 0, -4.45], facingDeg: 62 },
    Doorway: { pos: [-2.1, 0, -6.8], facingDeg: 55 },
    Desk: { pos: [0.45, 0, -3.9], facingDeg: -15 },
    Confrontation: { pos: [1.25, 0, -5.1], facingDeg: -120 },
  },
};

export const resolveAnchorSlot = (setKind: FernSetKind, slot?: AnchorSlotName) => {
  const table = SET_ANCHOR_SLOTS[setKind] ?? SET_ANCHOR_SLOTS.subway_corridor;
  return table[slot ?? "Primary"] ?? table.Primary;
};
