import * as Astronomy from "astronomy-engine";

/**
 * Planetary positions for astrological calculations
 */
export interface PlanetaryPosition {
  name: string;
  longitude: number; // 0-360 degrees
  latitude: number;
  distance: number; // AU (Astronomical Units)
  speed: number; // degrees per day
  retrograde: boolean;
  sign: string;
  signDegrees: number; // 0-30 degrees within sign
  house?: number;
}

/**
 * Calculate planetary positions for a given date and time
 * @param year - Year (e.g., 1990)
 * @param month - Month (1-12)
 * @param day - Day (1-31)
 * @param hour - Hour (0-23)
 * @param minute - Minute (0-59)
 * @param second - Second (0-59)
 * @param timezone - Timezone offset from UTC (e.g., -5 for EST)
 * @returns Array of planetary positions
 */
export function calculatePlanetaryPositions(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timezone: number = 0
): PlanetaryPosition[] {
  try {
    // Convert local time to UTC
    const utcHour = hour - timezone;
    const date = new Date(Date.UTC(year, month - 1, day, utcHour, minute, second));

    // Define planets to calculate
    const planets = [
      Astronomy.Body.Sun,
      Astronomy.Body.Moon,
      Astronomy.Body.Mercury,
      Astronomy.Body.Venus,
      Astronomy.Body.Mars,
      Astronomy.Body.Jupiter,
      Astronomy.Body.Saturn,
      Astronomy.Body.Uranus,
      Astronomy.Body.Neptune,
      Astronomy.Body.Pluto,
    ];

    const planetNames = [
      "Sun",
      "Moon",
      "Mercury",
      "Venus",
      "Mars",
      "Jupiter",
      "Saturn",
      "Uranus",
      "Neptune",
      "Pluto",
    ];

    const positions: PlanetaryPosition[] = [];
    const observer = new Astronomy.Observer(0, 0, 0); // Greenwich

    for (let i = 0; i < planets.length; i++) {
      try {
        // Get ecliptic longitude using HelioVector
        const vec = Astronomy.HelioVector(planets[i], date);
        const ecl = Astronomy.Ecliptic(vec);

        // Calculate speed (simple approximation using 1-day difference)
        const nextDate = new Date(date.getTime() + 24 * 60 * 60 * 1000);
        const nextVec = Astronomy.HelioVector(planets[i], nextDate);
        const nextEcl = Astronomy.Ecliptic(nextVec);

        let speed = nextEcl.elon - ecl.elon;
        // Normalize speed to -180 to 180 range
        if (speed > 180) speed -= 360;
        if (speed < -180) speed += 360;

        const longitude = ecl.elon % 360;
        const normalizedLon = longitude < 0 ? longitude + 360 : longitude;
        const signIndex = Math.floor(normalizedLon / 30);
        const signDegrees = normalizedLon % 30;
        const retrograde = speed < 0;

        positions.push({
          name: planetNames[i],
          longitude: normalizedLon,
          latitude: ecl.elat,
          distance: 1.0,
          speed: speed,
          retrograde: retrograde,
          sign: getZodiacSign(signIndex),
          signDegrees: signDegrees,
        });
      } catch (error) {
        console.warn(`Error calculating ${planetNames[i]}:`, error);
      }
    }

    return positions;
  } catch (error) {
    console.error("Error calculating planetary positions:", error);
    return [];
  }
}

/**
 * Calculate house cusps using Placidus system
 * @param year - Year
 * @param month - Month
 * @param day - Day
 * @param hour - Hour (UTC)
 * @param minute - Minute
 * @param second - Second
 * @param latitude - Geographic latitude
 * @param longitude - Geographic longitude
 * @param timezone - Timezone offset from UTC
 * @returns House cusps (1-12)
 */
export function calculateHouseCusps(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  latitude: number,
  longitude: number,
  timezone: number = 0
): number[] {
  try {
    // Convert local time to UTC
    const utcHour = hour - timezone;
    const date = new Date(Date.UTC(year, month - 1, day, utcHour, minute, second));

    // Calculate GMST (Greenwich Mean Sidereal Time)
    const gmst = Astronomy.SiderealTime(date);

    // Calculate local sidereal time
    const lst = gmst + longitude / 15;

    // Simplified Placidus house calculation
    // This is a basic approximation; for production use, consider using a dedicated library
    const cusps: number[] = [];

    // Approximate house cusps using MC and Ascendant
    const mc = (lst * 15) % 360;
    const asc = calculateAscendant(lst, latitude);

    // Generate 12 house cusps (simplified)
    for (let i = 0; i < 12; i++) {
      const cusp = (asc + (i * 30)) % 360;
      cusps.push(cusp);
    }

    return cusps;
  } catch (error) {
    console.error("Error calculating house cusps:", error);
    return [];
  }
}

/**
 * Calculate Ascendant (simplified)
 */
function calculateAscendant(lst: number, latitude: number): number {
  // Simplified Ascendant calculation
  // For accurate results, use a proper astrology library
  const lmst = (lst * 15) % 360;
  const e = Math.atan2(Math.sin(lmst * (Math.PI / 180)), Math.cos(lmst * (Math.PI / 180)) * Math.cos(latitude * (Math.PI / 180)));
  return (e * (180 / Math.PI) + 360) % 360;
}

/**
 * Get zodiac sign name from index (0-11)
 */
function getZodiacSign(index: number): string {
  const signs = [
    "Aries",
    "Taurus",
    "Gemini",
    "Cancer",
    "Leo",
    "Virgo",
    "Libra",
    "Scorpio",
    "Sagittarius",
    "Capricorn",
    "Aquarius",
    "Pisces",
  ];
  return signs[index % 12];
}

/**
 * Determine which house a planet is in
 * @param longitude - Planet's longitude
 * @param cusps - House cusps array
 * @returns House number (1-12)
 */
export function getPlanetHouse(longitude: number, cusps: number[]): number {
  if (!cusps || cusps.length < 12) return 1;

  for (let i = 0; i < 12; i++) {
    const current = cusps[i];
    const next = cusps[(i + 1) % 12];

    // Handle wraparound at 0/360 degrees
    if (next < current) {
      if (longitude >= current || longitude < next) {
        return i + 1;
      }
    } else {
      if (longitude >= current && longitude < next) {
        return i + 1;
      }
    }
  }

  return 1;
}

/**
 * Calculate aspects between two planets
 * @param planet1Longitude - First planet's longitude
 * @param planet2Longitude - Second planet's longitude
 * @returns Aspect object or null if no major aspect
 */
export interface Aspect {
  type: string;
  angle: number;
  orb: number;
  power: number; // 0-100
}

export function calculateAspect(planet1Longitude: number, planet2Longitude: number): Aspect | null {
  const diff = Math.abs(planet1Longitude - planet2Longitude);
  const angle = diff > 180 ? 360 - diff : diff;

  // Major aspects with orbs
  const aspects = [
    { type: "Conjunction", angle: 0, orb: 8, power: 100 },
    { type: "Sextile", angle: 60, orb: 6, power: 60 },
    { type: "Square", angle: 90, orb: 8, power: 80 },
    { type: "Trine", angle: 120, orb: 8, power: 80 },
    { type: "Opposition", angle: 180, orb: 8, power: 100 },
  ];

  for (const aspect of aspects) {
    const diff = Math.abs(angle - aspect.angle);
    if (diff <= aspect.orb) {
      return {
        type: aspect.type,
        angle: angle,
        orb: diff,
        power: Math.round(aspect.power * (1 - diff / aspect.orb)),
      };
    }
  }

  return null;
}
