import React from 'react';
import type { ThemeMode } from '../utils/theme';

interface AmbientGradientBackdropProps {
  theme: ThemeMode;
}

export const AmbientGradientBackdrop: React.FC<AmbientGradientBackdropProps> = ({
  theme,
}) => {
  const isDark = theme === 'dark';

  return (
    <div
      aria-hidden="true"
      data-testid="ambient-gradient-backdrop"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden no-print transition-colors duration-500"
      style={{ backgroundColor: isDark ? '#080B12' : '#F3F6FB' }}
    >
      {/* Top-left orb: Deep Blue (Dark) / Soft Sky Blue (Light) */}
      <div
        className="animate-orb-1 absolute -top-28 -left-24 h-[340px] w-[340px] sm:h-[540px] sm:w-[540px] rounded-full blur-[72px] md:blur-[125px] transition-colors duration-700"
        style={{
          background: isDark
            ? 'radial-gradient(circle at 40% 40%, rgba(37, 99, 235, 0.4), rgba(30, 64, 175, 0.16) 65%, transparent 100%)'
            : 'radial-gradient(circle at 40% 40%, rgba(125, 211, 252, 0.68), rgba(147, 197, 253, 0.28) 65%, transparent 100%)',
        }}
      />

      {/* Top-right orb: Indigo / Violet (Dark) / Soft Lavender (Light) */}
      <div
        className="animate-orb-2 absolute -top-16 -right-24 h-[360px] w-[360px] sm:h-[560px] sm:w-[560px] rounded-full blur-[76px] md:blur-[130px] transition-colors duration-700"
        style={{
          background: isDark
            ? 'radial-gradient(circle at 55% 45%, rgba(124, 58, 237, 0.35), rgba(79, 70, 229, 0.18) 65%, transparent 100%)'
            : 'radial-gradient(circle at 55% 45%, rgba(196, 181, 253, 0.64), rgba(221, 214, 254, 0.28) 65%, transparent 100%)',
        }}
      />

      {/* Bottom-left orb: Teal (Dark) / Soft Mint (Light) */}
      <div
        className="animate-orb-3 absolute -bottom-28 left-[6%] h-[320px] w-[360px] sm:h-[500px] sm:w-[580px] rounded-full blur-[76px] md:blur-[130px] transition-colors duration-700"
        style={{
          background: isDark
            ? 'radial-gradient(circle at 45% 55%, rgba(13, 148, 136, 0.32), rgba(15, 118, 110, 0.14) 65%, transparent 100%)'
            : 'radial-gradient(circle at 45% 55%, rgba(153, 246, 228, 0.62), rgba(167, 243, 208, 0.25) 65%, transparent 100%)',
        }}
      />

      {/* Center-right orb: Deep Indigo-Blue blend (Dark) / Soft Periwinkle (Light) */}
      <div
        className="animate-orb-4 hidden sm:block absolute bottom-[8%] right-[8%] h-[420px] w-[480px] rounded-full blur-[120px] transition-colors duration-700"
        style={{
          background: isDark
            ? 'radial-gradient(circle at 50% 50%, rgba(67, 56, 202, 0.24), rgba(15, 23, 42, 0.08) 70%, transparent 100%)'
            : 'radial-gradient(circle at 50% 50%, rgba(165, 180, 252, 0.42), rgba(191, 219, 254, 0.16) 70%, transparent 100%)',
        }}
      />
    </div>
  );
};
