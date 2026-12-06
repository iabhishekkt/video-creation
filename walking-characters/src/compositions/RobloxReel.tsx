import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, Audio, staticFile, Sequence } from 'remotion';
import WalkingCharactersScene from '../WalkingCharactersScene';
import { CameraShots, interpolateShots } from '../constants/cameraShots';
import { JungleWalkProps, getSpeakerAtFrame, getCurrentText, getCameraShot } from '../utils/metadataCalculator';
import { defaultSceneConfig } from '../data/sceneConfig';

export const RobloxReel: React.FC<JungleWalkProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const sceneConfig = props.sceneConfig || defaultSceneConfig;
  const currentSpeaker = getSpeakerAtFrame(frame, sceneConfig.conversation);
  const currentText = getCurrentText(frame, sceneConfig.conversation);
  const shotName = getCameraShot(frame, sceneConfig.cameraSequence);

  // Dynamic Camera with smooth shot transitions
  const getCurrentShot = () => {
    const current = sceneConfig.cameraSequence.find(seq => frame >= seq.start && frame < seq.end);
    if (!current) return CameraShots.closeUp;

    const shot = CameraShots[current.shotName] || CameraShots.closeUp;
    const progress = (frame - current.start) / Math.max(1, (current.end - current.start));

    if (progress < 0.12) {
      const currentIndex = sceneConfig.cameraSequence.findIndex(s => s === current);
      const prevIndex = currentIndex - 1;
      if (prevIndex >= 0) {
        const prevShot = CameraShots[sceneConfig.cameraSequence[prevIndex].shotName] || CameraShots.closeUp;
        const transitionProgress = spring({
          frame: frame - current.start,
          fps,
          config: { damping: 200, stiffness: 100, mass: 0.5 }
        });
        return interpolateShots(prevShot, shot, transitionProgress);
      }
    }
    return shot;
  };

  const currentShot = getCurrentShot();

  // Find active conversation segment for spring-loaded word pop
  const currentSegment = sceneConfig.conversation.find(
    seg => frame >= seg.start && frame < seg.end
  );

  const segmentProgress = currentSegment
    ? spring({
        frame: frame - currentSegment.start,
        fps,
        config: { damping: 15, stiffness: 150 }
      })
    : 1;

  // Chest counter calculation (ticking down over video length)
  const totalDuration = sceneConfig.conversation.length > 0
    ? sceneConfig.conversation[sceneConfig.conversation.length - 1].end
    : 900;

  const countdownRatio = Math.max(0, 1 - frame / (totalDuration * 0.85));
  const currentStepCount = Math.floor(countdownRatio * 1000000);

  const isLowSteps = countdownRatio < 0.2;
  const hudColor = countdownRatio === 0 ? '#ef4444' : isLowSteps ? '#f59e0b' : '#06b6d4';

  return (
    <div style={{
      width: '100%',
      height: '100%',
      position: 'relative',
      backgroundColor: '#000',
      overflow: 'hidden'
    }}>
      {/* 3D WebGL Roblox Scene */}
      <WalkingCharactersScene
        frame={frame}
        fps={fps}
        currentSpeaker={currentSpeaker}
        cameraShot={currentShot}
        character1Style={sceneConfig.characters?.character1}
        character2Style={sceneConfig.characters?.character2}
        environment={sceneConfig.environment || 'beach'}
        useRoblox={true}
      />

      {/* Top Cinematic Vignette */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '18%',
        background: 'linear-gradient(to bottom, rgba(0,0,0,0.85), transparent)',
        pointerEvents: 'none',
        zIndex: 10
      }} />

      {/* Bottom Cinematic Vignette */}
      <div style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: '25%',
        background: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent)',
        pointerEvents: 'none',
        zIndex: 10
      }} />

      {/* Viral Hologram HUD - Step Counter */}
      <div style={{
        position: 'absolute',
        top: '60px',
        left: '50%',
        transform: 'translateX(-50%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '12px 28px',
        background: 'rgba(15, 23, 42, 0.75)',
        backdropFilter: 'blur(10px)',
        border: `2px solid ${hudColor}`,
        borderRadius: '16px',
        boxShadow: `0 0 25px ${hudColor}66`,
        zIndex: 50
      }}>
        <div style={{
          color: '#94a3b8',
          fontSize: '22px',
          fontFamily: 'Impact, Arial Black, sans-serif',
          letterSpacing: '2px',
          textTransform: 'uppercase'
        }}>
          STEPS REMAINING
        </div>
        <div style={{
          color: hudColor,
          fontSize: '44px',
          fontFamily: 'Impact, Arial Black, sans-serif',
          letterSpacing: '3px',
          marginTop: '4px'
        }}>
          {currentStepCount.toLocaleString()}
        </div>
      </div>

      {/* Kinetic Viral Center Subtitles (CapCut Style) */}
      {currentText && (
        <div style={{
          position: 'absolute',
          bottom: '220px',
          left: '50%',
          transform: `translateX(-50%) scale(${0.9 + 0.1 * segmentProgress})`,
          width: '85%',
          textAlign: 'center',
          zIndex: 100
        }}>
          <span style={{
            display: 'inline-block',
            fontSize: '52px',
            lineHeight: 1.25,
            fontFamily: 'Impact, "Montserrat Black", Arial Black, sans-serif',
            color: '#FFE600',
            textTransform: 'uppercase',
            WebkitTextStroke: '4px #000000',
            textShadow: '0 8px 24px rgba(0,0,0,0.9), 0 0 10px rgba(0,0,0,0.8)',
            letterSpacing: '1px'
          }}>
            {currentText}
          </span>
        </div>
      )}

      {/* Audio Sequences */}
      {sceneConfig.conversation.map((segment, index) => {
        if (segment.audioSrc) {
          return (
            <Sequence
              key={`audio-${index}`}
              from={segment.start}
              durationInFrames={segment.end - segment.start}
              layout="none"
            >
              <Audio src={staticFile(segment.audioSrc)} volume={1.0} />
            </Sequence>
          );
        }
        return null;
      })}
    </div>
  );
};
