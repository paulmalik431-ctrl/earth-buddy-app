import { memo } from 'react';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { SEEDLING_BOX, seedlingShapes } from './seedlingShapes';

/**
 * The ECO seedling. `stage` runs from 0 (a seed) to 12 (ready to collect),
 * one stage for each hour of a Daily earn session. Decorative: the screens
 * that use it say the same thing in words.
 */
export const Seedling = memo(function Seedling({ stage, size = 160 }: { stage: number; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${SEEDLING_BOX} ${SEEDLING_BOX}`} accessible={false}>
      {seedlingShapes(stage).map((s, i) =>
        s.k === 'ellipse' ? (
          <Ellipse
            key={i}
            cx={s.cx}
            cy={s.cy}
            rx={s.rx}
            ry={s.ry}
            fill={s.fill}
            opacity={s.opacity}
            transform={s.rotate ? `rotate(${s.rotate} ${s.cx} ${s.cy})` : undefined}
          />
        ) : s.k === 'circle' ? (
          <Circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill={s.fill} opacity={s.opacity} />
        ) : (
          <Path
            key={i}
            d={s.d}
            fill={s.fill ?? 'none'}
            stroke={s.stroke}
            strokeWidth={s.width}
            strokeLinecap="round"
            opacity={s.opacity}
          />
        ),
      )}
    </Svg>
  );
});
