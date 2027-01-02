import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '@/lib/theme';

type P = { size?: number; color?: string; strokeWidth?: number };

const base = (size: number, color: string, sw: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: color,
  strokeWidth: sw,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

// Lucide-style stroke icons, as the ECO design system specifies.
export const Icon = {
  Home: ({ size = 22, color = colors.muted, strokeWidth = 1.75 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <Path d="M9 22V12h6v10" />
    </Svg>
  ),
  Market: ({ size = 22, color = colors.muted, strokeWidth = 1.75 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M3 9h18l-1.5 11a2 2 0 0 1-2 1.7h-11a2 2 0 0 1-2-1.7z" />
      <Path d="M8 9V6a4 4 0 0 1 8 0v3" />
    </Svg>
  ),
  Wallet: ({ size = 22, color = colors.muted, strokeWidth = 1.75 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Rect x="2" y="6" width="20" height="14" rx="2" />
      <Path d="M16 13h.01M2 10h20" />
    </Svg>
  ),
  Community: ({ size = 22, color = colors.muted, strokeWidth = 1.75 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <Circle cx="9" cy="7" r="4" />
      <Path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
    </Svg>
  ),
  Settings: ({ size = 22, color = colors.muted, strokeWidth = 1.75 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <Circle cx="12" cy="12" r="3" />
    </Svg>
  ),
  Camera: ({ size = 22, color = colors.navy, strokeWidth = 2 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <Circle cx="12" cy="13" r="3" />
    </Svg>
  ),
  Clock: ({ size = 22, color = colors.lime, strokeWidth = 1.75 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M12 7v5l3 2" />
    </Svg>
  ),
  Send: ({ size = 22, color = colors.lime, strokeWidth = 1.75 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M7 17 17 7M7 7h10v10" />
    </Svg>
  ),
  Face: ({ size = 22, color = colors.lime, strokeWidth = 1.75 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
      <Path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" />
    </Svg>
  ),
  /** ECO streak mark: a flame grown from leaves. Grey when there is no streak today. */
  Flame: ({ size = 18, active = true }: { size?: number; active?: boolean; color?: string; strokeWidth?: number }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12.6 2.2c3.6 3 6.4 6.9 6.4 11.3a7 7 0 0 1-14 0c0-2.7 1.4-5 3.3-6.6.1 2 1 3.6 2.4 4.4-.4-3.3.3-6.4 1.9-9.1z"
        fill={active ? '#A5DC59' : colors.lineStrong}
      />
      <Path
        d="M12 21c-2.4 0-4-1.7-4-3.9 0-2.6 2.3-4.4 4.6-6.1.3 2.2 1.6 3.4 2.6 4.6.5.6.8 1.3.8 2 0 1.9-1.7 3.4-4 3.4z"
        fill={active ? '#32A83E' : colors.line}
      />
      <Path d="M12 20.2c.2-2.3.9-4.4 2.2-6.2" fill="none" stroke={active ? '#A5DC59' : colors.lineStrong} strokeWidth={0.9} strokeLinecap="round" />
    </Svg>
  ),
  Sprout: ({ size = 18, color = colors.lime, strokeWidth = 1.75 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M7 20h10" />
      <Path d="M10 20c5.5-2.5.8-6.4 3-10" />
      <Path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z" />
      <Path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z" />
    </Svg>
  ),
  Back: ({ size = 20, color = colors.ink, strokeWidth = 2 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="m15 18-6-6 6-6" />
    </Svg>
  ),
  Check: ({ size = 20, color = colors.navy, strokeWidth = 2.5 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M20 6 9 17l-5-5" />
    </Svg>
  ),
  Play: ({ size = 20, color = colors.lime, strokeWidth = 2 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="m7 4 13 8-13 8z" />
    </Svg>
  ),
  Chevron: ({ size = 18, color = colors.muted, strokeWidth = 2 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="m9 18 6-6-6-6" />
    </Svg>
  ),
  Tree: ({ size = 22, color = colors.muted, strokeWidth = 1.75 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M8 19a4 4 0 0 1-2.24-7.32A3.5 3.5 0 0 1 9 6.03V6a3 3 0 1 1 6 0v.04a3.5 3.5 0 0 1 3.24 5.65A4 4 0 0 1 16 19Z" />
      <Path d="M12 19v3" />
    </Svg>
  ),
  Leaf: ({ size = 18, color = colors.lime, strokeWidth = 1.75 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
      <Path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
    </Svg>
  ),
  Ice: ({ size = 18, color = colors.ice, strokeWidth = 1.75 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17" />
      <Path d="m9.5 3.5 2.5 2 2.5-2M9.5 20.5l2.5-2 2.5 2" />
    </Svg>
  ),
  Bell: ({ size = 20, color = colors.lime, strokeWidth = 1.75 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <Path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </Svg>
  ),
  Pin: ({ size = 18, color = colors.lime, strokeWidth = 1.75 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <Circle cx="12" cy="10" r="3" />
    </Svg>
  ),
  UserPlus: ({ size = 20, color = colors.lime, strokeWidth = 1.75 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <Circle cx="9" cy="7" r="4" />
      <Path d="M19 8v6M22 11h-6" />
    </Svg>
  ),
  Lock: ({ size = 16, color = colors.faint, strokeWidth = 1.75 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Rect x="4" y="11" width="16" height="10" rx="2" />
      <Path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </Svg>
  ),
  Info: ({ size = 18, color = colors.muted, strokeWidth = 1.75 }: P) => (
    <Svg {...base(size, color, strokeWidth)}>
      <Circle cx="12" cy="12" r="10" />
      <Path d="M12 16v-4M12 8h.01" />
    </Svg>
  ),
};
