/*
 * MOVRR custom icon set.
 *
 * Built on a 24-unit grid with a 20-unit live area (2-unit padding) and
 * keyline shapes (circle 20, square 18, portrait 16x20, landscape 20x16),
 * one corner radius (2; 1 for small parts), round caps/joins and >= ~2 units
 * between distinct elements. Straight frame lines sit on 0.25 offsets so one
 * edge of a 1.5 stroke lands on the pixel grid at 24px.
 *
 * The MOVRR logomark is drawn as 4 straight sides + 4 circular arcs, fitted to
 * public/logo (mean deviation ~0.3%), and reused at three sizes below.
 */
const MOVRR_MARK_BADGE = "M20.44 6.01L21.93 13.83A3.86 3.86 0 0 1 19.83 18.03L14.38 20.69A6.65 6.65 0 0 1 6.31 18.92L2.87 14.72A3.87 3.87 0 0 1 3.99 8.89L14.34 3.15A4.16 4.16 0 0 1 20.44 6.01Z";
const MOVRR_MARK_LOOP = "M19.17 6.91L20.44 13.56A3.28 3.28 0 0 1 18.66 17.13L14.02 19.39A5.65 5.65 0 0 1 7.16 17.88L4.24 14.31A3.29 3.29 0 0 1 5.19 9.36L13.99 4.48A3.54 3.54 0 0 1 19.17 6.91Z";
const MOVRR_MARK_FRAMED = "M16.22 9.01L16.97 12.92A1.93 1.93 0 0 1 15.91 15.02L13.19 16.35A3.33 3.33 0 0 1 9.15 15.46L7.44 13.36A1.93 1.93 0 0 1 8.00 10.44L13.17 7.58A2.08 2.08 0 0 1 16.22 9.01Z";

interface IconProps {
  className?: string;
  strokeWidth?: number;
}

// Verified movement: the MOVRR mark as a badge with a check
export function VerifiedIcon({ className, strokeWidth = 1.5 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d={MOVRR_MARK_BADGE} />
      <path d="M8.25 12.25l2.75 2.75 5-5" />
    </svg>
  );
}

// Go live / campaigns that move: a live dot with signal rings on both sides
export function BroadcastIcon({ className, strokeWidth = 1.5 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="2" fill="currentColor" />
      <path d="M8.11 8.11a5.5 5.5 0 0 0 0 7.78M15.89 8.11a5.5 5.5 0 0 1 0 7.78" />
      <path d="M5.17 5.17a9.66 9.66 0 0 0 0 13.66M18.83 5.17a9.66 9.66 0 0 1 0 13.66" />
    </svg>
  );
}

// City-scale reach: a street route across a city map tile, start to destination
export function UrbanIcon({ className, strokeWidth = 1.5 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3.25" y="3.25" width="17.5" height="17.5" rx="2" />
      <circle cx="7.75" cy="16.25" r="1.5" />
      <path d="M9.25 16.25h1.25a2 2 0 0 0 2-2v-4.5a2 2 0 0 1 2-2h.5" />
      <circle cx="16.25" cy="7.75" r="1.25" fill="currentColor" />
    </svg>
  );
}

// Privacy-first: a location pin with a keyhole, your tracking choice
export function PrivacyIcon({ className, strokeWidth = 1.5 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 22s-8-6.25-8-12a8 8 0 0 1 16 0c0 5.75-8 12-8 12z" />
      <circle cx="12" cy="9.5" r="2" />
      <path d="M12 11.5v2.5" />
    </svg>
  );
}

// Brand-safe: a viewfinder framing the MOVRR mark, always in context
export function SafeIcon({ className, strokeWidth = 1.5 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M3.25 7.75V5.25a2 2 0 0 1 2-2h2.5" />
      <path d="M16.25 3.25h2.5a2 2 0 0 1 2 2v2.5" />
      <path d="M20.75 16.25v2.5a2 2 0 0 1-2 2h-2.5" />
      <path d="M7.75 20.75h-2.5a2 2 0 0 1-2-2v-2.5" />
      <path d={MOVRR_MARK_FRAMED} />
    </svg>
  );
}

// Set your direction: a compass needle pointing the way
export function CompassIcon({ className, strokeWidth = 1.5 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5L13 13l-4.5 2.5L11 11z" />
    </svg>
  );
}

// Define your campaign: a crosshair locked on the chosen zone
export function TargetIcon({ className, strokeWidth = 1.5 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
    </svg>
  );
}

// Riders opt in: a switch turned on
export function OptInIcon({ className, strokeWidth = 1.5 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="2.25" y="6.75" width="19.5" height="10.5" rx="5.25" />
      <circle cx="16.25" cy="12" r="3.25" />
    </svg>
  );
}

// Watch it work: a ride route ending at a live position
export function LiveRouteIcon({ className, strokeWidth = 1.5 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="4.75" cy="19.25" r="1.5" />
      <path d="M6.25 19.25C9.5 19.25 9.25 12.75 12.25 12.75C13.5 12.75 13.75 11.4 14.25 10.25" />
      <circle cx="17.25" cy="7.25" r="1.75" fill="currentColor" />
      <circle cx="17.25" cy="7.25" r="4.25" />
    </svg>
  );
}

// Track in real time: a cyclist's odometer, needle up
export function OdometerIcon({ className, strokeWidth = 1.5 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M4.21 18.5A9 9 0 1 1 19.79 18.5" />
      <path d="M5.5 14H7M7.05 9.05l1.06 1.06M12 7v1.5" />
      <circle cx="12" cy="14" r="1.75" />
      <path d="M13.25 12.75l3.5-3.5" />
    </svg>
  );
}

// Just ride: a spinning bicycle wheel, kilometres earning as you go
export function RideIcon({ className, strokeWidth = 1.5 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="13.5" cy="12" r="7.75" />
      <path
        d="M13.5 4.25v15.5M6.79 8.13l13.42 7.75M6.79 15.88l13.42-7.75"
        strokeWidth={strokeWidth * 0.6}
      />
      <circle cx="13.5" cy="12" r="1.25" fill="currentColor" />
      <path d="M2.5 12h2M3 8.75h1.75M3 15.25h1.75" />
    </svg>
  );
}

// Carry a brand: the MOVRR mark with a boost, points multiplied
export function BoostIcon({ className, strokeWidth = 1.5 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d={MOVRR_MARK_BADGE} />
      <path d="M8.75 12.5L12 9.25l3.25 3.25M8.75 15.75L12 12.5l3.25 3.25" />
    </svg>
  );
}

// Join a campaign ride: riders together on a MOVRR route loop
export function GroupRideIcon({ className, strokeWidth = 1.5 }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d={MOVRR_MARK_LOOP} />
      <circle cx="20.42" cy="14.92" r="1.75" fill="currentColor" />
      <circle cx="6.44" cy="17" r="1.75" fill="currentColor" />
      <circle cx="11.81" cy="5.69" r="1.75" fill="currentColor" />
    </svg>
  );
}

export function TikTokIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29-.02.57.02.84.1V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 3.16 15.7a6.33 6.33 0 0 0 12.66 0V9.09a8.13 8.13 0 0 0 4.77 1.52V7.17a4.85 4.85 0 0 1-1-.48z" />
    </svg>
  );
}
