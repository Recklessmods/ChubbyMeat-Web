export const designSystem = {
  colors: {
    primary: {
      gradient: 'from-rose-500 via-fuchsia-500 to-pink-500',
      gradientHover: 'from-rose-600 via-fuchsia-600 to-pink-600',
      light: 'rose-500',
      dark: 'rose-600',
    },
    accent: {
      cyan: 'cyan-400',
      emerald: 'emerald-400',
      amber: 'amber-400',
    },
    background: {
      base: 'bg-gradient-to-br from-slate-950/50 via-slate-900/50 to-slate-950/50',
      light: 'from-white/5 to-white/10',
      dark: 'from-slate-900 to-slate-800',
    },
    border: 'white/10',
    borderLight: 'white/20',
    text: {
      primary: 'text-white',
      secondary: 'text-slate-300',
      tertiary: 'text-slate-400',
      muted: 'text-slate-500',
    },
  },
  spacing: {
    xs: 'p-2',
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-6',
    xl: 'p-8',
  },
  rounded: {
    sm: 'rounded-lg',
    md: 'rounded-xl',
    lg: 'rounded-2xl',
    full: 'rounded-full',
  },
  sizes: {
    avatar: {
      sm: 'w-8 h-8',
      md: 'w-12 h-12',
      lg: 'w-20 h-20',
      xl: 'w-36 h-36',
    },
    button: {
      sm: 'px-3 py-2',
      md: 'px-4 py-3',
      lg: 'px-6 py-4',
    },
  },
  glass: 'backdrop-blur-xl bg-gradient-to-br from-white/5 to-white/10 border border-white/10',
  glassHover: 'hover:from-white/10 hover:to-white/15 hover:border-white/20 transition-all',
  transition: 'transition-all duration-300',
  focusRing: 'focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20',
  input: 'rounded-xl bg-white/5 border border-white/10 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 outline-none transition-all',
};
