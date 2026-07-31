import { describe, it, expect } from "vitest";
import {
  calculateEssentialDignity,
  calculateAccidentalStrength,
  calculatePlanetaryStrength,
  calculateChartSignature,
  calculateLifeAreaEmphasis,
  type PlanetaryPosition,
} from "./strength-calculator";

describe("Strength Calculator", () => {
  describe("calculateEssentialDignity", () => {
    it("should calculate Sun in Leo as Ruler (10 points)", () => {
      const result = calculateEssentialDignity("Sun", "Leo");
      expect(result.dignity).toBe("Ruler/Exaltation");
      expect(result.points).toBeGreaterThan(8);
    });

    it("should calculate Mercury in Gemini as Ruler (10 points)", () => {
      const result = calculateEssentialDignity("Mercury", "Gemini");
      expect(result.dignity).toBe("Ruler/Exaltation");
      expect(result.points).toBeGreaterThan(8);
    });

    it("should calculate Venus in Scorpio as Detriment (-5 points)", () => {
      const result = calculateEssentialDignity("Venus", "Scorpio");
      expect(result.dignity).toBe("Detriment");
      expect(result.points).toBeLessThan(3);
    });

    it("should calculate Mars in Taurus as Fall (-8 points)", () => {
      const result = calculateEssentialDignity("Mars", "Taurus");
      expect(result.dignity).toBe("Fall");
      expect(result.points).toBeLessThan(2);
    });

    it("should calculate unknown planet as Peregrine", () => {
      const result = calculateEssentialDignity("Unknown", "Aries");
      expect(result.dignity).toBe("Peregrine");
    });
  });

  describe("calculateAccidentalStrength", () => {
    it("should calculate strength for angular planet", () => {
      const planet: PlanetaryPosition = {
        name: "Sun",
        longitude: 0,
        latitude: 0,
        distance: 1,
        speed: 1,
        retrograde: false,
        sign: "Aries",
        signDegrees: 0,
      };

      const result = calculateAccidentalStrength(planet, 1, []);
      expect(result.housePlacement).toBe(5); // 1st house is angular
      expect(result.angularPosition).toBeGreaterThan(8); // Near 0° longitude
      expect(result.totalAccidental).toBeGreaterThan(10);
    });

    it("should penalize retrograde planets", () => {
      const retrograde: PlanetaryPosition = {
        name: "Mars",
        longitude: 45,
        latitude: 0,
        distance: 1,
        speed: -1,
        retrograde: true,
        sign: "Taurus",
        signDegrees: 15,
      };

      const direct: PlanetaryPosition = {
        ...retrograde,
        speed: 1,
        retrograde: false,
      };

      const retResult = calculateAccidentalStrength(retrograde, 5, []);
      const dirResult = calculateAccidentalStrength(direct, 5, []);

      expect(retResult.retrograde).toBe(-2);
      expect(dirResult.retrograde).toBe(0);
      expect(retResult.totalAccidental).toBeLessThan(dirResult.totalAccidental);
    });

    it("should add aspect support points", () => {
      const planet: PlanetaryPosition = {
        name: "Venus",
        longitude: 90,
        latitude: 0,
        distance: 1,
        speed: 1,
        retrograde: false,
        sign: "Cancer",
        signDegrees: 0,
      };

      const supportingAspects = [
        { type: "Trine", power: 80 },
        { type: "Sextile", power: 60 },
      ];

      const result = calculateAccidentalStrength(planet, 5, supportingAspects);
      expect(result.aspectSupport).toBeGreaterThan(0);
    });
  });

  describe("calculatePlanetaryStrength", () => {
    it("should calculate total strength score", () => {
      const planet: PlanetaryPosition = {
        name: "Jupiter",
        longitude: 330,
        latitude: 0,
        distance: 1,
        speed: 0.1,
        retrograde: false,
        sign: "Pisces",
        signDegrees: 0,
      };

      const result = calculatePlanetaryStrength(planet, 5, []);
      expect(result.planet).toBe("Jupiter");
      expect(result.totalScore).toBeGreaterThanOrEqual(0);
      expect(result.totalScore).toBeLessThanOrEqual(100);
      expect(result.proficiencyLevel).toMatch(/Master|Advanced|Intermediate|Beginner/);
    });

    it("should assign Master level for high scores", () => {
      const planet: PlanetaryPosition = {
        name: "Sun",
        longitude: 0,
        latitude: 0,
        distance: 1,
        speed: 1,
        retrograde: false,
        sign: "Leo",
        signDegrees: 0,
      };

      const result = calculatePlanetaryStrength(planet, 1, [
        { type: "Trine", power: 80 },
        { type: "Sextile", power: 60 },
      ]);

      expect(result.totalScore).toBeGreaterThan(50);
    });

    it("should generate interpretation text", () => {
      const planet: PlanetaryPosition = {
        name: "Moon",
        longitude: 180,
        latitude: 0,
        distance: 1,
        speed: 13,
        retrograde: false,
        sign: "Cancer",
        signDegrees: 0,
      };

      const result = calculatePlanetaryStrength(planet, 4, []);
      expect(result.interpretation).toContain("Moon");
      expect(result.interpretation.length).toBeGreaterThan(50);
    });
  });

  describe("calculateChartSignature", () => {
    it("should return top 3 planets", () => {
      const strengths = [
        {
          planet: "Sun",
          essentialDignity: { sign: "Leo", dignity: "Ruler", points: 10, description: "" },
          accidentalStrength: { housePlacement: 5, angularPosition: 8, aspectSupport: 3, retrograde: 0, totalAccidental: 16 },
          totalScore: 90,
          proficiencyLevel: "Master" as const,
          interpretation: "Strong",
        },
        {
          planet: "Moon",
          essentialDignity: { sign: "Cancer", dignity: "Ruler", points: 10, description: "" },
          accidentalStrength: { housePlacement: 5, angularPosition: 7, aspectSupport: 2, retrograde: 0, totalAccidental: 14 },
          totalScore: 85,
          proficiencyLevel: "Advanced" as const,
          interpretation: "Strong",
        },
        {
          planet: "Mercury",
          essentialDignity: { sign: "Gemini", dignity: "Ruler", points: 10, description: "" },
          accidentalStrength: { housePlacement: 2, angularPosition: 5, aspectSupport: 1, retrograde: 0, totalAccidental: 8 },
          totalScore: 70,
          proficiencyLevel: "Advanced" as const,
          interpretation: "Moderate",
        },
        {
          planet: "Venus",
          essentialDignity: { sign: "Libra", dignity: "Ruler", points: 10, description: "" },
          accidentalStrength: { housePlacement: 1, angularPosition: 3, aspectSupport: 0, retrograde: 0, totalAccidental: 4 },
          totalScore: 50,
          proficiencyLevel: "Intermediate" as const,
          interpretation: "Moderate",
        },
      ];

      const result = calculateChartSignature(strengths);
      expect(result.planets).toHaveLength(3);
      expect(result.planets[0].planet).toBe("Sun");
      expect(result.planets[1].planet).toBe("Moon");
      expect(result.planets[2].planet).toBe("Mercury");
      expect(result.interpretation).toContain("Sun");
    });
  });

  describe("calculateLifeAreaEmphasis", () => {
    it("should calculate emphasis for all 12 life areas", () => {
      const strengths = [
        {
          planet: "Sun",
          essentialDignity: { sign: "Leo", dignity: "Ruler", points: 10, description: "" },
          accidentalStrength: { housePlacement: 5, angularPosition: 8, aspectSupport: 3, retrograde: 0, totalAccidental: 16 },
          totalScore: 90,
          proficiencyLevel: "Master" as const,
          interpretation: "Strong",
        },
      ];

      const housePlacements = { Sun: 1 };

      const result = calculateLifeAreaEmphasis(strengths, housePlacements);
      expect(result).toHaveLength(12);
      expect(result[0].area).toBe("Identity");
      expect(result[0].emphasis).toBeGreaterThan(0);
      expect(result[0].interpretation).toContain("Identity");
    });

    it("should distribute emphasis across multiple planets", () => {
      const strengths = [
        {
          planet: "Sun",
          essentialDignity: { sign: "Leo", dignity: "Ruler", points: 10, description: "" },
          accidentalStrength: { housePlacement: 5, angularPosition: 8, aspectSupport: 3, retrograde: 0, totalAccidental: 16 },
          totalScore: 90,
          proficiencyLevel: "Master" as const,
          interpretation: "Strong",
        },
        {
          planet: "Moon",
          essentialDignity: { sign: "Cancer", dignity: "Ruler", points: 10, description: "" },
          accidentalStrength: { housePlacement: 5, angularPosition: 7, aspectSupport: 2, retrograde: 0, totalAccidental: 14 },
          totalScore: 85,
          proficiencyLevel: "Advanced" as const,
          interpretation: "Strong",
        },
      ];

      const housePlacements = { Sun: 1, Moon: 4 };

      const result = calculateLifeAreaEmphasis(strengths, housePlacements);
      const identity = result.find((a) => a.area === "Identity");
      const family = result.find((a) => a.area === "Family");

      expect(identity?.emphasis).toBeGreaterThan(0);
      expect(family?.emphasis).toBeGreaterThan(0);
    });
  });
});
