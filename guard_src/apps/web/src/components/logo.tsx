import type { SVGProps } from "react";

export function LogoMark({ size = 32, ...props }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg aria-hidden="true" fill="none" height={size} viewBox="0 0 64 64" width={size} {...props}>
      <defs>
        <linearGradient id="aguard-g" gradientUnits="userSpaceOnUse" x1="12" x2="52" y1="4" y2="60">
          <stop offset="0" stopColor="#6ee7b7" />
          <stop offset="1" stopColor="#0d9488" />
        </linearGradient>
        <mask id="aguard-m">
          <rect fill="#fff" height="64" width="64" />
          <path
            d="M22.5 45 32 19.5 41.5 45"
            stroke="#000"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="5"
          />
          <circle cx="32" cy="37" fill="#000" r="3.2" />
        </mask>
      </defs>
      <path
        d="M32 3.5 54.5 11.6v18.6c0 14.4-9.9 24.6-22.5 30.3C19.4 54.8 9.5 44.6 9.5 30.2V11.6z"
        fill="url(#aguard-g)"
        mask="url(#aguard-m)"
      />
    </svg>
  );
}

export function Logo({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <span className="logo">
      <LogoMark size={30} />
      {collapsed ? null : (
        <span className="logo-word">
          AGuard<em> AI</em>
        </span>
      )}
    </span>
  );
}
