import type { SVGProps } from "react";

type IconName =
  | "search"
  | "plus"
  | "close"
  | "check"
  | "clock"
  | "arrow-right"
  | "arrow-left"
  | "arrow-up-right"
  | "spark"
  | "drop"
  | "bolt"
  | "shield"
  | "eye"
  | "eye-off"
  | "trash"
  | "logout"
  | "menu"
  | "alert"
  | "refresh"
  | "lock"
  | "message";

const paths: Record<IconName, React.ReactNode> = {
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.2 4.2" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.2 4.2L19 7" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  "arrow-right": <path d="M4 12h15m-5-5 5 5-5 5" />,
  "arrow-left": <path d="M20 12H5m5-5-5 5 5 5" />,
  "arrow-up-right": <path d="M7 17 17 7M8 7h9v9" />,
  spark: (
    <>
      <path d="M12 3.5c.6 4.8 2.7 6.9 7.5 7.5-4.8.6-6.9 2.7-7.5 7.5-.6-4.8-2.7-6.9-7.5-7.5 4.8-.6 6.9-2.7 7.5-7.5Z" />
      <path d="M18.5 3.5v3M20 5h-3" />
    </>
  ),
  drop: <path d="M12 3.5c3.4 4.2 5.7 7.2 5.7 10a5.7 5.7 0 0 1-11.4 0c0-2.8 2.3-5.8 5.7-10Z" />,
  bolt: <path d="M13.2 3 5.5 13h5.6L10.3 21l7.7-10h-5.6L13.2 3Z" />,
  shield: (
    <>
      <path d="M12 3.5 19 6v5.3c0 4.3-2.8 7.4-7 9.2-4.2-1.8-7-4.9-7-9.2V6l7-2.5Z" />
      <path d="m8.8 12 2.2 2.2 4.3-4.4" />
    </>
  ),
  eye: (
    <>
      <path d="M3.5 12s3.2-6 8.5-6 8.5 6 8.5 6-3.2 6-8.5 6-8.5-6-8.5-6Z" />
      <circle cx="12" cy="12" r="2.4" />
    </>
  ),
  "eye-off": (
    <>
      <path d="M4 4.5 20 20M9.8 6.3A9.7 9.7 0 0 1 12 6c5.3 0 8.5 6 8.5 6a15 15 0 0 1-3.2 3.8M6.4 8.3A15.8 15.8 0 0 0 3.5 12s3.2 6 8.5 6c1 0 1.9-.2 2.8-.6" />
      <path d="M10.2 10.2a2.5 2.5 0 0 0 3.6 3.6" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 7h15M9 7V4.5h6V7M7 7l1 13h8l1-13" />
      <path d="M10.5 11v5M13.5 11v5" />
    </>
  ),
  logout: (
    <>
      <path d="M10 5H5v14h5M14.5 8.5 18.5 12l-4 3.5M9 12h9" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  alert: (
    <>
      <path d="M12 3.8 21 20H3L12 3.8Z" />
      <path d="M12 9v5M12 17.2v.1" />
    </>
  ),
  refresh: <path d="M20 11a8 8 0 1 0-2.3 6.3M20 4v7h-7" />,
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  message: (
    <>
      <path d="M4.5 5.5h15v11h-8l-4 3v-3h-3Z" />
      <path d="M8 10h8M8 13h5" />
    </>
  ),
};

export function Icon({
  name,
  size = 18,
  ...props
}: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}

export function TagIcon({ tag, size = 14 }: { tag: "water" | "hard" | "useful"; size?: number }) {
  return <Icon name={tag === "water" ? "drop" : tag === "hard" ? "bolt" : "spark"} size={size} />;
}
