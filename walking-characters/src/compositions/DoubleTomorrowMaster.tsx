import React from 'react';
import {
  AbsoluteFill,
  Sequence,
  Audio,
  staticFile,
} from 'remotion';
import {
  TopHudBar,
  MinimalBeanCharacter,
  FullScreenMathSlide,
  FullScreenPhoneSlide,
  FullScreenChoiceSlide,
  BedroomBackground,
  DoorwayBackground,
} from '../components/viral/ViralStoryEngine';
import { DoubleTomorrowCaptions } from '../components/viral/DoubleTomorrowCaptions';
import timestampsData from '../data/double_tomorrow_timestamps.json';

export const DoubleTomorrowMaster: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#000000', overflow: 'hidden' }}>
      {/* ============================================================== */}
      {/* 0. AUDIO STEMS: MASTER NARRATION + TIMED MICRO-SFX (FIX 6)     */}
      {/* ============================================================== */}
      {/* A. Master Voiceover Narration */}
      <Audio src={staticFile('audio/double_tomorrow_narration.mp3')} volume={1.0} />

      {/* B. Frame 75 (00:02.5): iOS Notification Chime */}
      <Sequence from={75} durationInFrames={30}>
        <Audio src={staticFile('audio/sfx/notification_chime.wav')} volume={0.85} />
      </Sequence>

      {/* C. Frame 290 (00:09.7): Math Block Counter Stamp Slam */}
      <Sequence from={290} durationInFrames={30}>
        <Audio src={staticFile('audio/sfx/stamp_slam.wav')} volume={0.8} />
      </Sequence>

      {/* D. Frame 504 (00:16.8): 3-Knocks Door Sound */}
      <Sequence from={504} durationInFrames={40}>
        <Audio src={staticFile('audio/sfx/door_knock.wav')} volume={1.0} />
      </Sequence>

      {/* E. Frame 790 (00:26.3): Heavy Dilemma Impact Slam */}
      <Sequence from={790} durationInFrames={30}>
        <Audio src={staticFile('audio/sfx/stamp_slam.wav')} volume={0.7} />
      </Sequence>

      {/* F. Frames 790 - 1070 (00:26.3 - 00:35.7): Tension Heartbeat Drone */}
      <Sequence from={790} durationInFrames={280}>
        <Audio src={staticFile('audio/sfx/tension_heartbeat.wav')} volume={0.38} />
      </Sequence>

      {/* G. Frame 1070 (00:35.7): Decision Whoosh */}
      <Sequence from={1070} durationInFrames={30}>
        <Audio src={staticFile('audio/sfx/whoosh.wav')} volume={0.65} />
      </Sequence>

      {/* H. Frame 1082 (00:36.1): Option A Button Pop */}
      <Sequence from={1082} durationInFrames={20}>
        <Audio src={staticFile('audio/sfx/button_pop.wav')} volume={0.8} />
      </Sequence>

      {/* I. Frame 1112 (00:37.1): Option B Button Pop */}
      <Sequence from={1112} durationInFrames={20}>
        <Audio src={staticFile('audio/sfx/button_pop.wav')} volume={0.8} />
      </Sequence>

      {/* ============================================================== */}
      {/* SHOT 1 (Frames 0 - 74 | 0.0s - 2.5s): Hook - Bedroom Phone     */}
      {/* Fix 3: Bedroom depth + Character scaled 1.32x at bottom: 280   */}
      {/* ============================================================== */}
      <Sequence from={0} durationInFrames={74}>
        <AbsoluteFill>
          <BedroomBackground />
          <TopHudBar
            mode="double_tomorrow"
            col1Label="DAY 1"
            col1Val="9:00 AM"
            col2Label="BALANCE"
            col2Val="€1.00"
            col3Label="STREAK"
            col3Val="ACTIVE"
          />
          <div
            style={{
              position: 'absolute',
              bottom: 280,
              left: '50%',
              transform: 'translateX(-50%) scale(1.32)',
              transformOrigin: 'bottom center',
              zIndex: 10,
            }}
          >
            <MinimalBeanCharacter variant="alex_cap" expression="neutral" holdingPhone={true} />
          </div>
        </AbsoluteFill>
      </Sequence>

      {/* ============================================================== */}
      {/* SHOT 2 (Frames 74 - 195 | 2.5s - 6.5s): Phone Lockscreen       */}
      {/* Fix 4: Centered Smartphone Lockscreen Chassis with 09:00 Clock */}
      {/* ============================================================== */}
      <Sequence from={74} durationInFrames={121}>
        <FullScreenPhoneSlide
          title="DOUBLE TOMORROW • NOW"
          depositText="+ €1.00 deposited"
          subText="Your account doubles every day at 9:00 AM"
          iconBg="#EC4899"
          iconSymbol="×2"
        />
      </Sequence>

      {/* ============================================================== */}
      {/* SHOT 3 (Frames 195 - 290 | 6.5s - 9.7s): Bedroom - Day 1 & 2   */}
      {/* Fix 5: Split HUD sync so Day 1 is 195-234 and Day 2 is 234-290 */}
      {/* ============================================================== */}
      <Sequence from={195} durationInFrames={95}>
        <AbsoluteFill>
          <BedroomBackground />
          {/* Day 1: 195 to 234 ("Day 1, 1 euro") */}
          <Sequence from={0} durationInFrames={39}>
            <TopHudBar
              mode="double_tomorrow"
              col1Label="DAY 1"
              col1Val="9:00 AM"
              col2Label="BALANCE"
              col2Val="€1.00"
              col3Label="STREAK"
              col3Val="1 DAY"
              popBadge={{ text: '+€1', color: '#22C55E' }}
            />
          </Sequence>
          {/* Day 2: 234 to 290 ("Day 2, 2 euros") */}
          <Sequence from={39} durationInFrames={56}>
            <TopHudBar
              mode="double_tomorrow"
              col1Label="DAY 2"
              col1Val="9:00 AM"
              col2Label="BALANCE"
              col2Val="€2.00"
              col3Label="STREAK"
              col3Val="2 DAYS"
              popBadge={{ text: '+€2', color: '#22C55E' }}
            />
          </Sequence>
          <div
            style={{
              position: 'absolute',
              bottom: 280,
              left: '50%',
              transform: 'translateX(-50%) scale(1.32)',
              transformOrigin: 'bottom center',
              zIndex: 10,
            }}
          >
            <MinimalBeanCharacter variant="alex_cap" expression="neutral" holdingPhone={true} />
          </div>
        </AbsoluteFill>
      </Sequence>

      {/* ============================================================== */}
      {/* SHOT 4 (Frames 290 - 405 | 9.7s - 13.5s): Full-Screen Blocks   */}
      {/* ============================================================== */}
      <Sequence from={290} durationInFrames={115}>
        <FullScreenMathSlide
          mode="blocks"
          dayLabel="DAY 7"
          amountLabel="€128"
          stampText="NOT FUNNY YET"
        />
      </Sequence>

      {/* ============================================================== */}
      {/* SHOT 5 (Frames 405 - 500 | 13.5s - 16.7s): Bedroom - Day 11    */}
      {/* Fix 3: Bedroom depth + Character scaled 1.32x at bottom: 280   */}
      {/* ============================================================== */}
      <Sequence from={405} durationInFrames={95}>
        <AbsoluteFill>
          <BedroomBackground />
          <TopHudBar
            mode="double_tomorrow"
            col1Label="DAY 11"
            col1Val="9:00 AM"
            col2Label="BALANCE"
            col2Val="€1,024.00"
            col3Label="STREAK"
            col3Val="11 DAYS"
          />
          <div
            style={{
              position: 'absolute',
              bottom: 280,
              left: '50%',
              transform: 'translateX(-50%) scale(1.32)',
              transformOrigin: 'bottom center',
              zIndex: 10,
            }}
          >
            <MinimalBeanCharacter variant="alex_cap" expression="neutral" holdingPhone={true} />
          </div>
        </AbsoluteFill>
      </Sequence>

      {/* ============================================================== */}
      {/* SHOT 6 (Frames 500 - 605 | 16.7s - 20.2s): Knock - Sam Enters  */}
      {/* Fix 3: Warm Lit Doorway Background + Scaled Sam Character      */}
      {/* ============================================================== */}
      <Sequence from={500} durationInFrames={105}>
        <AbsoluteFill>
          <DoorwayBackground />
          <TopHudBar
            mode="double_tomorrow"
            col1Label="DAY 11"
            col1Val="11:45 PM"
            col2Label="BALANCE"
            col2Val="€1,024.00"
            col3Label="ALERT"
            col3Val="DOOR KNOCK"
          />
          <div
            style={{
              position: 'absolute',
              bottom: 280,
              left: '50%',
              transform: 'translateX(-50%) scale(1.32)',
              transformOrigin: 'bottom center',
              zIndex: 10,
            }}
          >
            <MinimalBeanCharacter
              variant="sam_spiky"
              expression="crying"
              badgeText="SAM"
              badgeSub="BEST FRIEND"
            />
          </div>
        </AbsoluteFill>
      </Sequence>

      {/* ============================================================== */}
      {/* SHOT 7 (Frames 605 - 790 | 20.2s - 26.3s): The €800 Dilemma   */}
      {/* Fix 3: Bedroom depth + Alex Worried with phone                 */}
      {/* ============================================================== */}
      <Sequence from={605} durationInFrames={185}>
        <AbsoluteFill>
          <BedroomBackground />
          <TopHudBar
            mode="double_tomorrow"
            col1Label="DAY 11"
            col1Val="11:50 PM"
            col2Label="NEEDS"
            col2Val="€800.00"
            col3Label="BALANCE"
            col3Val="€1,024.00"
          />
          <div
            style={{
              position: 'absolute',
              bottom: 280,
              left: '50%',
              transform: 'translateX(-50%) scale(1.32)',
              transformOrigin: 'bottom center',
              zIndex: 10,
            }}
          >
            <MinimalBeanCharacter variant="alex_cap" expression="worried" holdingPhone={true} />
          </div>
        </AbsoluteFill>
      </Sequence>

      {/* ============================================================== */}
      {/* SHOT 8 (Frames 790 - 1070 | 26.3s - 35.7s): Full-Screen Math   */}
      {/* Fix 1: Strictly resolves the math contradiction with bold red  */}
      {/* penalty box and matching Day 17 compounding €65,536 figure     */}
      {/* ============================================================== */}
      <Sequence from={790} durationInFrames={280}>
        <FullScreenMathSlide
          mode="comparison"
          leftTitle="HELP SAM"
          leftCalc="€1,024 − €800 = €224 left"
          leftPenalty="Withdrawal Penalty: Reset to €1.00 💀"
          rightTitle="WAIT 7 DAYS"
          rightCalc="€1,024 tonight"
          rightTomorrow="Tomorrow: €2,048"
          rightFuture="Day 17: €65,536"
        />
      </Sequence>

      {/* ============================================================== */}
      {/* SHOT 9 (Frames 1070 - 1200 | 35.7s - 40.0s): Ending Decision   */}
      {/* Fix 1 & 2: Staggered spring choice poll                        */}
      {/* ============================================================== */}
      <Sequence from={1070} durationInFrames={130}>
        <FullScreenChoiceSlide
          question="WHAT WOULD YOU DO?"
          optATitle="A: GIVE €800 TONIGHT"
          optASub="Save Sam's job, but reset your streak to €1 tomorrow"
          optBTitle="B: LIE & WAIT 7 DAYS"
          optBSub="Compound to €65,000 and buy him a whole new car"
          ctaText='COMMENT "A" OR "B" • MAJORITY DECIDES EPISODE 2'
        />
      </Sequence>

      {/* ============================================================== */}
      {/* KINETIC WHISPER CAPTIONS (PERSISTENT LOWER-THIRD SAFE ZONE)    */}
      {/* Fix 2: Bottom 100px safe zone, normalized words, max 6 words   */}
      {/* ============================================================== */}
      <DoubleTomorrowCaptions timestamps={timestampsData} />
    </AbsoluteFill>
  );
};
