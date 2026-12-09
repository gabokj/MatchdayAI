import React from 'react';

export default function BolaLabLogo({ size = 30 }) {
  return (
    <img
      src="/mascot.png"
      alt="Matchday AI"
      width={size}
      height={Math.round(size * 0.88)}
      style={{ objectFit: 'contain', display: 'block' }}
      draggable="false"
    />
  );
}
