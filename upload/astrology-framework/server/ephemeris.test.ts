import { describe, it, expect, beforeAll } from "vitest";
import {
  calculatePlanetaryPositions,
  calculateHouseCusps,
  getPlanetHouse,
  calculateAspect,
} from "./ephemeris";

describe("Ephemeris Calculations", () => {
  // Test data: Birth chart for January 1, 2000, 12:00 PM UTC
  // Location: Greenwich Observatory (0°, 51.48°N)
  const testDate = {
    year: 2000,
    month: 1,
    day: 1,
    hour: 12,
    minute: 0,
    second: 0,
    latitude: 51.48,
    longitude: 0,
    timezone: 0,
  };

  describe("calculatePlanetaryPositions", () => {
    it("should calculate planetary positions for a given date and time", () => {
      const positions = calculatePlanetaryPositions(
        testDate.year,
        testDate.month,
        testDate.day,
        testDate.hour,
        testDate.minute,
        testDate.second,
        testDate.timezone
      );

      // Should return 10 planets (Sun through Pluto)
      expect(positions.length).toBe(10);

      // Check that all planets have required properties
      positions.forEach((planet) => {
        expect(planet.name).toBeDefined();
        expect(typeof planet.longitude).toBe("number");
        expect(typeof planet.latitude).toBe("number");
        expect(typeof planet.distance).toBe("number");
        expect(typeof planet.speed).toBe("number");
        expect(typeof planet.retrograde).toBe("boolean");
        expect(planet.sign).toBeDefined();
        expect(typeof planet.signDegrees).toBe("number");
      });
    });

    it("should have valid longitude values between 0 and 360", () => {
      const positions = calculatePlanetaryPositions(
        testDate.year,
        testDate.month,
        testDate.day,
        testDate.hour,
        testDate.minute,
        testDate.second,
        testDate.timezone
      );

      positions.forEach((planet) => {
        expect(planet.longitude).toBeGreaterThanOrEqual(0);
        expect(planet.longitude).toBeLessThanOrEqual(360);
      });
    });

    it("should have valid zodiac signs", () => {
      const positions = calculatePlanetaryPositions(
        testDate.year,
        testDate.month,
        testDate.day,
        testDate.hour,
        testDate.minute,
        testDate.second,
        testDate.timezone
      );

      const validSigns = [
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

      positions.forEach((planet) => {
        expect(validSigns).toContain(planet.sign);
      });
    });

    it("should have sign degrees between 0 and 30", () => {
      const positions = calculatePlanetaryPositions(
        testDate.year,
        testDate.month,
        testDate.day,
        testDate.hour,
        testDate.minute,
        testDate.second,
        testDate.timezone
      );

      positions.forEach((planet) => {
        expect(planet.signDegrees).toBeGreaterThanOrEqual(0);
        expect(planet.signDegrees).toBeLessThan(30);
      });
    });

    it("should identify the Sun as the first planet", () => {
      const positions = calculatePlanetaryPositions(
        testDate.year,
        testDate.month,
        testDate.day,
        testDate.hour,
        testDate.minute,
        testDate.second,
        testDate.timezone
      );

      expect(positions[0].name).toBe("Sun");
    });

    it("should identify the Moon as the second planet", () => {
      const positions = calculatePlanetaryPositions(
        testDate.year,
        testDate.month,
        testDate.day,
        testDate.hour,
        testDate.minute,
        testDate.second,
        testDate.timezone
      );

      expect(positions[1].name).toBe("Moon");
    });
  });

  describe("calculateHouseCusps", () => {
    it("should calculate 12 house cusps", () => {
      const cusps = calculateHouseCusps(
        testDate.year,
        testDate.month,
        testDate.day,
        testDate.hour,
        testDate.minute,
        testDate.second,
        testDate.latitude,
        testDate.longitude,
        testDate.timezone
      );

      expect(cusps.length).toBe(12);
    });

    it("should have valid longitude values for house cusps", () => {
      const cusps = calculateHouseCusps(
        testDate.year,
        testDate.month,
        testDate.day,
        testDate.hour,
        testDate.minute,
        testDate.second,
        testDate.latitude,
        testDate.longitude,
        testDate.timezone
      );

      cusps.forEach((cusp) => {
        expect(typeof cusp).toBe("number");
        expect(cusp).toBeGreaterThanOrEqual(0);
        expect(cusp).toBeLessThanOrEqual(360);
      });
    });
  });

  describe("getPlanetHouse", () => {
    it("should determine which house a planet is in", () => {
      const cusps = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

      // Planet at 15 degrees should be in house 1
      expect(getPlanetHouse(15, cusps)).toBe(1);

      // Planet at 45 degrees should be in house 2
      expect(getPlanetHouse(45, cusps)).toBe(2);

      // Planet at 180 degrees should be in house 7
      expect(getPlanetHouse(180, cusps)).toBe(7);
    });

    it("should handle wraparound at 0/360 degrees", () => {
      const cusps = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

      // Planet at 350 degrees should be in house 12
      expect(getPlanetHouse(350, cusps)).toBe(12);
    });
  });

  describe("calculateAspect", () => {
    it("should detect a conjunction (0 degrees)", () => {
      const aspect = calculateAspect(0, 5);

      expect(aspect).not.toBeNull();
      expect(aspect?.type).toBe("Conjunction");
      expect(aspect?.orb).toBeLessThanOrEqual(8);
    });

    it("should detect a square (90 degrees)", () => {
      const aspect = calculateAspect(0, 90);

      expect(aspect).not.toBeNull();
      expect(aspect?.type).toBe("Square");
    });

    it("should detect a trine (120 degrees)", () => {
      const aspect = calculateAspect(0, 120);

      expect(aspect).not.toBeNull();
      expect(aspect?.type).toBe("Trine");
    });

    it("should detect an opposition (180 degrees)", () => {
      const aspect = calculateAspect(0, 180);

      expect(aspect).not.toBeNull();
      expect(aspect?.type).toBe("Opposition");
    });

    it("should detect a sextile (60 degrees)", () => {
      const aspect = calculateAspect(0, 60);

      expect(aspect).not.toBeNull();
      expect(aspect?.type).toBe("Sextile");
    });

    it("should return null for no major aspect", () => {
      const aspect = calculateAspect(0, 45);

      expect(aspect).toBeNull();
    });

    it("should calculate orb correctly", () => {
      const aspect = calculateAspect(0, 88); // 2 degrees from perfect square

      expect(aspect).not.toBeNull();
      expect(aspect?.type).toBe("Square");
      expect(aspect?.orb).toBe(2);
    });

    it("should calculate power based on orb", () => {
      const perfectAspect = calculateAspect(0, 90); // Perfect square
      const wideAspect = calculateAspect(0, 96); // 6 degree orb

      expect(perfectAspect?.power).toBeGreaterThan(wideAspect?.power || 0);
    });

    it("should handle wraparound at 0/360 degrees", () => {
      const aspect = calculateAspect(350, 10); // 20 degrees apart

      expect(aspect).toBeNull(); // No major aspect at 20 degrees
    });
  });
});
