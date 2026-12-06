import {
  ALPHA_WORDMARK_PATH,
  GRAFICA_SUBTITLE_PATH,
  WOLF_PATH,
} from "./AlphaLogo";

interface LogoVerticalProps {
  lightText?: boolean;
  className?: string;
}

export function LogoVertical({
  lightText = false,
  className = "w-44 h-auto",
}: LogoVerticalProps) {
  const textFill = lightText ? "#FFFFFF" : "rgb(3,3,75)";

  return (
    <svg
      viewBox="0 0 525 430"
      version="1.1"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        fillRule: "evenodd",
        clipRule: "evenodd",
        strokeLinejoin: "round",
        strokeMiterlimit: 2,
      }}
      className={className}
      role="img"
      aria-label="Alpha Gráfica"
    >
      <g transform="matrix(1,0,0,1,-15.031108,-486.183296)">
        <g transform="matrix(1.62306,0,0,1.62306,-625.816263,-231.243343)">
          <g transform="matrix(0.4583,0,0,0.4583,450.698725,408.729621)">
            <path d={WOLF_PATH} fill="rgb(237,83,0)" />
          </g>
        </g>
      </g>

      <g transform="matrix(4.1819,0,0,4.1819,-1845.342785,-2079.026644)">
        <path d={ALPHA_WORDMARK_PATH} fill={textFill} />
      </g>

      <g transform="matrix(5.67727,0,0,5.3,-2627.358169,-1808.0275)">
        <path d={GRAFICA_SUBTITLE_PATH} fill={textFill} />
      </g>
    </svg>
  );
}
