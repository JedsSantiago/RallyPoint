// Side view of a rally for the page loader: two players hit the ball over the net, one bounce per side.
// All motion is CSS (.rally-* in app/globals.css), so it honours "reduce motion" and needs no JavaScript.

const limb = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** One player facing right, feet on the court at y=160. The paddle arm rotates about the shoulder (69, 101). */
function Player({ shirt, cap, arm }: { shirt: string; cap: string; arm: string }) {
  return (
    <g className="stroke-ink">
      <polyline points="62,128 55,144 52,159" strokeWidth="6" {...limb} />
      <polyline points="66,128 75,143 78,159" strokeWidth="6" {...limb} />
      <path d="M52 159.5h6M78 159.5h6" strokeWidth="5" {...limb} />
      <rect x="55" y="119" width="18" height="12" rx="4" className="fill-ink" stroke="none" />
      {/* upper body leans into the ready position */}
      <g transform="rotate(8 64 124)">
        <polyline points="60,102 54,114 59,121" strokeWidth="5" {...limb} />
        <rect x="55" y="95" width="18" height="29" rx="8" className={shirt} stroke="none" />
        <circle cx="66" cy="86" r="8.5" className="fill-ink" stroke="none" />
        <path d="M57.5 85a8.5 8.5 0 0 1 17 0z" className={cap} stroke="none" />
        <rect x="72" y="82.6" width="8.5" height="2.6" rx="1.3" className={cap} stroke="none" />
        <g transform="translate(69 101)">
          <g className={arm}>
            <polyline points="0,0 10,9 19,8" strokeWidth="5" {...limb} />
            <path d="M19 8l5-2" strokeWidth="3.5" {...limb} />
            <rect x="23" y="-6" width="12" height="16" rx="5.5" transform="rotate(-20 29 2)" className="fill-paper" strokeWidth="2" />
          </g>
        </g>
      </g>
    </g>
  );
}

export default function RallyScene({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 360 200" className={`block h-auto ${className}`} aria-hidden="true">
      {/* court, side on: the playing surface, a lighter kitchen either side of the net, chalk marks at the lines */}
      <rect x="10" y="168" width="340" height="5" rx="2.5" className="fill-line" />
      <rect x="16" y="160" width="328" height="9" rx="2" className="fill-court" />
      <rect x="140" y="160" width="80" height="9" className="fill-kitchen" />
      <path d="M16 160h2v3h-2zM139 160h2v3h-2zM219 160h2v3h-2zM342 160h2v3h-2z" className="fill-paper" />

      {/* ball shadow: follows the ball along the court, larger and darker as it drops */}
      <g transform="translate(0 160.5)">
        <g className="rally-shadow-x">
          <ellipse rx="7" ry="1.8" className="rally-shadow fill-ink" />
        </g>
      </g>

      {/* players run (rally-move-*) and hop (rally-hop-*) to where the next ball will be */}
      <g className="rally-move-a">
        <g className="rally-hop-a">
          <Player shirt="fill-clay" cap="fill-olive" arm="rally-arm-a" />
        </g>
      </g>
      <g className="rally-move-b">
        <g className="rally-hop-b">
          <g transform="translate(360 0) scale(-1 1)">
            <Player shirt="fill-olive" cap="fill-clay" arm="rally-arm-b" />
          </g>
        </g>
      </g>

      {/* net, edge on */}
      <rect x="176" y="124" width="8" height="36" className="fill-ink" opacity="0.18" />
      <rect x="178.5" y="122" width="3" height="38" rx="1" className="fill-ink" />
      <rect x="175" y="121" width="10" height="3" rx="1.5" className="fill-paper stroke-ink" strokeWidth="1" />

      {/* ball: x and y animate on separate groups so each flight is a parabola */}
      <g className="rally-ball-x">
        <g className="rally-ball-y">
          <circle r="4.5" className="fill-ball" />
          <g className="fill-ink" opacity="0.22">
            <circle cx="-1.6" cy="-1.2" r="0.8" />
            <circle cx="1.7" cy="-0.6" r="0.8" />
            <circle cx="0" cy="1.8" r="0.8" />
          </g>
        </g>
      </g>
    </svg>
  );
}
