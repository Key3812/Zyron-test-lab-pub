import React from 'react';

/**
 * Crisp geometric SVG ikonlar. Har bir asset o'z shakli bo'yicha diagnostik
 * ajraladi: kub, shar, rampi, g'uvoyli aravacha, prujina, zanjir, dvigatel,
 * maydon, o'g'irlov, mayatnik va gidravlik stsena.
 */

const paths = {
  box: (
    <>
      <path d="M12 3 21 8v8l-9 5-9-5V8l9-5Z" />
      <path d="m3 8 9 5 9-5M12 13v8" />
    </>
  ),
  sphere: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.8 12h16.4M12 3.5c2.5 2.5 3.8 5.6 3.8 8.5s-1.3 6-3.8 8.5c-2.5-2.5-3.8-5.6-3.8-8.5S9.5 6 12 3.5Z" />
    </>
  ),
  ramp: (
    <>
      <path d="m4 19 8-13 6 13H4Z" />
      <path d="M8 19h8M9.5 16.5h5M7 22h10" />
      <path d="m8 16 4-3 4 3" />
    </>
  ),
  cart: (
    <>
      <path d="M3 5h11v8H6a2 2 0 1 1-2-2V5Z" />
      <path d="M14 8h4l2 3v2h-6" />
      <circle cx="7.5" cy="18" r="2" />
      <circle cx="17" cy="18" r="2" />
      <path d="M6 13v3M18 13v3" />
    </>
  ),
  spring: (
    <>
      <path d="M4 5c2.5 0 2.5 3.5 5 3.5S9 5 11.5 5s2.5 3.5 5 3.5 2.5-3.5 5-3.5" />
      <path d="M4 12c2.5 0 2.5 3.5 5 3.5S9 12 11.5 12s2.5 3.5 5 3.5 2.5-3.5 5-3.5" />
      <path d="M9 3.5v3M15 17.5v3" />
    </>
  ),
  rope: (
    <>
      <path d="M12 3v9" />
      <path d="m8 12 4 5 4-5" />
      <rect x="9" y="15" width="6" height="6" rx="1" />
      <path d="M9 8h6" />
    </>
  ),
  engine: (
    <>
      <path d="M4 15h9l3-4v4h-3" />
      <path d="M16 11h3l2 3v3h-5" />
      <path d="M7 18v3M11 18v3M15 18v3" />
      <path d="M14 8c0-2 1-3 2-4 1 1 2 2 2 4" />
    </>
  ),
  field: (
    <>
      <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
      <path d="M12 22c0-2 1-3 3-4" />
    </>
  ),
  launcher: (
    <>
      <path d="M4 18h10l4-4-4-4H4v8Z" />
      <path d="m18 10 4-3v10l-4-3" />
      <path d="M8 18V7M12 18V7M16 18v-4" />
    </>
  ),
  pendulum: (
    <>
      <path d="M12 3v8" />
      <path d="m6 19 6-5 6 5" />
      <circle cx="12" cy="14" r="3" />
      <path d="M12 11V8" />
    </>
  ),
  hydraulic: (
    <>
      <rect x="3" y="14" width="18" height="4" rx="1" />
      <path d="M7 14V7h4v7M14 14V4h3v10" />
      <path d="M17 10h3M17 14h3" />
    </>
  ),
};

export default function AssetIcon({ name = 'box', className = 'w-4 h-4', ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      {paths[name] || paths.box}
    </svg>
  );
}
