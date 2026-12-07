/**
 * Official THINK IT. Vector Identity Components ("Intelligence Evolved")
 * Extracted directly from THINK_IT_Identity_Case_Study.pdf (Part 2, pages 2–6):
 *  - Symbol field: 97 x 94 units, 10-unit stepped central gap, 8-unit socket break
 *  - Wordmark: 64-unit cap height centered on 94-unit symbol (y=15..79)
 *  - THINK stem: 14 units | IT stem: 8 units | Square period: 10 x 10 at (500, 69)
 *  - Spacing: 23 units between symbol field and wordmark; reserve >=23u clear space
 */

export const SYMBOL_PATHS = {
  leftHemisphere:
    "M 37 0 C 41.7 0 44 2.3 44 7 L 44 30 L 35 39 L 35 74 L 28 74 C 24.7 74 22.3 72 21 68 L 19 62 C 8 60 2 52 4 42 C -2 35 0 23 8 18 C 9.3 11.3 13.7 8 21 8 C 24.3 2.7 29.7 0 37 0 Z",
  rightHemisphere:
    "M 60 0 C 66.7 0 72 2.7 76 8 C 83.3 8.7 87.7 12.3 89 19 C 98 24 99 36 93 43 C 95 52.3 90 59 78 63 L 76 69 C 74.7 72.3 72 74 68 74 L 45 74 L 45 43 L 54 34 L 54 7 C 54 2.3 56 0 60 0 Z",
  socket:
    "M 31 82 L 68 82 C 66.7 90 62.7 94 56 94 L 43 94 C 36.3 94 32.3 90 31 82 Z",
};

export const WORDMARK_PATH =
  "M 120 15 L 178 15 L 178 27 L 156 27 L 156 79 L 142 79 L 142 27 L 120 27 Z " +
  "M 185 15 L 199 15 L 199 44 L 230 44 L 230 15 L 244 15 L 244 79 L 230 79 L 230 56 L 199 56 L 199 79 L 185 79 Z " +
  "M 251 15 h 14 v 64 h -14 Z " +
  "M 272 15 L 286 15 L 320 56 L 320 15 L 334 15 L 334 79 L 321 79 L 286 37 L 286 79 L 272 79 Z " +
  "M 341 15 L 355 15 L 355 44 L 384 15 L 401 15 L 371 46 L 402 79 L 384 79 L 358 53 L 355 56 L 355 79 L 341 79 Z " +
  "M 424 15 h 8 v 64 h -8 Z " +
  "M 439 15 L 493 15 L 493 23 L 470 23 L 470 79 L 462 79 L 462 23 L 439 23 Z " +
  "M 500 69 h 10 v 10 h -10 Z";

export function ThinkItSymbol({
  className = "w-8 h-8",
  color = "currentColor",
  label = "THINK IT. symbol",
  decorative = false,
}) {
  return (
    <svg
      viewBox="-3 0 103 94"
      fill={color}
      className={className}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? "true" : undefined}
    >
      <path d={SYMBOL_PATHS.leftHemisphere} />
      <path d={SYMBOL_PATHS.rightHemisphere} />
      <path d={SYMBOL_PATHS.socket} />
    </svg>
  );
}

export function ThinkItWordmark({
  className = "h-8 w-auto",
  color = "currentColor",
  label = "THINK IT.",
  decorative = false,
}) {
  return (
    <svg
      viewBox="118 14 394 67"
      fill={color}
      className={className}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? "true" : undefined}
    >
      <path d={WORDMARK_PATH} />
    </svg>
  );
}

/**
 * Primary horizontal lockup preserving exact 23-unit separation between symbol & wordmark.
 * Variants: "reversed" (#FFFFFF on #000000) | "positive" (#000000 on light) | "current"
 */
export function ThinkItLogo({
  variant = "reversed",
  className = "h-7 w-auto",
  label = "THINK IT.",
}) {
  const fill =
    variant === "positive"
      ? "#000000"
      : variant === "reversed"
        ? "#FFFFFF"
        : "currentColor";

  return (
    <svg
      viewBox="-3 0 516 94"
      fill={fill}
      className={className}
      role="img"
      aria-label={label}
    >
      <path d={SYMBOL_PATHS.leftHemisphere} />
      <path d={SYMBOL_PATHS.rightHemisphere} />
      <path d={SYMBOL_PATHS.socket} />
      <path d={WORDMARK_PATH} />
    </svg>
  );
}

/**
 * Stacked lockup centered symbol above wordmark (PDF page 5 right panel).
 */
export function ThinkItStackedLogo({
  color = "#FFFFFF",
  className = "w-44 h-auto",
  label = "THINK IT.",
}) {
  return (
    <svg
      viewBox="0 0 400 198"
      fill={color}
      className={className}
      role="img"
      aria-label={label}
    >
      <g transform="translate(151.5, 4)">
        <path d={SYMBOL_PATHS.leftHemisphere} />
        <path d={SYMBOL_PATHS.rightHemisphere} />
        <path d={SYMBOL_PATHS.socket} />
      </g>
      <g transform="translate(-115, 114)">
        <path d={WORDMARK_PATH} />
      </g>
    </svg>
  );
}

export default ThinkItLogo;
