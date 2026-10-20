import { SymbolView, type SFSymbol } from 'expo-symbols';
import Svg, { Path } from 'react-native-svg';

import { MODERN } from '@/theme';

import { PIXEL_ICONS, type PixelIconName } from './pixel-icons';

type Props = {
  name: PixelIconName;
  color: string;
  /** Points. Keep to multiples of 24 (or 12) so every pixel lands on the grid. */
  size?: number;
  /** Always the pixel art, even in Calm (the Other World). */
  look?: 'pixel';
};

/** The SF Symbol drawn for each pixel icon in Calm. */
const SYMBOLS: Record<PixelIconName, SFSymbol> = {
  user: 'person',
  sun: 'sun.max',
  chart: 'chart.bar',
  map: 'map',
  script: 'list.bullet',
  gamepad: 'gamecontroller',
  heart: 'heart.fill',
  bell: 'bell',
  vibrate: 'iphone.radiowaves.left.and.right',
  repeat: 'arrow.triangle.2.circlepath',
  upload: 'square.and.arrow.up',
  download: 'square.and.arrow.down',
  'chevron-right': 'chevron.right',
  zap: 'bolt',
  users: 'person.2',
  'user-plus': 'person.badge.plus',
  'user-x': 'person.badge.minus',
  share: 'square.and.arrow.up',
  logout: 'rectangle.portrait.and.arrow.right',
  trash: 'trash',
  flag: 'flag',
  star: 'star',
  music: 'music.note',
  potion: 'flask',
  calendar: 'calendar',
  'volume-2': 'speaker.wave.2',
};

/**
 * A pixel-art icon from pixelarticons. Its pixels are whole units of a 24×24
 * grid, so at 24pt (or 12, 48) every edge lands on the screen's pixels. In
 * Calm the same icon is drawn as its SF Symbol, a little smaller to match.
 */
export function PixelIcon({ name, color, size = 24, look }: Props) {
  if (MODERN && look !== 'pixel') {
    return <SymbolView name={SYMBOLS[name]} tintColor={color} size={Math.round(size * 0.85)} accessible={false} />;
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      <Path d={PIXEL_ICONS[name]} fill={color} />
    </Svg>
  );
}
