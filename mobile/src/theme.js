// Justice Direct — design tokens (from the master plan)
export const COLORS = {
  navy: '#1B3A5C',   // primary
  amber: '#E8A33D',  // accent
  green: '#3E8A5C',  // success / positive
  red: '#D64545',    // danger / urgent
  navyDark: '#12283F',
  navyLight: '#2B4E73',
  bg: '#F4F6FA',
  card: '#FFFFFF',
  ink: '#1A1A2E',
  muted: '#6B7280',
  border: '#E3E8F0',
};

export const FONTS = {
  display: { fontWeight: '700' },
  title: { fontWeight: '600' },
  body: { fontWeight: '400' },
  label: { fontWeight: '600', letterSpacing: 0.3 },
};

export const SPACING = {
  xs: 4, sm: 8, md: 14, lg: 20, xl: 28,
};

export function hexToRgba(hex, alpha) {
  const h = hex.replace('#', '');
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}