import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import {
  calculatePlanetaryPositions,
  calculateHouseCusps,
  getPlanetHouse,
  calculateAspect,
  type PlanetaryPosition,
  type Aspect,
} from "../ephemeris";
import {
  calculatePlanetaryStrength,
  calculateChartSignature,
  calculateLifeAreaEmphasis,
  type StrengthScore,
  type LifeAreaEmphasis,
} from "../strength-calculator";

/**
 * Chart data with planetary positions and house placements
 */
export interface ChartData {
  birthDate: string;
  birthTime: string;
  latitude: number;
  longitude: number;
  timezone: number;
  planets: (PlanetaryPosition & { house: number })[];
  houseCusps: number[];
  aspects: Array<{
    planet1: string;
    planet2: string;
    aspect: Aspect;
  }>;
}

export const ephemerisRouter = router({
  /**
   * Calculate complete natal chart with strength scores
   */
  calculateChartWithStrength: publicProcedure
    .input(
      z.object({
        year: z.number().int().min(1900).max(2100),
        month: z.number().int().min(1).max(12),
        day: z.number().int().min(1).max(31),
        hour: z.number().int().min(0).max(23),
        minute: z.number().int().min(0).max(59),
        second: z.number().int().min(0).max(59),
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        timezone: z.number().min(-12).max(14),
      })
    )
    .query(async ({ input }) => {
      try {
        // Calculate planetary positions
        const planets = calculatePlanetaryPositions(
          input.year,
          input.month,
          input.day,
          input.hour,
          input.minute,
          input.second,
          input.timezone
        );

        // Calculate house cusps
        const houseCusps = calculateHouseCusps(
          input.year,
          input.month,
          input.day,
          input.hour,
          input.minute,
          input.second,
          input.latitude,
          input.longitude,
          input.timezone
        );

        // Add house placements to planets
        const planetsWithHouses = planets.map((planet) => ({
          ...planet,
          house: getPlanetHouse(planet.longitude, houseCusps),
        }));

        // Calculate aspects between planets
        const aspects: Record<string, Array<{ planet: string; type: string; power: number }>> = {};
        planetsWithHouses.forEach((p1) => {
          aspects[p1.name] = [];
          planetsWithHouses.forEach((p2) => {
            if (p1.name !== p2.name) {
              const aspect = calculateAspect(p1.longitude, p2.longitude);
              if (aspect) {
                aspects[p1.name].push({
                  planet: p2.name,
                  type: aspect.type,
                  power: aspect.power,
                });
              }
            }
          });
        });

        // Calculate house placements map
        const housePlacements: Record<string, number> = {};
        planetsWithHouses.forEach((planet) => {
          housePlacements[planet.name] = planet.house;
        });

        // Calculate strength scores
        const strengths: StrengthScore[] = planetsWithHouses.map((planet) => {
          const planetAspects = aspects[planet.name] || [];
          return calculatePlanetaryStrength(planet, planet.house, planetAspects);
        });

        // Calculate chart signature
        const signature = calculateChartSignature(strengths);

        // Calculate life area emphasis
        const lifeAreas = calculateLifeAreaEmphasis(strengths, housePlacements);

        return {
          success: true,
          data: {
            birthDate: `${input.year}-${String(input.month).padStart(2, "0")}-${String(input.day).padStart(2, "0")}`,
            birthTime: `${String(input.hour).padStart(2, "0")}:${String(input.minute).padStart(2, "0")}:${String(input.second).padStart(2, "0")}`,
            latitude: input.latitude,
            longitude: input.longitude,
            timezone: input.timezone,
            planets: planetsWithHouses,
            houseCusps: houseCusps,
            strengths: strengths,
            signature: signature,
            lifeAreas: lifeAreas,
          },
        };
      } catch (error) {
        console.error("Error calculating chart with strength:", error);
        return {
          success: false,
          error: error instanceof Error ? error.message : "Unknown error occurred",
        };
      }
    }),

  /**
   * Calculate a complete natal chart
   */
  calculateChart: publicProcedure
    .input(
      z.object({
        year: z.number().int().min(1900).max(2100),
        month: z.number().int().min(1).max(12),
        day: z.number().int().min(1).max(31),
        hour: z.number().int().min(0).max(23),
        minute: z.number().int().min(0).max(59),
        second: z.number().int().min(0).max(59),
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        timezone: z.number().min(-12).max(14),
      })
    )
    .query(async ({ input }) => {
      try {
        // Calculate planetary positions
        const planets = calculatePlanetaryPositions(
          input.year,
          input.month,
          input.day,
          input.hour,
          input.minute,
          input.second,
          input.timezone
        );

        // Calculate house cusps
        const houseCusps = calculateHouseCusps(
          input.year,
          input.month,
          input.day,
          input.hour,
          input.minute,
          input.second,
          input.latitude,
          input.longitude,
          input.timezone
        );

        // Add house placements to planets
        const planetsWithHouses = planets.map((planet) => ({
          ...planet,
          house: getPlanetHouse(planet.longitude, houseCusps),
        }));

        // Calculate aspects between planets
        const aspects: Array<{
          planet1: string;
          planet2: string;
          aspect: Aspect;
        }> = [];

        for (let i = 0; i < planetsWithHouses.length; i++) {
          for (let j = i + 1; j < planetsWithHouses.length; j++) {
            const aspect = calculateAspect(
              planetsWithHouses[i].longitude,
              planetsWithHouses[j].longitude
            );

            if (aspect) {
              aspects.push({
                planet1: planetsWithHouses[i].name,
                planet2: planetsWithHouses[j].name,
                aspect: aspect,
              });
            }
          }
        }

        // Sort aspects by power (strongest first)
        aspects.sort((a, b) => b.aspect.power - a.aspect.power);

        return {
          success: true,
          data: {
            birthDate: `${input.year}-${String(input.month).padStart(2, "0")}-${String(input.day).padStart(2, "0")}`,
            birthTime: `${String(input.hour).padStart(2, "0")}:${String(input.minute).padStart(2, "0")}:${String(input.second).padStart(2, "0")}`,
            latitude: input.latitude,
            longitude: input.longitude,
            timezone: input.timezone,
            planets: planetsWithHouses,
            houseCusps: houseCusps,
            aspects: aspects,
          } as ChartData,
        };
      } catch (error) {
        console.error("Error calculating chart:", error);
        return {
          success: false,
          error: error instanceof Error ? error.message : "Unknown error occurred",
        };
      }
    }),

  /**
   * Calculate only planetary positions (faster for updates)
   */
  calculatePlanets: publicProcedure
    .input(
      z.object({
        year: z.number().int(),
        month: z.number().int(),
        day: z.number().int(),
        hour: z.number().int(),
        minute: z.number().int(),
        second: z.number().int(),
        timezone: z.number(),
      })
    )
    .query(({ input }) => {
      try {
        const planets = calculatePlanetaryPositions(
          input.year,
          input.month,
          input.day,
          input.hour,
          input.minute,
          input.second,
          input.timezone
        );

        return {
          success: true,
          data: planets,
        };
      } catch (error) {
        console.error("Error calculating planets:", error);
        return {
          success: false,
          error: error instanceof Error ? error.message : "Unknown error",
        };
      }
    }),

  /**
   * Calculate only house cusps
   */
  calculateHouses: publicProcedure
    .input(
      z.object({
        year: z.number().int(),
        month: z.number().int(),
        day: z.number().int(),
        hour: z.number().int(),
        minute: z.number().int(),
        second: z.number().int(),
        latitude: z.number(),
        longitude: z.number(),
        timezone: z.number(),
      })
    )
    .query(({ input }) => {
      try {
        const houseCusps = calculateHouseCusps(
          input.year,
          input.month,
          input.day,
          input.hour,
          input.minute,
          input.second,
          input.latitude,
          input.longitude,
          input.timezone
        );

        return {
          success: true,
          data: houseCusps,
        };
      } catch (error) {
        console.error("Error calculating houses:", error);
        return {
          success: false,
          error: error instanceof Error ? error.message : "Unknown error",
        };
      }
    }),
});
