interface LogoIconProps {
  className?: string;
}

export function LogoIcon({ className = "w-8 h-8" }: LogoIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      strokeWidth={1.5}
    >
      {/* Shield outline */}
      <path
        d="M12 2L4 5v6c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V5l-8-3z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Eagle silhouette inside shield */}
      <g transform="translate(12, 10)">
        {/* Eagle body */}
        <ellipse
          cx="0"
          cy="1"
          rx="1.5"
          ry="2"
          fill="currentColor"
        />
        {/* Eagle head */}
        <circle
          cx="0"
          cy="-0.5"
          r="1"
          fill="currentColor"
        />
        {/* Eagle beak */}
        <path
          d="M 0.7 -0.5 L 1.5 -0.3 L 0.7 -0.1"
          stroke="currentColor"
          strokeWidth="0.3"
          fill="none"
        />
        {/* Left wing */}
        <path
          d="M -1.5 0.5 Q -2.5 0 -3 -0.5 Q -2.5 0.5 -1.5 1"
          fill="currentColor"
        />
        {/* Right wing */}
        <path
          d="M 1.5 0.5 Q 2.5 0 3 -0.5 Q 2.5 0.5 1.5 1"
          fill="currentColor"
        />
        {/* Tail feathers */}
        <path
          d="M -0.5 2.5 L 0 3 L 0.5 2.5"
          stroke="currentColor"
          strokeWidth="0.4"
          fill="none"
        />
      </g>
    </svg>
  );
}
