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
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden no-print"
      style={{ backgroundColor: isDark ? '#070B16' : '#ECF1FB' }}
    >
      {/* Top-left orb: Sapphire Blue (Dark) / Sky Blue (Light) */}
      <div
        className="animate-orb-1 absolute -top-24 -left-16 h-[420px] w-[420px] sm:h-[640px] sm:w-[640px] rounded-full blur-3xl"
        style={{
          background: isDark
            ? 'radial-gradient(circle at 44% 44%, rgba(37, 99, 235, 0.56) 0%, rgba(29, 78, 216, 0.28) 46%, transparent 74%)'
            : 'radial-gradient(circle at 44% 44%, rgba(96, 165, 250, 0.62) 0%, rgba(147, 197, 253, 0.34) 48%, transparent 74%)',
        }}
      />

      {/* Top-right orb: Indigo / Violet (Dark) / Soft Lavender (Light) */}
      <div
        className="animate-orb-2 absolute -top-12 right-[-6%] h-[420px] w-[420px] sm:h-[660px] sm:w-[660px] rounded-full blur-3xl"
        style={{
          background: isDark
            ? 'radial-gradient(circle at 54% 44%, rgba(124, 58, 237, 0.50) 0%, rgba(79, 70, 229, 0.26) 48%, transparent 74%)'
            : 'radial-gradient(circle at 54% 44%, rgba(167, 139, 250, 0.56) 0%, rgba(221, 214, 254, 0.32) 48%, transparent 74%)',
        }}
      />

      {/* Mid-canvas ambient orb: Royal Indigo-Blue (Dark) / Periwinkle (Light) so center glass panels catch luminous color */}
      <div
        className="animate-orb-4 absolute top-[24%] left-[22%] h-[360px] w-[420px] sm:h-[560px] sm:w-[680px] rounded-full blur-3xl"
        style={{
          background: isDark
            ? 'radial-gradient(circle at 50% 50%, rgba(59, 130, 246, 0.34) 0%, rgba(79, 70, 229, 0.18) 50%, transparent 76%)'
            : 'radial-gradient(circle at 50% 50%, rgba(129, 140, 248, 0.38) 0%, rgba(191, 219, 254, 0.22) 52%, transparent 76%)',
        }}
      />

      {/* Lower-left / bottom-right orb: Deep Teal (Dark) / Soft Mint (Light) */}
      <div
        className="animate-orb-3 absolute -bottom-24 left-[10%] sm:left-[18%] h-[380px] w-[420px] sm:h-[580px] sm:w-[680px] rounded-full blur-3xl"
        style={{
          background: isDark
            ? 'radial-gradient(circle at 48% 54%, rgba(20, 184, 166, 0.42) 0%, rgba(13, 148, 136, 0.20) 48%, transparent 74%)'
            : 'radial-gradient(circle at 48% 54%, rgba(94, 234, 212, 0.54) 0%, rgba(167, 243, 208, 0.28) 50%, transparent 74%)',
        }}
      />
    </div>
  );
};
