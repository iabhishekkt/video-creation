import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, Audio, staticFile, Sequence } from 'remotion';
import { VectorCharacter } from '../components/vector/VectorCharacter';
import { TopHUD } from '../components/vector/TopHUD';
import { PhoneScreen } from '../components/vector/PhoneScreen';
import { RoomBackground } from '../components/vector/RoomBackground';

// Fast-paced 2-4 word karaoke subtitle chunks
const KARAOKE_CHUNKS = [
  // Shot 1: 0 - 90
  { text: "A MYSTERIOUS APP", start: 5, end: 42, highlight: "APP" },
  { text: "APPEARED ON ALEX'S PHONE", start: 42, end: 85, highlight: "PHONE" },

  // Shot 2: 90 - 240
  { text: "EVERY NIGHT AT MIDNIGHT,", start: 95, end: 145, highlight: "MIDNIGHT" },
  { text: "HIS MONEY DOUBLES AUTOMATICALLY.", start: 145, end: 235, highlight: "DOUBLES" },

  // Shot 3: 240 - 450
  { text: "DAY 11: ONE THOUSAND", start: 245, end: 310, highlight: "DAY 11" },
  { text: "TWENTY-FOUR EUROS.", start: 310, end: 375, highlight: "EUROS" },
  { text: "HE WAS GOING TO RETIRE.", start: 375, end: 440, highlight: "RETIRE" },

  // Shot 4: 450 - 660 (The Crisis)
  { text: "THEN SAM CALLED CRYING:", start: 455, end: 515, highlight: "CRYING" },
  { text: "'ALEX, THE LANDLORD CHANGED THE LOCKS!'", start: 515, end: 585, highlight: "LOCKS" },
  { text: "'WE GET EVICTED TONIGHT!'", start: 585, end: 650, highlight: "EVICTED" },

  // Shot 5: 660 - 870
  { text: "MIA GLARED: 'SEND IT RIGHT NOW!'", start: 665, end: 740, highlight: "SEND IT" },
  { text: "BUT WITHDRAWING A CENT", start: 740, end: 800, highlight: "A CENT" },
  { text: "STOPS THE DOUBLING FOREVER.", start: 800, end: 860, highlight: "FOREVER" },

  // Shot 6: 870 - 1080
  { text: "HE LOOKS AT HIS FUTURE...", start: 875, end: 940, highlight: "FUTURE" },
  { text: "AND PRESSES SEND.", start: 940, end: 1070, highlight: "SEND" },

  // Shot 7: 1080 - 1290 (Twist)
  { text: "HIS BALANCE DROPS TO €224.", start: 1085, end: 1150, highlight: "€224" },
  { text: "THEN THE APP FLASHED GOLD:", start: 1150, end: 1215, highlight: "GOLD" },
  { text: "'COMPASSION MULTIPLIER UNLOCKED: 10X!'", start: 1215, end: 1285, highlight: "10X" },
];

export const DilemmaReel: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Dynamic Camera shake on crisis & impact moments
  const isShaking = (frame >= 450 && frame < 490) || (frame >= 975 && frame < 1005);
  const shakeX = isShaking ? Math.sin(frame * 2.2) * 12 : 0;
  const shakeY = isShaking ? Math.cos(frame * 1.8) * 9 : 0;

  // Determine current shot
  const shot = 
    frame < 90 ? 1 :
    frame < 240 ? 2 :
    frame < 450 ? 3 :
    frame < 660 ? 4 :
    frame < 870 ? 5 :
    frame < 1080 ? 6 : 7;

  // Slow Cinematic Push-in zoom per shot
  const shotStart = 
    shot === 1 ? 0 :
    shot === 2 ? 90 :
    shot === 3 ? 240 :
    shot === 4 ? 450 :
    shot === 5 ? 660 :
    shot === 6 ? 870 : 1080;
  const shotProgress = (frame - shotStart) / 210;
  const slowZoom = 1.0 + Math.min(0.06, shotProgress * 0.06);

  // Dynamic Balance calculation
  const balance = 
    shot === 1 ? 1 :
    shot === 2 ? Math.min(512, Math.floor(Math.pow(2, interpolate(frame, [90, 240], [0, 9], { extrapolateRight: 'clamp' })))) :
    shot <= 5 ? 1024 :
    shot === 6 ? (frame < 980 ? 1024 : 224) :
    2240; // 10x multiplier unlocked!

  const isCrisis = shot === 4 || shot === 5;
  const isGolden = shot === 7;
  const isSent = (shot === 6 && frame >= 980) || shot === 7;

  // Active fast-paced subtitle chunk
  const currentChunk = KARAOKE_CHUNKS.find(c => frame >= c.start && frame < c.end);

  const chunkSpring = currentChunk
    ? spring({
        frame: frame - currentChunk.start,
        fps,
        config: { damping: 12, stiffness: 220 },
      })
    : 1;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        backgroundColor: '#000',
        overflow: 'hidden',
        transform: `translate(${shakeX}px, ${shakeY}px) scale(${slowZoom})`,
        transformOrigin: '50% 60%',
      }}
    >
      {/* 1. Styled Vector Room Background with Ambient Lamp */}
      <RoomBackground mood={isCrisis ? 'alarm' : isGolden ? 'golden' : 'dark'} />

      {/* 2. Top HUD Bar */}
      <TopHUD
        balance={balance}
        day={shot <= 2 ? 4 : shot <= 6 ? 11 : 12}
        multiplierText={isGolden ? '10x UNLOCKED' : 'x2 TOMORROW'}
        statusText={isCrisis ? 'ALERT' : isGolden ? 'SUCCESS' : 'ACTIVE'}
        isCrisis={isCrisis}
      />

      {/* 3. SCENE CONTENT PER SHOT */}

      {/* SHOT 1: Alex in room discovering app */}
      {shot === 1 && (
        <div
          style={{
            position: 'absolute',
            bottom: '-2%',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 10,
          }}
        >
          <VectorCharacter preset="alex" emotion="neutral" isSpeaking={frame < 60} scale={1.7} />
        </div>
      )}

      {/* SHOT 2: Phone Screen in focus doubling money (with blurred Alex behind) */}
      {shot === 2 && (
        <>
          <div
            style={{
              position: 'absolute',
              bottom: '-10%',
              left: '50%',
              transform: 'translateX(-50%)',
              filter: 'blur(10px) brightness(0.6)',
              zIndex: 5,
            }}
          >
            <VectorCharacter preset="alex" emotion="smug" scale={1.6} />
          </div>
          <div
            style={{
              position: 'absolute',
              top: '52%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 20,
            }}
          >
            <PhoneScreen balance={balance} transferAmount={800} isSent={false} scale={1.12} />
          </div>
        </>
      )}

      {/* SHOT 3: Alex smug & Mia watching (Prominent 2-Shot) */}
      {shot === 3 && (
        <div
          style={{
            position: 'absolute',
            bottom: '-4%',
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'space-around',
            alignItems: 'flex-end',
            padding: '0 10px',
            zIndex: 10,
          }}
        >
          <VectorCharacter preset="alex" emotion="smug" isSpeaking={frame < 340} scale={1.55} />
          <VectorCharacter preset="mia" emotion="neutral" isSpeaking={false} scale={1.55} flipX={true} />
        </div>
      )}

      {/* SHOT 4: Sam crying in panic (The Crisis) */}
      {shot === 4 && (
        <div
          style={{
            position: 'absolute',
            bottom: '-3%',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 15,
          }}
        >
          <VectorCharacter preset="sam" emotion="crying" isSpeaking={true} scale={1.8} />

          {/* Alert Card Overlay */}
          <div
            style={{
              position: 'absolute',
              top: '-55px',
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'linear-gradient(90deg, #E11D48, #BE123C)',
              color: '#FFFFFF',
              fontFamily: 'Impact, Arial Black, sans-serif',
              fontSize: '32px',
              padding: '12px 30px',
              borderRadius: '16px',
              letterSpacing: '1.5px',
              boxShadow: '0 0 35px rgba(225, 29, 72, 0.9)',
              whiteSpace: 'nowrap',
            }}
          >
            RENT DUE: OR FAMILY IS OUT
          </div>
        </div>
      )}

      {/* SHOT 5: Angry Mia Confrontation (Dramatic Split) */}
      {shot === 5 && (
        <div
          style={{
            position: 'absolute',
            bottom: '-4%',
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'space-around',
            alignItems: 'flex-end',
            padding: '0 15px',
            zIndex: 10,
          }}
        >
          <VectorCharacter preset="alex" emotion="shocked" isSpeaking={false} scale={1.55} />
          <VectorCharacter preset="mia" emotion="angry" isSpeaking={true} scale={1.6} flipX={true} />
        </div>
      )}

      {/* SHOT 6: Phone screen transfer button press */}
      {shot === 6 && (
        <>
          <div
            style={{
              position: 'absolute',
              bottom: '-10%',
              left: '50%',
              transform: 'translateX(-50%)',
              filter: 'blur(10px) brightness(0.6)',
              zIndex: 5,
            }}
          >
            <VectorCharacter preset="alex" emotion="shocked" scale={1.6} />
          </div>
          <div
            style={{
              position: 'absolute',
              top: '52%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 20,
            }}
          >
            <PhoneScreen balance={balance} transferAmount={800} isSent={isSent} scale={1.12} />
          </div>
        </>
      )}

      {/* SHOT 7: Golden Multiplier Twist! Happy Faces */}
      {shot === 7 && (
        <div
          style={{
            position: 'absolute',
            bottom: '-4%',
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'flex-end',
            gap: '12px',
            zIndex: 10,
          }}
        >
          <VectorCharacter preset="alex" emotion="happy" scale={1.42} />
          <VectorCharacter preset="sam" emotion="happy" scale={1.38} />
          <VectorCharacter preset="mia" emotion="happy" scale={1.42} flipX={true} />

          {/* Golden Badge Banner */}
          <div
            style={{
              position: 'absolute',
              top: '-75px',
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'linear-gradient(90deg, #F59E0B, #FBBF24, #F59E0B)',
              color: '#000000',
              fontFamily: 'Impact, Arial Black, sans-serif',
              fontSize: '36px',
              padding: '14px 40px',
              borderRadius: '22px',
              letterSpacing: '2px',
              boxShadow: '0 0 50px rgba(245, 158, 11, 0.95)',
              whiteSpace: 'nowrap',
            }}
          >
            ★ 10X MULTIPLIER UNLOCKED ★
          </div>
        </div>
      )}

      {/* 4. Top & Bottom Cinematic Edge Vignettes */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '14%',
          background: 'linear-gradient(to bottom, rgba(0,0,0,0.85), transparent)',
          pointerEvents: 'none',
          zIndex: 40,
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: '24%',
          background: 'linear-gradient(to top, rgba(0,0,0,0.92), transparent)',
          pointerEvents: 'none',
          zIndex: 40,
        }}
      />

      {/* 5. Center-Bottom Kinetic Karaoke Subtitles (TikTok / CapCut Style) */}
      {currentChunk && (
        <div
          style={{
            position: 'absolute',
            bottom: '120px',
            left: '50%',
            transform: `translateX(-50%) scale(${0.9 + 0.1 * chunkSpring})`,
            width: '90%',
            textAlign: 'center',
            zIndex: 100,
          }}
        >
          <span
            style={{
              display: 'inline-block',
              fontSize: '54px',
              lineHeight: 1.25,
              fontFamily: 'Impact, "Montserrat Black", Arial Black, sans-serif',
              color: '#FFFFFF',
              textTransform: 'uppercase',
              WebkitTextStroke: '4px #000000',
              textShadow: '0 8px 25px rgba(0,0,0,0.95), 0 0 12px rgba(0,0,0,0.9)',
              letterSpacing: '1px',
            }}
          >
            {currentChunk.text.split(' ').map((word, idx) => {
              const isHL = currentChunk.highlight && word.includes(currentChunk.highlight);
              return (
                <span
                  key={idx}
                  style={{
                    color: isHL ? '#FFE600' : '#FFFFFF',
                    marginRight: '12px',
                    display: 'inline-block',
                  }}
                >
                  {word}
                </span>
              );
            })}
          </span>
        </div>
      )}

      {/* 6. Background Tension Audio */}
      <Audio src={staticFile('audio/dilemma/suspense_drone.mp3')} volume={0.35} />

      {/* 7. Sound Effects (SFX) Track Sequences */}
      <Sequence from={120} durationInFrames={30}>
        <Audio src={staticFile('audio/dilemma/ding.mp3')} volume={0.7} />
      </Sequence>
      <Sequence from={160} durationInFrames={30}>
        <Audio src={staticFile('audio/dilemma/ding.mp3')} volume={0.8} />
      </Sequence>
      <Sequence from={200} durationInFrames={30}>
        <Audio src={staticFile('audio/dilemma/ding.mp3')} volume={0.9} />
      </Sequence>
      <Sequence from={450} durationInFrames={30}>
        <Audio src={staticFile('audio/dilemma/buzz.mp3')} volume={0.9} />
      </Sequence>
      <Sequence from={980} durationInFrames={20}>
        <Audio src={staticFile('audio/dilemma/click.mp3')} volume={1.0} />
      </Sequence>
      <Sequence from={1080} durationInFrames={60}>
        <Audio src={staticFile('audio/dilemma/golden_boom.mp3')} volume={1.0} />
      </Sequence>

      {/* 8. Dialogue Speech Audio Sequences per Shot */}
      <Sequence from={0} durationInFrames={90}>
        <Audio src={staticFile('audio/dilemma/shot1.mp3')} volume={1.0} />
      </Sequence>
      <Sequence from={90} durationInFrames={150}>
        <Audio src={staticFile('audio/dilemma/shot2.mp3')} volume={1.0} />
      </Sequence>
      <Sequence from={240} durationInFrames={210}>
        <Audio src={staticFile('audio/dilemma/shot3.mp3')} volume={1.0} />
      </Sequence>
      <Sequence from={450} durationInFrames={210}>
        <Audio src={staticFile('audio/dilemma/shot4.mp3')} volume={1.0} />
      </Sequence>
      <Sequence from={660} durationInFrames={210}>
        <Audio src={staticFile('audio/dilemma/shot5.mp3')} volume={1.0} />
      </Sequence>
      <Sequence from={870} durationInFrames={210}>
        <Audio src={staticFile('audio/dilemma/shot6.mp3')} volume={1.0} />
      </Sequence>
      <Sequence from={1080} durationInFrames={210}>
        <Audio src={staticFile('audio/dilemma/shot7.mp3')} volume={1.0} />
      </Sequence>
    </div>
  );
};
