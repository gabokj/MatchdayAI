import React, { useState, useEffect, useRef } from 'react';

const CHEER_MESSAGES = [
  'Bora criar algo épico! ⚽',
  'Pronto pra Copa 2027! ✨',
  'Manda a boa de hoje!',
  'Partiu animar a bancada!',
  'Ideia nova saindo do forno!',
];

export default function Orb3D({
  size = 'lg',
  animated = true,
  thinking = false,
  attentive = false,
  interactive = false,
}) {
  const containerRef = useRef(null);
  const [hovered, setHovered] = useState(false);
  const [excited, setExcited] = useState(false);
  const [bubbleText, setBubbleText] = useState('');
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const cheerIdxRef = useRef(0);
  const bubbleTimerRef = useRef(null);

  // Subtle cursor eye-tracking on the large Home mascot
  useEffect(() => {
    if (!interactive || !animated) {
      setGaze({ x: 0, y: 0 });
      return;
    }

    const handleMove = (e) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (e.clientX - cx) / 260;
      const dy = (e.clientY - cy) / 260;
      const clamp = (v) => Math.max(-1, Math.min(1, v));
      setGaze({ x: clamp(dx) * 4.5, y: clamp(dy) * 3.5 });
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, [interactive, animated]);

  useEffect(() => {
    return () => {
      if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    };
  }, []);

  const handleClick = () => {
    if (!interactive) return;
    setExcited(true);
    const msg = CHEER_MESSAGES[cheerIdxRef.current % CHEER_MESSAGES.length];
    cheerIdxRef.current += 1;
    setBubbleText(msg);

    if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = setTimeout(() => {
      setExcited(false);
      setBubbleText('');
    }, 2200);
  };

  const isHappy = hovered || excited;
  const eyeOffsetX = thinking ? 0 : gaze.x;
  const eyeOffsetY = thinking ? -1.5 : attentive ? 4.5 : gaze.y;

  const classes = [
    'orb-container',
    `orb-${size}`,
    animated ? 'orb-animated' : '',
    thinking ? 'mascot-thinking' : '',
    isHappy ? 'mascot-happy' : '',
    excited ? 'mascot-excited' : '',
    interactive ? 'mascot-interactive' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={containerRef}
      className={classes}
      onMouseEnter={() => interactive && setHovered(true)}
      onMouseLeave={() => interactive && setHovered(false)}
      onClick={handleClick}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? 'Mascote Matchday AI — clique para interagir' : undefined}
      aria-hidden={interactive ? undefined : 'true'}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleClick();
              }
            }
          : undefined
      }
    >
      {bubbleText && (
        <div className="mascot-speech-bubble" role="status">
          {bubbleText}
        </div>
      )}

      <div className="orb-halo" />

      {/* Sparkles on hover/click/thinking */}
      {(isHappy || thinking) && size !== 'sm' && (
        <div className="mascot-sparkles" aria-hidden="true">
          <span className="mascot-sparkle sp-1" />
          <span className="mascot-sparkle sp-2" />
          <span className="mascot-sparkle sp-3" />
        </div>
      )}

      <div className="mascot-stage">
        <img
          src={size === 'sm' ? '/mascot.png' : '/mascot-base.png'}
          alt=""
          className="mascot-img"
          draggable="false"
        />

        {/* Animated charismatic eyes overlay (aligned pixel-perfectly to 282x225 mascot-base.png) */}
        {size !== 'sm' && (
          <svg
            className="mascot-eyes-svg"
            viewBox="0 0 282 225"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <g
              className="mascot-eyes-gaze"
              style={{
                transform: `translate(${eyeOffsetX}px, ${eyeOffsetY}px)`,
              }}
            >
              {isHappy ? (
                /* Happy squinting crescent eyes (^ ^) */
                <g className="mascot-eyes-happy-group">
                  <path
                    d="M155 100 Q168 74 186 92"
                    stroke="#FFFFFF"
                    strokeWidth="12"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M214 82 Q226 57 242 74"
                    stroke="#FFFFFF"
                    strokeWidth="11.5"
                    strokeLinecap="round"
                    fill="none"
                  />
                </g>
              ) : (
                /* Classic charismatic pill eyes with organic blinking */
                <g className={animated ? 'mascot-eyes-blink' : ''}>
                  <rect
                    x="154"
                    y="67"
                    width="32"
                    height="53"
                    rx="16"
                    fill="#FFFFFF"
                    transform="rotate(-21 170 93.5)"
                  />
                  <rect
                    x="212"
                    y="50"
                    width="29"
                    height="52"
                    rx="14.5"
                    fill="#FFFFFF"
                    transform="rotate(-21 226.5 76)"
                  />
                </g>
              )}
            </g>
          </svg>
        )}
      </div>

      {size !== 'sm' && <div className="mascot-ground-shadow" aria-hidden="true" />}
    </div>
  );
}
