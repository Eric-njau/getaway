import React from 'react';
import { ThinkingOrb, OrbState, OrbSize, OrbTheme } from 'thinking-orbs';

interface LoadingOrbFallbackProps {
  message?: string;
  submessage?: string;
  state?: OrbState;
  size?: OrbSize;
  theme?: OrbTheme;
  fullScreen?: boolean;
}

export const LoadingOrbFallback: React.FC<LoadingOrbFallbackProps> = ({
  message = 'Loading Module...',
  submessage = 'Streaming optimized component bundle',
  state = 'working',
  size = 64,
  theme = 'dark',
  fullScreen = false,
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center transition-all animate-fade-in ${
        fullScreen
          ? 'fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md'
          : 'min-h-[420px] w-full py-16 px-4'
      }`}
    >
      <div className="relative flex flex-col items-center p-8 rounded-3xl bg-slate-900/90 border border-slate-800/80 shadow-2xl backdrop-blur-xl max-w-sm w-full mx-auto text-center">
        {/* Glowing atmospheric halo */}
        <div className="absolute -top-10 -left-10 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-teal-500/10 rounded-full blur-2xl pointer-events-none" />

        {/* Thinking Orb Component from github.com/jakubantalik/thinking-orbs */}
        <div className="relative mb-5 flex items-center justify-center">
          <ThinkingOrb
            state={state}
            size={size}
            theme={theme}
            aria-label={message}
          />
        </div>

        {/* Status text */}
        <h3 className="text-sm font-semibold text-slate-100 font-sans tracking-wide">
          {message}
        </h3>
        {submessage && (
          <p className="text-xs text-slate-400 mt-1 font-mono tracking-tight">
            {submessage}
          </p>
        )}

        {/* Pulse indicator */}
        <div className="mt-4 flex items-center space-x-2 text-[11px] text-slate-400 bg-slate-800/60 px-3 py-1 rounded-full border border-slate-700/50">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
          <span>Active Chunk Loader</span>
        </div>
      </div>
    </div>
  );
};
