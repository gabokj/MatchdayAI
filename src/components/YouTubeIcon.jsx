import React from 'react';

export default function YouTubeIcon({ size = 16 }) {
  const height = Math.round(size * 0.72);
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 24 17"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ flexShrink: 0, display: 'inline-block' }}
    >
      <path
        d="M23.5 2.66A3.01 3.01 0 0 0 21.38.53C19.5 0 12 0 12 0S4.5 0 2.62.53A3.01 3.01 0 0 0 .5 2.66 31.4 31.4 0 0 0 0 8.5a31.4 31.4 0 0 0 .5 5.84 3.01 3.01 0 0 0 2.12 2.13C4.5 17 12 17 12 17s7.5 0 9.38-.53a3.01 3.01 0 0 0 2.12-2.13A31.4 31.4 0 0 0 24 8.5a31.4 31.4 0 0 0-.5-5.84Z"
        fill="#FF0000"
      />
      <path d="M9.6 12.14 15.84 8.5 9.6 4.86v7.28Z" fill="#FFFFFF" />
    </svg>
  );
}
