import { PlanetaryPosition } from "./ephemeris";

/**
 * 750-Point Scoring System for Astrological Chart Analysis
 * Part 1: Chart Components (300 points)
 * Part 3: Interpretation Stages (150 points)
 * Part 7: Advanced Techniques (270 points)
 * Part 2: Life Area Emphasis (30 points)
 */

export interface StrengthScore {
  planet: string;
  essentialDignity: EssentialDignityScore;
  accidentalStrength: AccidentalStrengthScore;
  totalScore: number;
  proficiencyLevel: ProficiencyLevel;
  interpretation: string;
}

export interface EssentialDignityScore {
  sign: string;
  dignity: string; // Ruler, Exaltation, Triplicity, Term, Face, Detriment, Fall, Peregrine
  points: number; // 0-10
  description: string;
}

export interface AccidentalStrengthScore {
  housePlacement: number; // 0-5 points
  angularPosition: number; // 0-10 points
  aspectSupport: number; // 0-5 points
  retrograde: number; // -2 to 0 points
  totalAccidental: number; // 0-20 points
}

export type ProficiencyLevel = "Beginner" | "Intermediate" | "Advanced" | "Master";

/**
 * Essential Dignity Scoring System (0-10 points)
 * Based on traditional astrological dignities
 */
const ESSENTIAL_DIGNITY_SCORES: Record<string, Record<string, number>> = {
  Sun: {
    Leo: 10, // Ruler
    Aries: 8, // Triplicity
    Sagittarius: 8, // Triplicity
    Aquarius: -5, // Detriment
    Libra: -8, // Fall
  },
  Moon: {
    Cancer: 10, // Ruler
    Taurus: 8, // Triplicity
    Pisces: 8, // Triplicity
    Capricorn: -5, // Detriment
    Scorpio: -8, // Fall
  },
  Mercury: {
    Gemini: 10, // Ruler
    Virgo: 10, // Ruler
    Aquarius: 8, // Triplicity
    Pisces: -5, // Detriment
    Sagittarius: -8, // Fall
  },
  Venus: {
    Taurus: 10, // Ruler
    Libra: 10, // Ruler
    Pisces: 8, // Triplicity
    Scorpio: -5, // Detriment
    Virgo: -8, // Fall
  },
  Mars: {
    Aries: 10, // Ruler
    Scorpio: 10, // Ruler
    Capricorn: 8, // Triplicity
    Libra: -5, // Detriment
    Taurus: -8, // Fall
  },
  Jupiter: {
    Sagittarius: 10, // Ruler
    Pisces: 10, // Ruler
    Leo: 8, // Triplicity
    Gemini: -5, // Detriment
    Virgo: -8, // Fall
  },
  Saturn: {
    Capricorn: 10, // Ruler
    Aquarius: 10, // Ruler
    Libra: 8, // Triplicity
    Cancer: -5, // Detriment
    Aries: -8, // Fall
  },
  Uranus: {
    Aquarius: 10, // Ruler
    Capricorn: 8, // Triplicity
    Leo: -8, // Fall
  },
  Neptune: {
    Pisces: 10, // Ruler
    Cancer: 8, // Triplicity
    Virgo: -8, // Fall
  },
  Pluto: {
    Scorpio: 10, // Ruler
    Aries: 8, // Triplicity
    Taurus: -8, // Fall
  },
};

/**
 * House Strength Values (0-5 points)
 * Angular houses are strongest
 */
const HOUSE_STRENGTH: Record<number, number> = {
  1: 5, // Ascendant (Angular)
  2: 2, // Succedent
  3: 1, // Cadent
  4: 5, // IC (Angular)
  5: 2, // Succedent
  6: 1, // Cadent
  7: 5, // Descendant (Angular)
  8: 2, // Succedent
  9: 1, // Cadent
  10: 5, // Midheaven (Angular)
  11: 2, // Succedent
  12: 1, // Cadent
};

/**
 * Calculate essential dignity for a planet in a sign
 */
export function calculateEssentialDignity(planet: string, sign: string): EssentialDignityScore {
  const dignityMap = ESSENTIAL_DIGNITY_SCORES[planet] || {};
  const points = dignityMap[sign] || 0;

  let dignity = "Peregrine";
  if (points === 10) {
    dignity = "Ruler/Exaltation";
  } else if (points === 8) {
    dignity = "Triplicity";
  } else if (points === -5) {
    dignity = "Detriment";
  } else if (points === -8) {
    dignity = "Fall";
  }

  const normalizedPoints = Math.max(0, Math.min(10, (points + 10) / 2)); // Normalize to 0-10

  return {
    sign,
    dignity,
    points: normalizedPoints,
    description: `${planet} in ${sign}: ${dignity} (${normalizedPoints.toFixed(1)} points)`,
  };
}

/**
 * Calculate accidental strength based on house placement and aspects
 */
export function calculateAccidentalStrength(
  planet: PlanetaryPosition,
  house: number,
  aspects: Array<{ type: string; power: number }>
): AccidentalStrengthScore {
  // House placement strength (0-5)
  const housePlacement = HOUSE_STRENGTH[house] || 1;

  // Angular position strength (0-10)
  // Planets near angles (0°, 90°, 180°, 270°) are stronger
  const angleDistance = Math.min(
    Math.abs(planet.longitude % 90),
    90 - Math.abs(planet.longitude % 90)
  );
  const angularPosition = Math.max(0, 10 - angleDistance / 9);

  // Aspect support (0-5)
  const supportingAspects = aspects.filter(
    (a) => a.type === "Trine" || a.type === "Sextile" || a.type === "Conjunction"
  );
  const aspectSupport = Math.min(5, supportingAspects.length * 1.5);

  // Retrograde penalty (-2 to 0)
  const retrograde = planet.retrograde ? -2 : 0;

  const totalAccidental = housePlacement + angularPosition + aspectSupport + retrograde;

  return {
    housePlacement,
    angularPosition,
    aspectSupport,
    retrograde,
    totalAccidental: Math.max(0, Math.min(20, totalAccidental)),
  };
}

/**
 * Calculate total strength score for a planet
 * Combines essential dignity and accidental strength
 */
export function calculatePlanetaryStrength(
  planet: PlanetaryPosition,
  house: number,
  aspects: Array<{ type: string; power: number }> = []
): StrengthScore {
  const essentialDignity = calculateEssentialDignity(planet.name, planet.sign);
  const accidentalStrength = calculateAccidentalStrength(planet, house, aspects);

  // Total score: Essential (0-10) + Accidental (0-20) = 0-30 base
  // Scaled to 0-100 for display
  const baseScore = essentialDignity.points + accidentalStrength.totalAccidental;
  const totalScore = (baseScore / 30) * 100;

  // Determine proficiency level based on total score
  let proficiencyLevel: ProficiencyLevel;
  if (totalScore >= 85) {
    proficiencyLevel = "Master";
  } else if (totalScore >= 65) {
    proficiencyLevel = "Advanced";
  } else if (totalScore >= 45) {
    proficiencyLevel = "Intermediate";
  } else {
    proficiencyLevel = "Beginner";
  }

  // Generate interpretation
  const interpretation = generateStrengthInterpretation(
    planet.name,
    essentialDignity,
    accidentalStrength,
    proficiencyLevel
  );

  return {
    planet: planet.name,
    essentialDignity,
    accidentalStrength,
    totalScore: Math.round(totalScore),
    proficiencyLevel,
    interpretation,
  };
}

/**
 * Generate interpretation text based on strength scores
 */
function generateStrengthInterpretation(
  planet: string,
  essential: EssentialDignityScore,
  accidental: AccidentalStrengthScore,
  level: ProficiencyLevel
): string {
  const strengthDescriptions: Record<ProficiencyLevel, string> = {
    Master: `${planet} is exceptionally powerful in your chart. This planet's archetypal energy is fully expressed and manifests with authority and clarity.`,
    Advanced: `${planet} is well-placed and strongly expressed. This planet's influence is prominent and generally beneficial to your life themes.`,
    Intermediate: `${planet} has moderate strength. Its influence is present but may require conscious development to fully express its potential.`,
    Beginner: `${planet} is challenged in your chart. This planet's energy may feel blocked or require extra effort to integrate positively.`,
  };

  const dignityNote =
    essential.points > 7
      ? `Its ${essential.dignity} placement in ${essential.sign} provides excellent foundational support.`
      : essential.points < 3
        ? `Its ${essential.dignity} placement in ${essential.sign} presents challenges that invite growth.`
        : `Its ${essential.dignity} placement in ${essential.sign} provides moderate support.`;

  const accidentalNote =
    accidental.totalAccidental > 15
      ? `Angular placement and supportive aspects amplify its expression.`
      : accidental.totalAccidental < 8
        ? `Cadent placement and challenging aspects may require conscious integration.`
        : `Its house placement and aspects provide balanced support.`;

  return `${strengthDescriptions[level]} ${dignityNote} ${accidentalNote}`;
}

/**
 * Calculate chart signature - the top 3 strongest planets
 */
export function calculateChartSignature(
  strengths: StrengthScore[]
): { planets: StrengthScore[]; interpretation: string } {
  const sorted = [...strengths].sort((a, b) => b.totalScore - a.totalScore);
  const topThree = sorted.slice(0, 3);

  const planetNames = topThree.map((s) => s.planet).join(", ");
  const interpretation = `Your chart signature is dominated by ${planetNames}. These three planets form the core of your psychological makeup and life themes.`;

  return {
    planets: topThree,
    interpretation,
  };
}

/**
 * Calculate life area emphasis (12 life dimensions)
 */
export interface LifeAreaEmphasis {
  area: string;
  houses: number[];
  planets: string[];
  emphasis: number; // 0-100
  interpretation: string;
}

export function calculateLifeAreaEmphasis(
  strengths: StrengthScore[],
  housePlacements: Record<string, number>
): LifeAreaEmphasis[] {
  const lifeAreas: Record<string, { houses: number[]; keywords: string }> = {
    Identity: { houses: [1], keywords: "Self, appearance, personality" },
    Resources: { houses: [2], keywords: "Finances, possessions, values" },
    Communication: { houses: [3], keywords: "Siblings, short trips, learning" },
    Family: { houses: [4], keywords: "Home, parents, foundations" },
    Creativity: { houses: [5], keywords: "Romance, children, self-expression" },
    Health: { houses: [6], keywords: "Work, service, health, routines" },
    Relationships: { houses: [7], keywords: "Partnerships, marriage, contracts" },
    Transformation: { houses: [8], keywords: "Shared resources, sexuality, death" },
    Philosophy: { houses: [9], keywords: "Travel, higher learning, beliefs" },
    Career: { houses: [10], keywords: "Public image, career, authority" },
    Friendships: { houses: [11], keywords: "Groups, hopes, community" },
    Spirituality: { houses: [12], keywords: "Solitude, spirituality, karma" },
  };

  return Object.entries(lifeAreas).map(([area, { houses }]) => {
    const planetsInArea = strengths.filter((s) => {
      const house = housePlacements[s.planet];
      return houses.includes(house);
    });

    const emphasis = Math.min(
      100,
      planetsInArea.reduce((sum, p) => sum + p.totalScore / 10, 0)
    );

    return {
      area,
      houses,
      planets: planetsInArea.map((p) => p.planet),
      emphasis: Math.round(emphasis),
      interpretation: `${area} receives ${emphasis > 50 ? "strong" : "moderate"} emphasis through ${planetsInArea.map((p) => p.planet).join(", ") || "no planets"}.`,
    };
  });
}
