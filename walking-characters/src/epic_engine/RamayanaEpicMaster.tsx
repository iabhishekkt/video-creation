import React from 'react';
import {
  AbsoluteFill,
  Sequence,
  Audio,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
} from 'remotion';
import specData from '../data/ramayana_spec.json';
import captionsData from '../data/ramayana_captions.json';
import {
  StageSlot,
  TopTitleRail,
  LowerThirdBadgeRail,
  HORIZON_Y,
} from './StageSlotManager';
import { FlexGapCaptionRenderer, CaptionPage } from './captionEngine';
import {
  ProjectileStrike,
  ForegroundElemental,
  CrowdWaveReaction,
  CameraFocusPush,
} from './ActionPrimitives';
import {
  TwilightCelestialSky,
  BattlefieldLanka,
} from './EpicEnvironments';
import {
  AncientScrollBanner,
  DottedJourneyMapStage,
  MedallionGridStage,
  OceanRakshasaParadoxStage,
} from './EpicCutaways';

export const RamayanaEpicMaster: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const spec = specData;
  const captionPages = captionsData as CaptionPage[];

  return (
    <AbsoluteFill
      style={{
        width: 1080,
        height: 1920,
        backgroundColor: '#070A14',
        overflow: 'hidden',
        fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
      }}
    >
      {/* ============================================================== */}
      {/* 1. DETERMINISTIC BEAT SEQUENCES (Enforcing Semantic Stage Slots) */}
      {/* ============================================================== */}

      {/* BEAT 1: 0.0s -> 7.97s | "Only For Lakshman?" Hook & Aerial Traverse */}
      <Sequence
        from={Math.round(spec.beats[0].startSec * fps)}
        durationInFrames={Math.round((spec.beats[0].endSec - spec.beats[0].startSec) * fps)}
      >
        <Beat1HanumanFlight durationSec={spec.beats[0].endSec - spec.beats[0].startSec} />
      </Sequence>

      {/* BEAT 2: 7.97s -> 16.55s | Indrajit Brahmastra Kinetic Projectile Strike */}
      <Sequence
        from={Math.round(spec.beats[1].startSec * fps)}
        durationInFrames={Math.round((spec.beats[1].endSec - spec.beats[1].startSec) * fps)}
      >
        <Beat2IndrajitBrahmastra durationSec={spec.beats[1].endSec - spec.beats[1].startSec} />
      </Sequence>

      {/* BEAT 3: 16.55s -> 21.19s | 67 Crore Vanara Army Fallen */}
      <Sequence
        from={Math.round(spec.beats[2].startSec * fps)}
        durationInFrames={Math.round((spec.beats[2].endSec - spec.beats[2].startSec) * fps)}
      >
        <Beat3ArmyFallen durationSec={spec.beats[2].endSec - spec.beats[2].startSec} />
      </Sequence>

      {/* BEAT 4: 21.19s -> 27.99s | Dotted Journey Map & 4 Celestial Herbs */}
      <Sequence
        from={Math.round(spec.beats[3].startSec * fps)}
        durationInFrames={Math.round((spec.beats[3].endSec - spec.beats[3].startSec) * fps)}
      >
        <Beat4HerbsAndMap durationSec={spec.beats[3].endSec - spec.beats[3].startSec} />
      </Sequence>

      {/* BEAT 5: 27.99s -> 41.86s | Mid-Roll Paradox: Ocean & Ravana Concealment */}
      <Sequence
        from={Math.round(spec.beats[4].startSec * fps)}
        durationInFrames={Math.round((spec.beats[4].endSec - spec.beats[4].startSec) * fps)}
      >
        <Beat5OceanParadox durationSec={spec.beats[4].endSec - spec.beats[4].startSec} />
      </Sequence>

      {/* BEAT 6: 41.86s -> 53.18s | Divine Aroma Revival & Final Verdict Cards */}
      <Sequence
        from={Math.round(spec.beats[5].startSec * fps)}
        durationInFrames={Math.round((spec.beats[5].endSec - spec.beats[5].startSec) * fps)}
      >
        <Beat6RevivalAndVerdict durationSec={spec.beats[5].endSec - spec.beats[5].startSec} />
      </Sequence>

      {/* ============================================================== */}
      {/* 2. MODULE 2: FLEX-GAP UN-GLUEABLE CAPTION ENGINE               */}
      {/* ============================================================== */}
      <FlexGapCaptionRenderer captionPages={captionPages} />

      {/* ============================================================== */}
      {/* 3. MODULE 3: DURATION-LOCKED MASTER AUDIO & LOW-PASS SOUNDSCAPE*/}
      {/* ============================================================== */}
      <Audio src={staticFile(spec.narrationAudio)} volume={1.0} />
      <Audio src={staticFile(spec.soundscapeAudio)} volume={0.65} />
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 1: ONLY FOR LAKSHMAN? & HANUMAN AERIAL TRAVERSE
// ============================================================================
const Beat1HanumanFlight: React.FC<{ durationSec: number }> = ({ durationSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const durationFrames = Math.round(durationSec * fps);
  const p = Math.max(0, Math.min(1, frame / durationFrames));

  return (
    <TwilightCelestialSky>
      <CameraFocusPush progress={p} targetCenter={{ x: 540, y: 700 }}>
        {/* Top Title Rail */}
        <TopTitleRail
          title="ONLY FOR LAKSHMAN?"
          subtitle="THE POPULAR MISCONCEPTION EXPLAINED"
        />

        {/* Aerial Traverse Slot: Hanuman with mountain gliding smoothly across sky */}
        <StageSlot
          slot="aerial_traverse"
          preset="hanuman"
          pose="flying"
          action="lift_mountain"
          aerialProgress={p}
        />

        {/* Fallen Lakshman on Ground Plane (HORIZON_Y = 1360, serene horizontal pose) */}
        <StageSlot
          slot="ground_fallen"
          preset="lakshman"
          pose="fallen_on_ground"
        />
      </CameraFocusPush>
    </TwilightCelestialSky>
  );
};

// ============================================================================
// BEAT 2: INDRAJIT BRAHMASTRA KINETIC PROJECTILE STRIKE
// ============================================================================
const Beat2IndrajitBrahmastra: React.FC<{ durationSec: number }> = ({ durationSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const durationFrames = Math.round(durationSec * fps);
  const p = Math.max(0, Math.min(1, frame / durationFrames));

  const showScroll = frame < 65; // First 2.1s show ancient palm scroll

  return (
    <BattlefieldLanka>
      <CameraFocusPush progress={p} targetCenter={{ x: 540, y: 1000 }}>
        {/* 1. Ancient Manuscript Scroll Banner */}
        {showScroll && (
          <AncientScrollBanner
            title="VALMIKI RAMAYANA"
            subtitle="YUDDHA KANDA • CHAPTER 74"
            citation="Original Sanskrit Text Specification"
          />
        )}

        {/* 2. Top Title Rail */}
        {!showScroll && (
          <TopTitleRail
            title="THE BRAHMASTRA STRIKE"
            subtitle="VALMIKI RAMAYANA • YUDDHA KANDA"
          />
        )}

        {/* 3. Lower-Third Badge Rail (Placed at y: 1390px, strictly below character feet) */}
        {frame >= 65 && (
          <LowerThirdBadgeRail
            title="INDRAJIT"
            subtitle="Crown Prince of Lanka • Master of Sorcery"
          />
        )}

        {/* 4. Indrajit in Elevated Left Slot with Grounded ChariotPlatform */}
        {frame >= 60 && (
          <StageSlot
            slot="elevated_left"
            preset="indrajit"
            pose="drawing_bow"
            action="shoot_bow"
            supportProp="chariot"
          />
        )}

        {/* 5. Lakshman in Ground Fallen Slot (Horizontal on Soil) */}
        <StageSlot
          slot="ground_fallen"
          preset="lakshman"
          pose="fallen_on_ground"
        />

        {/* 6. Kinetic Projectile Strike Primitive (Flight -> Impact -> Expanding Shockwave) */}
        <ProjectileStrike
          progress={p}
          startX={320}
          startY={760}
          targetX={780}
          targetY={1340}
          projectileColor="#EF4444"
          shockwaveColor="#FACC15"
        />

        {/* 7. Foreground War Embers in y: 1220px–1540px */}
        <ForegroundElemental type="war_embers" progress={p} />
      </CameraFocusPush>
    </BattlefieldLanka>
  );
};

// ============================================================================
// BEAT 3: 67 CRORE ARMY FALLEN & TORCHLIGHT INSPECTION
// ============================================================================
const Beat3ArmyFallen: React.FC<{ durationSec: number }> = ({ durationSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const durationFrames = Math.round(durationSec * fps);
  const p = Math.max(0, Math.min(1, frame / durationFrames));

  return (
    <BattlefieldLanka>
      <CameraFocusPush progress={p} targetCenter={{ x: 540, y: 1100 }}>
        {/* Top Title Rail with Giant 67 Crore Counter */}
        <TopTitleRail
          title="FALLEN IN A SINGLE NIGHT"
          subtitle="ALL 67 CRORE VANARA WARRIORS UNCONSCIOUS"
          counterText="67 CRORE"
        />

        {/* Kinetic Crowd Wave Reaction (18 mini warriors falling sequentially) */}
        <CrowdWaveReaction progress={p} mode="falling" totalUnits={18} />

        {/* Grounded Heroes with Torches: Jambavan (Stage Left) & Hanuman (Center Hero) */}
        <StageSlot
          slot="stage_left"
          preset="jambavan"
          pose="standing"
          action="hold_torch"
        />
        <StageSlot
          slot="center_hero"
          preset="hanuman"
          pose="standing"
          action="hold_torch"
        />
      </CameraFocusPush>
    </BattlefieldLanka>
  );
};

// ============================================================================
// BEAT 4: DOTTED JOURNEY MAP & 4 CELESTIAL HERBS
// ============================================================================
const Beat4HerbsAndMap: React.FC<{ durationSec: number }> = ({ durationSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const durationFrames = Math.round(durationSec * fps);
  const p = Math.max(0, Math.min(1, frame / durationFrames));

  const showHerbs = frame >= Math.round(durationFrames * 0.45);

  return (
    <TwilightCelestialSky>
      <CameraFocusPush progress={p} targetCenter={{ x: 540, y: 960 }}>
        {!showHerbs && <DottedJourneyMapStage flightProgress={p * 2.2} />}
        {showHerbs && <MedallionGridStage />}
      </CameraFocusPush>
    </TwilightCelestialSky>
  );
};

// ============================================================================
// BEAT 5: MID-ROLL PARADOX (Ocean & Ravana's Secret Order)
// ============================================================================
const Beat5OceanParadox: React.FC<{ durationSec: number }> = ({ durationSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const durationFrames = Math.round(durationSec * fps);
  const p = Math.max(0, Math.min(1, frame / durationFrames));

  // First 180 frames: Paradox Cutaway Card; Remaining: Ravana 10-Head on Ground Plane
  const showRavana = frame >= 180;

  return (
    <BattlefieldLanka>
      <CameraFocusPush progress={p} targetCenter={{ x: 540, y: 1050 }}>
        {!showRavana && <OceanRakshasaParadoxStage />}

        {showRavana && (
          <>
            <TopTitleRail
              title="THE SECRET CONCEALMENT"
              subtitle="RAVANA CAST ALL FALLEN DEMONS INTO THE OCEAN!"
            />

            {/* Module 4: Foreground Ocean Waves & Embers */}
            <ForegroundElemental type="ocean_waves" progress={p} />

            {/* Ravana 10-Head Rig in Center Hero Slot (Locked Proportions, Feet at HORIZON_Y) */}
            <StageSlot
              slot="center_hero"
              preset="ravana"
              pose="ten_headed"
              multiHeadCount={10}
            />
          </>
        )}
      </CameraFocusPush>
    </BattlefieldLanka>
  );
};

// ============================================================================
// BEAT 6: DIVINE AROMA REVIVAL & FINAL VERDICT
// ============================================================================
const Beat6RevivalAndVerdict: React.FC<{ durationSec: number }> = ({ durationSec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const durationFrames = Math.round(durationSec * fps);
  const p = Math.max(0, Math.min(1, frame / durationFrames));

  // Show comparison cards during the final verdict window (when audio reaches "Sanjeevani saved Rama's entire army...")
  const showCards = frame >= 184; // Frame 184 = 48.0s mark

  return (
    <BattlefieldLanka style={showCards ? { filter: 'blur(24px) brightness(0.2)' } : undefined}>
      <CameraFocusPush progress={p} targetCenter={{ x: 540, y: 960 }}>
        {/* 1. Divine Beaming Healing Light Rays from Sky (Active during revival) */}
        {!showCards && (
          <svg
            style={{ position: 'absolute', inset: 0, zIndex: 15, pointerEvents: 'none' }}
            viewBox="0 0 1080 1920"
          >
            {Array.from({ length: 12 }).map((_, rIdx) => {
              const rX = rIdx * 90 + 45;
              const rayPulse = Math.sin((frame + rIdx * 15) * 0.15) * 0.2 + 0.35;
              return (
                <polygon
                  key={`ray-${rIdx}`}
                  points={`540,180 ${rX - 80},1920 ${rX + 80},1920`}
                  fill="#22C55E"
                  opacity={rayPulse}
                />
              );
            })}
          </svg>
        )}

        {/* 2. Top Title Rail */}
        {!showCards ? (
          <TopTitleRail
            title="THE ENTIRE ARMY HEALED"
            subtitle="DIVINE AROMA REVIVES 67 CRORE WARRIORS"
          />
        ) : (
          <TopTitleRail
            title="THE HISTORICAL VERDICT"
            subtitle="TWO SEPARATE EXPEDITIONS IN VALMIKI RAMAYANA"
          />
        )}

        {/* 3. Hanuman Hovering Overhead Carrying Mountain (Only during revival phase) */}
        {!showCards && (
          <StageSlot
            slot="aerial_traverse"
            preset="hanuman"
            pose="flying"
            action="lift_mountain"
            aerialProgress={0.5} // Centered in sky: x: 540, y: 530
          />
        )}

        {/* 4. Crowd Wave Reaction (18 warriors rising & cheering) */}
        {!showCards && (
          <CrowdWaveReaction progress={p} mode="reviving" totalUnits={18} />
        )}

        {/* 5. Final Verdict Dedicated Clean Cards (Zero Character Behind, High Contrast) */}
        {showCards && (
          <div
            style={{
              position: 'absolute',
              top: 360,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 940,
              zIndex: 70,
              display: 'flex',
              flexDirection: 'column',
              gap: 28,
            }}
          >
            {/* Card A: 1st Time - Entire Vanara Army */}
            <div
              style={{
                backgroundColor: 'rgba(9, 14, 25, 0.96)',
                borderRadius: 24,
                padding: '30px 36px',
                border: '3px solid #10B981',
                boxShadow: '0 25px 60px rgba(16, 185, 129, 0.4), 0 0 30px rgba(16, 185, 129, 0.2)',
              }}
            >
              <div
                style={{
                  display: 'inline-block',
                  backgroundColor: 'rgba(16, 185, 129, 0.2)',
                  color: '#34D399',
                  padding: '6px 16px',
                  borderRadius: 12,
                  fontSize: 18,
                  fontWeight: 900,
                  letterSpacing: 2,
                  textTransform: 'uppercase',
                }}
              >
                1ST MISSION • YUDDHA KANDA 74
              </div>
              <div
                style={{
                  color: '#FFFFFF',
                  fontSize: 40,
                  fontWeight: 900,
                  marginTop: 12,
                  letterSpacing: 1,
                }}
              >
                ALL 67 CRORE WARRIORS SAVED
              </div>
              <div
                style={{
                  color: '#CBD5E1',
                  fontSize: 22,
                  fontWeight: 600,
                  marginTop: 8,
                  lineHeight: 1.4,
                }}
              >
                Hanuman carried Dronagiri mountain. Its airborne aroma instantly revived Rama, Lakshman, and the whole army together!
              </div>
            </div>

            {/* Card B: 2nd Time - Lakshman */}
            <div
              style={{
                backgroundColor: 'rgba(9, 14, 25, 0.96)',
                borderRadius: 24,
                padding: '30px 36px',
                border: '3px solid #F59E0B',
                boxShadow: '0 25px 60px rgba(245, 158, 11, 0.4), 0 0 30px rgba(245, 158, 11, 0.2)',
              }}
            >
              <div
                style={{
                  display: 'inline-block',
                  backgroundColor: 'rgba(245, 158, 11, 0.2)',
                  color: '#FBBF24',
                  padding: '6px 16px',
                  borderRadius: 12,
                  fontSize: 18,
                  fontWeight: 900,
                  letterSpacing: 2,
                  textTransform: 'uppercase',
                }}
              >
                2ND MISSION • YUDDHA KANDA 101
              </div>
              <div
                style={{
                  color: '#FFFFFF',
                  fontSize: 40,
                  fontWeight: 900,
                  marginTop: 12,
                  letterSpacing: 1,
                }}
              >
                LAKSHMAN HEALED INDIVIDUALLY
              </div>
              <div
                style={{
                  color: '#CBD5E1',
                  fontSize: 22,
                  fontWeight: 600,
                  marginTop: 8,
                  lineHeight: 1.4,
                }}
              >
                Later in the war, Indrajit struck Lakshman with the deadly Shakti spear. That second mission was solely for him.
              </div>
            </div>
          </div>
        )}
      </CameraFocusPush>
    </BattlefieldLanka>
  );
};
