export function TrainIllustration({
  className = 'w-32 h-32',
  strokeColor = '#3B72CB',
}: {
  className?: string;
  strokeColor?: string;
}) {
  return (
    <svg
      viewBox="0 0 180 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Rolling cloud / treetop linework inspired by editorial pen sketches */}
      <path
        d="M36 68C28 60 32 45 43 44C46 31 64 28 73 37C81 26 101 26 109 38C121 31 137 40 137 54C148 56 151 71 140 77"
        stroke={strokeColor}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M49 54C52 46 63 45 69 51M90 46C96 39 109 42 112 51M123 61C130 58 136 63 135 70"
        stroke={strokeColor}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Tree trunks */}
      <path
        d="M57 68V85M62 72V84M116 67V81M121 71V81"
        stroke={strokeColor}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Steam trail */}
      <path
        d="M78 79C74 72 80 65 86 67C89 61 98 61 101 66"
        stroke={strokeColor}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      {/* Diagonal rail bed */}
      <path
        d="M24 126L156 76"
        stroke={strokeColor}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M34 132L162 83"
        stroke={strokeColor}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray="4 6"
      />
      {/* Vintage locomotive + carriage */}
      <g transform="rotate(-20.5 92 98)">
        <rect
          x="52"
          y="83"
          width="36"
          height="18"
          rx="2.5"
          stroke={strokeColor}
          strokeWidth="2"
        />
        <rect
          x="93"
          y="83"
          width="38"
          height="18"
          rx="2.5"
          stroke={strokeColor}
          strokeWidth="2"
        />
        {/* Chimney */}
        <path
          d="M59 83V74H65V83"
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Windows */}
        <rect x="74" y="87" width="9" height="7" rx="1" stroke={strokeColor} strokeWidth="1.6" />
        <rect x="98" y="87" width="8" height="7" rx="1" stroke={strokeColor} strokeWidth="1.6" />
        <rect x="110" y="87" width="8" height="7" rx="1" stroke={strokeColor} strokeWidth="1.6" />
        <rect x="122" y="87" width="5" height="7" rx="1" stroke={strokeColor} strokeWidth="1.6" />
        {/* Coupling */}
        <line x1="88" y1="95" x2="93" y2="95" stroke={strokeColor} strokeWidth="2" />
        {/* Wheels */}
        <circle cx="61" cy="103" r="3.5" stroke={strokeColor} strokeWidth="1.8" />
        <circle cx="71" cy="103" r="3.5" stroke={strokeColor} strokeWidth="1.8" />
        <circle cx="81" cy="103" r="3.5" stroke={strokeColor} strokeWidth="1.8" />
        <circle cx="101" cy="103" r="3.5" stroke={strokeColor} strokeWidth="1.8" />
        <circle cx="123" cy="103" r="3.5" stroke={strokeColor} strokeWidth="1.8" />
      </g>
    </svg>
  );
}
