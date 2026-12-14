// Top-down pickleball court (44×20 ft): outline, net, the two non-volley "kitchen" zones and centre lines.
type Props = {
  tone?: "olive" | "linen"; // olive: on dark frames; linen: on light cards
  ball?: readonly [number, number] | null; // ball position as fractions of the court (x, y), in the drawn orientation
  vertical?: boolean;
  className?: string;
};

/** Where the ball sits on each court's card (matches the design). */
export const COURT_BALL: Record<string, readonly [number, number]> = {
  c1: [0.21, 0.31],
  c2: [0.78, 0.68],
  c3: [0.45, 0.69],
  c4: [0.85, 0.27],
};

export default function CourtArt({ tone = "olive", ball = null, vertical = false, className = "" }: Props) {
  const [W, H] = vertical ? [100, 220] : [220, 100];
  const fill = tone === "olive" ? "fill-court" : "fill-linen";
  const kitchenFill = tone === "olive" ? "fill-kitchen" : "fill-linen-deep";
  // Kitchen band spans 75–145 along the long axis; net at 110; centre line at 50 across.
  const kitchen = vertical ? { x: 0, y: 75, width: 100, height: 70 } : { x: 75, y: 0, width: 70, height: 100 };
  const net = vertical ? { x1: -9, y1: 110, x2: 109, y2: 110 } : { x1: 110, y1: -9, x2: 110, y2: 109 };
  const centre = vertical ? "M50 0V75M50 145V220" : "M0 50H75M145 50H220";
  return (
    <svg viewBox={vertical ? "-11 -3 122 226" : "-3 -11 226 122"} className={`block h-auto w-full ${className}`} aria-hidden="true">
      <rect x="0" y="0" width={W} height={H} className={fill} />
      <rect {...kitchen} className={kitchenFill} />
      <g className="stroke-paper" fill="none" strokeWidth="1.8">
        <rect x="0" y="0" width={W} height={H} rx="1.5" />
        <path d={centre} />
        <path d={vertical ? "M0 75H100M0 145H100" : "M75 0V100M145 0V100"} />
        <line {...net} strokeWidth="3.2" strokeLinecap="round" />
      </g>
      {ball && (
        <g>
          <ellipse cx={ball[0] * W + 1.5} cy={ball[1] * H + 7.5} rx="6.5" ry="2.2" className="fill-olive-deep" opacity="0.55" />
          <circle cx={ball[0] * W} cy={ball[1] * H} r="6.6" className="fill-ball" />
          <g className="fill-ink" opacity="0.22">
            <circle cx={ball[0] * W - 2.2} cy={ball[1] * H - 1.6} r="1" />
            <circle cx={ball[0] * W + 2} cy={ball[1] * H - 2.2} r="1" />
            <circle cx={ball[0] * W} cy={ball[1] * H + 2.4} r="1" />
          </g>
        </g>
      )}
    </svg>
  );
}
