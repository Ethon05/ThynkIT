/**
 * Centralized THINK IT. Brand & Contact Configuration
 * Authoritative source: THINK_IT_Identity_Case_Study.pdf (Intelligence Evolved)
 */

const CONTACT_EMAIL = (
  process.env.REACT_APP_CONTACT_EMAIL || "contact@thinkit.agency"
).trim();

export const BRAND = {
  name: "THINK IT.",
  shortName: "THINK IT",
  tagline: "Creative Technology Studio",
  positioning: "Think smarter. Create better. Innovate further.",
  headlineLines: ["Think smarter.", "Create better.", "Innovate further."],
  domain: "https://www.thinkit.agency/",
  host: "thinkit.agency",
  founded: 2024,
  locations: "London · Toronto · Bangladesh",
  contactEmail: CONTACT_EMAIL,
  mailto: `mailto:${CONTACT_EMAIL}`,
  guidePdf: "/assets/aistudio/THINK_IT_Identity_Case_Study_f5f3d1f4.pdf",
  colors: {
    black: "#000000",
    white: "#FFFFFF",
    electricBlue: "#2563EB",
    electricBlueHover: "#1D4ED8",
    iceGrey: "#EDF0F3",
  },
  // Verified real profile links only (replaces dead "#" placeholders)
  socials: {
    github: "https://github.com/CHNsPart/Comment-Analysis-VADER-SVM-Model",
    linkedinFounder: "https://www.linkedin.com/in/ehteshamulislam/",
    linkedinCoFounder: "https://www.linkedin.com/in/shafil-alekram-885016221/",
  },
  // Legacy project slugs removed during portfolio cleanup -> redirect to /work
  removedProjectPaths: [
    "/work/badhon-fashion",
    "/work/wexler-hart",
    "/work/wexlar-hart",
    "/work/golden-union",
    "/projects/badhon-fashion",
    "/projects/wexler-hart",
    "/projects/wexlar-hart",
    "/projects/golden-union",
  ],
};

export const API_BASE = `${process.env.REACT_APP_BACKEND_URL || ""}/api`;
