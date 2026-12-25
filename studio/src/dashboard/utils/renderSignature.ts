import type { FernEpisodeManifest } from "../../fern/types";

// Keep column order identical to fern_studio.vault.compute_render_sig.
const castKeys = "name role physicalTraits signatureAttire iconicMarkers customPrompt regenCount designEpisodeId coatColor skinTone hairStyle accentColor activeVisualTraits".split(" ");
const shotKeys = "beatId narration startFrame endFrame set visualMode visualType sceneAssetUrl clipVideoUrl worldBackdrop shotScale sceneDirective cameraMotion expression presentCastIds speakerCastId labelTape moodGrade".split(" ");
function values(record: object, keys: string[]) {
  return keys.map(key => (record as Record<string, unknown>)[key] ?? null);
}

export function renderPayload(manifest: FernEpisodeManifest) {
  const cast = manifest.cast || {};
  const actors = Object.keys(cast).sort().map(id => [id, ...values(cast[id], castKeys)]);
  const shots = (manifest.shots || []).map(shot => values(shot, shotKeys));
  return JSON.stringify([manifest.audioMixFile || "", manifest.hookHeadline ?? null, actors, shots]);
}
