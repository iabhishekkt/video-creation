// Run from studio using Node 22.6+ with --experimental-strip-types.
import assert from "node:assert/strict";
import test from "node:test";
import {createHash} from "node:crypto";
import {renderPayload} from "../src/dashboard/utils/renderSignature.ts";
import {castSeed, inferCharacterVisuals, resolveShotCastIds} from "../src/fern/storyArt.ts";
import {normalizeServerlessBeats, enforceVarietyAndPacing} from "../api/index.mjs";

const cast = {
  m: {id:"m", name:"Mira", voice:"ava", physicalTraits:"hair bun", signatureAttire:"emerald silk with gold trim"},
  r: {id:"r", name:"Rajan", voice:"andrew", role:"king"}
};

test("casting follows the character through blocking, approval and regeneration",()=>{
  const actor = {...cast.m,regenCount:7};
  const seed = castSeed(actor,"episode1");
  assert.equal(seed,castSeed({...actor,lockedReference:true},"episode2"));
  assert.notEqual(seed,castSeed({...actor,regenCount:8},"episode1"));
  assert.notEqual(castSeed(cast.m,"episode1"),castSeed(cast.m,"episode2"));
  assert.equal(castSeed(cast.m,"episode1"),castSeed({...cast.m,lockedReference:true,designEpisodeId:"episode1"},"episode2"));
  const look=inferCharacterVisuals(actor,seed);
  assert.equal(look.hairStyle,"ponytail");
  assert.notEqual(look.hairColor,"#cbd5e1");
});

test("scene instructions cannot add an off-screen character to a solo or macro",()=>{
  assert.deepEqual(resolveShotCastIds({presentCastIds:["m"],sceneDirective:"Mira remembers Rajan"},cast),["m"]);
  assert.deepEqual(resolveShotCastIds({shotScale:"object_macro",sceneDirective:"Rajan's ring"},cast),[]);
});

test("voice-over, speaking actor and on-screen lead remain independent",()=>{
  const raw={narration:"She turned the key.",visualMode:"ai_scene",presentCastIds:["m","r"]};
  const [voice,dialogue] = normalizeServerlessBeats([raw,{...raw,speakerCastId:"r"}],{cast},{defaultVoice:"brian"},"finale");
  assert.equal(voice.speakerCastId,"narrator");
  assert.equal(voice.voice,"brian");
  assert.equal(dialogue.speakerCastId,"r");
  assert.equal(dialogue.voice,"andrew");
  assert.deepEqual(dialogue.presentCastIds,["m","r"]);
});

test("a long story retains its shots and ending without synthetic charts",()=>{
  const beats=Array.from({length:10},(_,i)=>({visualMode:"ai_scene",shotGroupId:"A",sceneDirective:"shot "+(i%2)}));
  const edited=enforceVarietyAndPacing(beats);
  assert.equal(new Set(edited.map(b=>b.shotGroupId)).size,10);
  assert.ok(edited.every(b=>b.visualMode==="ai_scene"));
});

test("download freshness matches Python and tracks regenerated actors",()=>{
  const manifest={cast:{m:{regenCount:7}},shots:[{startFrame:0,shotScale:"2"}]};
  const sig=()=>createHash("sha256").update(renderPayload(manifest)).digest("hex").slice(0,20);
  assert.equal(sig(),"78f199fdaabae46758f3");
  manifest.cast.m.regenCount++;
  assert.notEqual(sig(),"78f199fdaabae46758f3");
});
