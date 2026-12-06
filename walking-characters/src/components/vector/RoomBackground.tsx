import React from 'react';

interface RoomBackgroundProps {
  mood?: 'dark' | 'alarm' | 'golden';
}

export const RoomBackground: React.FC<RoomBackgroundProps> = ({ mood = 'dark' }) => {
  const blindColor = mood === 'alarm' ? '#EF4444' : mood === 'golden' ? '#F59E0B' : '#E11D48';
  const ambientLight = mood === 'alarm' ? 'rgba(239, 68, 68, 0.35)' : mood === 'golden' ? 'rgba(245, 158, 11, 0.35)' : 'rgba(225, 29, 72, 0.2)';
  const glowGradient = mood === 'alarm' ? 'radial-gradient(circle at 75% 35%, rgba(239, 68, 68, 0.4) 0%, transparent 60%)' :
                       mood === 'golden' ? 'radial-gradient(circle at 50% 40%, rgba(245, 158, 11, 0.45) 0%, transparent 70%)' :
                       'radial-gradient(circle at 75% 35%, rgba(225, 29, 72, 0.25) 0%, transparent 60%)';

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        background: 'linear-gradient(180deg, #06090F 0%, #0F172A 60%, #080C14 100%)',
        overflow: 'hidden',
        zIndex: 1,
      }}
    >
      {/* 1. Atmospheric Colored Room Light Spill */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: glowGradient,
          pointerEvents: 'none',
        }}
      />

      {/* 2. Background Window with Glowing Venetian Blinds (Right Side) */}
      <div
        style={{
          position: 'absolute',
          top: '16%',
          right: '8%',
          width: '42%',
          height: '46%',
          background: '#020617',
          border: '12px solid #1E293B',
          borderRadius: '16px',
          overflow: 'hidden',
          boxShadow: `0 0 70px ${ambientLight}, inset 0 0 25px rgba(0,0,0,0.85)`,
        }}
      >
        {/* Blinds horizontal slats */}
        {Array.from({ length: 17 }).map((_, i) => (
          <div
            key={i}
            style={{
              width: '100%',
              height: '4.8%',
              background: blindColor,
              marginBottom: '1.2%',
              opacity: 0.92 - (i * 0.02),
              boxShadow: `0 0 16px ${blindColor}`,
            }}
          />
        ))}
      </div>

      {/* 3. Door Frame (Left Side) */}
      <div
        style={{
          position: 'absolute',
          top: '18%',
          left: '6%',
          width: '32%',
          height: '76%',
          border: '12px solid #1E293B',
          borderBottom: 'none',
          background: '#0B0F19',
          boxShadow: 'inset 0 0 50px rgba(0, 0, 0, 0.9)',
        }}
      >
        {/* Door panel inner trim */}
        <div
          style={{
            margin: '22px 14px',
            height: '40%',
            border: '6px solid #182234',
            background: '#090D15',
          }}
        />
        <div
          style={{
            margin: '22px 14px',
            height: '46%',
            border: '6px solid #182234',
            background: '#090D15',
          }}
        />
      </div>

      {/* 4. Bedside Lamp on Nightstand (Left corner ambient lighting) */}
      <div
        style={{
          position: 'absolute',
          bottom: '22%',
          left: '12%',
          width: '90px',
          height: '140px',
          zIndex: 2,
        }}
      >
        {/* Lamp Shade with warm glow */}
        <div
          style={{
            width: '75px',
            height: '45px',
            background: mood === 'alarm' ? '#EF4444' : '#FDE047',
            borderRadius: '10px 10px 4px 4px',
            boxShadow: mood === 'alarm' ? '0 0 40px rgba(239, 68, 68, 0.7)' : '0 0 45px rgba(253, 224, 71, 0.65)',
            border: '3px solid #1E293B',
          }}
        />
        {/* Lamp Stand Stem */}
        <div
          style={{
            width: '8px',
            height: '55px',
            background: '#475569',
            margin: '0 auto',
          }}
        />
        {/* Lamp Base */}
        <div
          style={{
            width: '50px',
            height: '12px',
            background: '#334155',
            borderRadius: '6px',
            margin: '0 auto',
          }}
        />
      </div>

      {/* 5. Ambient Floor Baseboard Line */}
      <div
        style={{
          position: 'absolute',
          bottom: '24%',
          left: 0,
          right: 0,
          height: '12px',
          background: '#1E293B',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: '24%',
          background: 'linear-gradient(180deg, #0B0F17 0%, #03060A 100%)',
        }}
      />

      {/* 6. Spotlight Highlight on Characters */}
      <div
        style={{
          position: 'absolute',
          bottom: '10%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '750px',
          height: '400px',
          background: 'radial-gradient(ellipse at 50% 50%, rgba(255, 255, 255, 0.07) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      {/* 7. Golden Sparkle Star Particles (For Twist Ending) */}
      {mood === 'golden' && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'none' }}>
          {[
            { top: '25%', left: '20%', size: 14 },
            { top: '35%', left: '80%', size: 20 },
            { top: '50%', left: '15%', size: 16 },
            { top: '60%', left: '85%', size: 22 },
            { top: '20%', left: '60%', size: 18 },
          ].map((star, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                top: star.top,
                left: star.left,
                width: `${star.size}px`,
                height: `${star.size}px`,
                background: '#FDE047',
                clipPath: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
                boxShadow: '0 0 20px #F59E0B',
              }}
            />
          ))}
        </div>
      )}

      {/* 8. Cinematic Edge Vignette */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'radial-gradient(circle at 50% 50%, transparent 45%, rgba(0,0,0,0.85) 100%)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};
