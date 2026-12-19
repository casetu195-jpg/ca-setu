import React from 'react';

/**
 * Editorial studio-framed founder portrait preserving the exact original photograph
 * inside a subtle deep navy and blue architectural frame with clean visual depth.
 */
export default function FounderPortrait({ compact = false }) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-[#176B87]/35 bg-[#102A43] shadow-sm ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      {/* Subtle architectural grid & soft radial studio light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 24% 18%, rgba(23, 107, 135, 0.42), rgba(16, 42, 67, 0.94) 68%, #0B1F33 100%), linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 28px 28px, 28px 28px',
        }}
      />

      {/* Portrait frame preserving exact 1:1 original photo */}
      <div className="relative z-10 aspect-square w-full overflow-hidden rounded-lg bg-[#0B1F33] ring-1 ring-[#D6B25E]/40 shadow-md">
        <img
          src="/founder-mohit-pandey.jpg"
          alt="Mohit Pandey - Founder, CA Dwar"
          className="w-full h-full object-cover object-top"
        />
        {/* Gentle edge depth vignette keeping center portrait clean and sharp */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 shadow-[inset_0_0_24px_rgba(11,31,51,0.38)]"
        />
      </div>
    </div>
  );
}
