// Shared values of the web design (see the approved home mockup).
export const WEB_NAVY = '#0D1530';
export const WEB_MUTED_SURFACE = '#ECEDF3';

// theme.textSecondary (#8E8E93) is 3.3:1 on white, below WCAG AA for small text.
// The web uses a darker grey in light mode (6.6:1 on white).
export const webMutedText = (theme: { isDark: boolean; textSecondary: string }) =>
  theme.isDark ? theme.textSecondary : '#5A5A63';
