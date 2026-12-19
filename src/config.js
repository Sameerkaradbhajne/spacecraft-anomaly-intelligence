/**
 * Shared application configuration & constants.
 * Edit TEAM_NAME here to set your team name in the footer.
 */

export const TEAM_NAME = '[TEAM NAME PLACEHOLDER]';

/** Toggle between procedural SatelliteCanvasV2 (true) and legacy SatelliteCanvas (false). */
export const USE_SATELLITE_V2 = true;

/** Toggle editorial monochrome imagery across Hero, Interlude, Insights, and Footer. */
export const IMAGES_ENABLED = true;

/** Toggle the 1.2s session-once mono intro curtain on initial visit. */
export const INTRO_ENABLED = true;

/** Single source of truth for the anomaly score threshold (0.00 - 1.00). */
export const ANOMALY_THRESHOLD = 0.7;

/**
 * Shared satellite health derivation used by both Overview and TopNav.
 */
export function computeHealthStatus(alerts = [], latestScore = 0) {
  let hasCrit = false;
  let hasHigh = false;
  for (let i = 0; i < alerts.length; i++) {
    if (alerts[i].severity === 'CRIT') hasCrit = true;
    else if (alerts[i].severity === 'HIGH') hasHigh = true;
  }

  if (hasCrit || latestScore >= 0.85) return 'CRITICAL';
  if (hasHigh || latestScore >= 0.5) return 'DEGRADED';
  return 'NOMINAL';
}
