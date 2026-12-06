import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, Audio, staticFile } from 'remotion';
import { ArticulatedCharacter } from '../components/vector/ArticulatedCharacter';
import { TopHUD } from '../components/vector/TopHUD';
import { PhoneScreen } from '../components/vector/PhoneScreen';
import { RoomBackground } from '../components/vector/RoomBackground';

// Fast-paced 1-to-3 word kinetic karaoke pop subtitles
const KINETIC_SUBTITLES = [
  // Shot 1: 0 - 90 (0.0s - 3.0s)
  { text: "A MYSTERIOUS", start: 5, end: 28, highlight: "MYSTERIOUS" },
  { text: "APP APPEARED", start: 28, end: 55, highlight: "APP" },
  { text: "ON ALEX'S PHONE", start: 55, end: 88, highlight: "PHONE" },

  // Shot 2: 90 - 240 (3.0s - 8.0s)
  { text: "EVERY NIGHT", start: 95, end: 135, highlight: "NIGHT" },
  { text: "AT MIDNIGHT,", start: 135, end: 175, highlight: "MIDNIGHT" },
  { text: "HIS MONEY DOUBLES", start: 175, end: 210, highlight: "DOUBLES" },
  { text: "AUTOMATICALLY.", start: 210, end: 238, highlight: "AUTOMATICALLY" },

  // Shot 3: 240 - 450 (8.0s - 15.0s)
  { text: "DAY 11:", start: 245, end: 285, highlight: "DAY 11" },
  { text: "€1,024 EUROS.", start: 285, end: 350, highlight: "€1,024" },
  { text: "JUST TWO WEEKS", start: 350, end: 395, highlight: "TWO WEEKS" },
  { text: "UNTIL RETIREMENT.", start: 395, end: 445, highlight: "RETIREMENT" },

  // Shot 4: 450 - 660 (15.0s - 22.0s) - THE CRISIS
  { text: "THEN SAM CALLED CRYING:", start: 455, end: 510, highlight: "CRYING" },
  { text: "'ALEX, THE LANDLORD", start: 510, end: 560, highlight: "LANDLORD" },
  { text: "CHANGED THE LOCKS!'", start: 560, end: 605, highlight: "LOCKS!" },
  { text: "'WE GET EVICTED TONIGHT!'", start: 605, end: 655, highlight: "EVICTED" },

  // Shot 5: 660 - 870 (22.0s - 29.0s) - MIA'S CONFRONTATION
  { text: "MIA GLARED:", start: 665, end: 710, highlight: "GLARED" },
  { text: "'SEND IT RIGHT NOW!'", start: 710, end: 770, highlight: "SEND IT" },
  { text: "BUT WITHDRAWING A CENT", start: 770, end: 820, highlight: "A CENT" },
  { text: "STOPS IT FOREVER.", start: 820, end: 865, highlight: "FOREVER" },

  // Shot 6: 870 - 1080 (29.0s - 36.0s) - THE DECISION
  { text: "HE LOOKS AT HIS FUTURE...", start: 875, end: 940, highlight: "FUTURE" },
  { text: "AND PRESSES SEND.", start: 940, end: 1075, highlight: "SEND" },

  // Shot 7: 1080 - 1290 (36.0s - 43.0s) - THE TWIST & MULTIPLIER
  { text: "BALANCE DROPS TO €224.", start: 1085, end: 1145, highlight: "€224" },
  { text: "THEN THE APP FLASHES GOLD:", start: 1145, end: 1210, highlight: "GOLD" },
  { text: "'COMPASSION MULTIPLIER: 10X!'", start: 1210, end: 1285, highlight: "10X!" },
];

export const DilemmaReelV4: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 1. Determine Current Shot
  const shot =
    frame < 90 ? 1 :
    frame < 240 ? 2 :
    frame < 450 ? 3 :
    frame < 660 ? 4 :
    frame < 870 ? 5 :
    frame < 1080 ? 6 : 7;

  const shotStart =
    shot === 1 ? 0 :
    shot === 2 ? 90 :
    shot === 3 ? 240 :
    shot === 4 ? 450 :
    shot === 5 ? 660 :
    shot === 6 ? 870 : 1080;

  const shotFrames =
    shot === 1 ? 90 :
    shot === 2 ? 150 :
    shot === 3 ? 210 :
    shot === 4 ? 210 :
    shot === 5 ? 210 :
    shot === 6 ? 210 : 210;

  const shotProgress = (frame - shotStart) / shotFrames;

  // 2. Smootherstep Easing: u³(u(6u-15)+10)
  const u = Math.min(1.0, Math.max(0.0, shotProgress));
  const smoothU = u * u * u * (u * (u * 6 - 15) + 10);

  // 3. Constant Cinematic Creep Push-In (0.2%/frame)
  const creepZoom = 1.0 + shotProgress * 0.055;

  // 4. Sign-Flipping Impact Kicks on Drama Beats
  // Kick 1: Eviction call impact at frame 450
  const isKick1 = frame >= 450 && frame < 485;
  const kick1Progress = (frame - 450) / 35;
  const kick1Damp = Math.exp(-kick1Progress * 4.2);
  const kick1X = isKick1 ? Math.sin((frame - 450) * 1.8) * 18 * kick1Damp : 0;
  const kick1Y = isKick1 ? Math.cos((frame - 450) * 1.5) * 12 * kick1Damp : 0;

  // Kick 2: Alex presses send at frame 975
  const isKick2 = frame >= 975 && frame < 1010;
  const kick2Progress = (frame - 975) / 35;
  const kick2Damp = Math.exp(-kick2Progress * 4.2);
  const kick2X = isKick2 ? Math.sin((frame - 975) * 2.1) * 22 * kick2Damp : 0;
  const kick2Y = isKick2 ? Math.cos((frame - 975) * 1.7) * 15 * kick2Damp : 0;

  const cameraShakeX = kick1X + kick2X;
  const cameraShakeY = kick1Y + kick2Y;

  // 5. Dutch Camera Roll Tilt for Tension
  const dutchTilt = 
    shot === 4 ? -3.5 :
    shot === 5 ? 3.0 :
    shot === 6 ? -1.8 : 0.0;

  // 6. Depth of Field (DoF) Optical Blur on Room Background
  // Close-up emotional shots have 7-10px bokeh blur; wide shots have 1-2px
  const dofBlur =
    shot === 4 || shot === 5 ? 9.0 :
    shot === 6 ? 7.5 :
    shot === 3 ? 5.0 : 2.0;

  // 7. Dynamic Balance Calculation
  const balance =
    shot === 1 ? 1 :
    shot === 2 ? Math.min(512, Math.floor(Math.pow(2, interpolate(frame, [90, 240], [0, 9], { extrapolateRight: 'clamp' })))) :
    shot <= 5 ? 1024 :
    shot === 6 ? (frame < 978 ? 1024 : 224) :
    2240; // 10x Compassion Multiplier

  const isCrisis = shot === 4 || shot === 5;
  const isGolden = shot === 7;
  const isSent = (shot === 6 && frame >= 978) || shot === 7;

  // 8. Dynamic Character Look Target & Emotions
  const alexEmotion =
    shot <= 2 ? 'neutral' :
    shot === 3 ? 'smug' :
    shot === 4 ? 'shocked' :
    shot === 5 ? 'shocked' :
    shot === 6 ? (frame < 978 ? 'shocked' : 'neutral') :
    'happy';

  // Alex eyes track the phone screen in lower center
  const alexLookTarget =
    shot === 4 ? { x: 0.4, y: -0.3 } :  // Look up at Sam's incoming call
    shot === 5 ? { x: -0.4, y: 0.1 } :  // Look over at Mia glaring
    { x: 0.1, y: 0.35 };                 // Look down at phone screen

  // 9. Active Kinetic Subtitle
  const currentSub = KINETIC_SUBTITLES.find(s => frame >= s.start && frame < s.end);
  const subSpring = currentSub
    ? spring({
        frame: frame - currentSub.start,
        fps,
        config: { damping: 11, stiffness: 240 },
      })
    : 1;

  // 10. Emissive Bloom & Color Temperature LUT Simulation
  const colorTempOverlay = 
    shot === 4 ? 'rgba(239, 68, 68, 0.12)' :    // Alarm crimson tint
    shot === 5 ? 'rgba(244, 63, 94, 0.10)' :    // Magenta tension
    shot === 7 ? 'rgba(245, 158, 11, 0.15)' :   // Warm honey gold
    'rgba(56, 189, 248, 0.05)';                 // Midnight cyan

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        backgroundColor: '#050811',
        overflow: 'hidden',
        transform: `translate(${cameraShakeX}px, ${cameraShakeY}px) rotate(${dutchTilt}deg) scale(${creepZoom})`,
        transformOrigin: 'center center',
      }}
    >
      {/* 3-STEM BROADCAST AUDIO MASTER (-14.5 LUFS) */}
      <Audio src={staticFile('audio/dilemma/dilemma_master_mix.mp3')} />

      {/* ============================================================== */}
      {/* PASS 2: ROOM BACKGROUND WITH THIN-LENS DEPTH-OF-FIELD (DoF)    */}
      {/* ============================================================== */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          filter: `blur(${dofBlur}px)`,
          transform: 'scale(1.04)', // Prevent blur edge artifacts
          zIndex: 1,
        }}
      >
        <RoomBackground mood={isCrisis ? 'alarm' : isGolden ? 'golden' : 'dark'} />
      </div>

      {/* ============================================================== */}
      {/* PASS 3: EMISSIVE LIGHT SPILL & VOLUMETRIC WINDOW BEAMS         */}
      {/* ============================================================== */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: '60%',
          height: '100%',
          background: isGolden
            ? 'linear-gradient(225deg, rgba(245, 158, 11, 0.35) 0%, transparent 75%)'
            : isCrisis
            ? 'linear-gradient(225deg, rgba(239, 68, 68, 0.30) 0%, transparent 75%)'
            : 'linear-gradient(225deg, rgba(225, 29, 72, 0.20) 0%, transparent 75%)',
          mixBlendMode: 'screen',
          pointerEvents: 'none',
          zIndex: 5,
        }}
      />

      {/* ============================================================== */}
      {/* TOP STATUS HUD (Glassmorphic)                                  */}
      {/* ============================================================== */}
      <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', zIndex: 50 }}>
        <TopHUD
          balance={balance}
          day={shot <= 2 ? 1 : 11}
          multiplierText={isGolden ? '10x MULTIPLIER UNLOCKED' : isCrisis ? 'DO NOT WITHDRAW' : 'x2 TOMORROW'}
          statusText={isGolden ? 'BONUS ACTIVE' : isCrisis ? 'DEADLINE ALERT' : 'AT MIDNIGHT'}
          isCrisis={isCrisis}
        />
      </div>

      {/* ============================================================== */}
      {/* FOREGROUND CHARACTERS (Articulated Rig with Decoupled Layers)   */}
      {/* ============================================================== */}
      <div
        style={{
          position: 'absolute',
          bottom: '2%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-end',
          zIndex: 20,
        }}
      >
        {/* SHOTS 1, 2, 3, 6, 7: Focus on Alex */}
        {(shot <= 3 || shot >= 6) && (
          <div
            style={{
              position: 'relative',
              transform: `scale(1.72) translateY(${shot >= 6 ? '15px' : '0px'})`,
              transformOrigin: 'bottom center',
              zIndex: 22,
            }}
          >
            <ArticulatedCharacter
              preset="alex"
              emotion={alexEmotion}
              isSpeaking={shot === 3}
              scale={1.0}
              lookTarget={alexLookTarget}
              handTapping={shot === 6 && frame >= 960 && frame < 990}
            />
          </div>
        )}

        {/* SHOT 4: SAM CRYING IN CRISIS (Eviction phone call) */}
        {shot === 4 && (
          <div
            style={{
              position: 'relative',
              transform: 'scale(1.82) translateY(20px)',
              transformOrigin: 'bottom center',
              zIndex: 25,
            }}
          >
            <ArticulatedCharacter
              preset="sam"
              emotion="crying"
              isSpeaking={true}
              scale={1.0}
              lookTarget={{ x: 0, y: -0.2 }}
            />
          </div>
        )}

        {/* SHOT 5: MIA GLARE & CONFRONTATION */}
        {shot === 5 && (
          <div
            style={{
              position: 'relative',
              transform: 'scale(1.82) translateY(18px)',
              transformOrigin: 'bottom center',
              zIndex: 25,
            }}
          >
            <ArticulatedCharacter
              preset="mia"
              emotion="angry"
              isSpeaking={true}
              scale={1.0}
              lookTarget={{ x: 0.35, y: 0.1 }}
            />
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* SMARTPHONE OVERLAY (Shots 1, 2, 6)                             */}
      {/* ============================================================== */}
      {(shot <= 2 || shot === 6) && (
        <div
          style={{
            position: 'absolute',
            bottom: shot === 6 ? '7%' : '11%',
            right: shot === 6 ? '9%' : '8%',
            transform: `scale(${shot === 6 ? 1.25 : 1.05}) rotate(${shot === 6 ? -3 : 2}deg)`,
            transformOrigin: 'bottom right',
            filter: 'drop-shadow(0 25px 50px rgba(0, 0, 0, 0.85))',
            zIndex: 35,
          }}
        >
          <PhoneScreen
            balance={balance}
            recipientName={shot === 6 ? 'Sam (Urgent Rent)' : 'Alex Savings'}
            isSent={isSent}
            transferAmount={800}
            showTapHand={false} // Hand is now integrated on Alex's articulated body!
          />
        </div>
      )}

      {/* ============================================================== */}
      {/* GOLDEN MULTIPLIER CELEBRATION PARTICLES (Shot 7 Payoff)        */}
      {/* ============================================================== */}
      {isGolden && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 40,
          }}
        >
          {Array.from({ length: 24 }).map((_, i) => {
            const angle = (i / 24) * Math.PI * 2;
            const dist = interpolate(frame - 1080, [0, 180], [40, 750 + (i % 5) * 80]);
            const pX = 540 + Math.cos(angle) * dist;
            const pY = 960 + Math.sin(angle) * dist;
            const pSize = 14 + (i % 4) * 8;
            const pOpacity = interpolate(frame - 1080, [0, 30, 150, 210], [0, 1, 0.9, 0]);
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: `${pX}px`,
                  top: `${pY}px`,
                  width: `${pSize}px`,
                  height: `${pSize}px`,
                  borderRadius: '50%',
                  background: '#FDE047',
                  boxShadow: '0 0 24px #F59E0B, 0 0 12px #FFFFFF',
                  opacity: pOpacity,
                }}
              />
            );
          })}
        </div>
      )}

      {/* ============================================================== */}
      {/* PASS 4: COLOR TEMPERATURE GRADE OVERLAY                        */}
      {/* ============================================================== */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundColor: colorTempOverlay,
          mixBlendMode: 'color',
          pointerEvents: 'none',
          zIndex: 42,
        }}
      />

      {/* ============================================================== */}
      {/* PASS 5: CINEMATIC VIGNETTE OVERLAY                             */}
      {/* ============================================================== */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: 'radial-gradient(circle at 50% 50%, transparent 55%, rgba(0, 0, 0, 0.85) 100%)',
          pointerEvents: 'none',
          zIndex: 45,
        }}
      />

      {/* ============================================================== */}
      {/* KINETIC KARAOKE SUBTITLES (High-Retention Single/Double Word)   */}
      {/* ============================================================== */}
      {currentSub && (
        <div
          style={{
            position: 'absolute',
            bottom: '21%',
            left: 0,
            width: '100%',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '0 40px',
            transform: `scale(${subSpring})`,
            transformOrigin: 'center center',
            zIndex: 60,
          }}
        >
          <div
            style={{
              background: 'rgba(0, 0, 0, 0.75)',
              backdropFilter: 'blur(8px)',
              padding: '16px 28px',
              borderRadius: '20px',
              border: '2px solid rgba(255, 255, 255, 0.15)',
              boxShadow: '0 12px 40px rgba(0, 0, 0, 0.9)',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '12px',
            }}
          >
            {currentSub.text.split(' ').map((word, wIdx) => {
              const isHighlight = currentSub.highlight && word.toUpperCase().includes(currentSub.highlight.toUpperCase());
              return (
                <span
                  key={wIdx}
                  style={{
                    fontFamily: 'Impact, "Arial Black", sans-serif',
                    fontSize: '48px',
                    fontWeight: 900,
                    letterSpacing: '2.5px',
                    textTransform: 'uppercase',
                    color: isHighlight ? '#FACC15' : '#FFFFFF',
                    WebkitTextStroke: '4px #000000',
                    paintOrder: 'stroke fill',
                    textShadow: '0 8px 24px rgba(0, 0, 0, 0.95), 0 0 18px rgba(250, 204, 21, 0.45)',
                  }}
                >
                  {word}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
