import mysql from "mysql2/promise";
import { URL } from "url";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Parse DATABASE_URL
const dbUrl = new URL(process.env.DATABASE_URL);
const connection = await mysql.createConnection({
  host: dbUrl.hostname,
  user: dbUrl.username,
  password: dbUrl.password,
  database: dbUrl.pathname.slice(1),
  ssl: {
    rejectUnauthorized: false,
  },
  waitForConnections: true,
  connectionLimit: 1,
  queueLimit: 0,
});

console.log("Starting data import...");

async function importMoonAspects() {
  const moonAspects = [
    {
      date: "2026-06-03",
      time: "14:30",
      aspectType: "New Moon",
      aspectCategory: "ingress",
      moonSign: "Gemini",
      moonDegree: 12.45,
      description: "New Moon in Gemini brings fresh communication and intellectual pursuits.",
    },
    {
      date: "2026-06-10",
      time: "22:15",
      aspectType: "First Quarter",
      aspectCategory: "conjunction",
      moonSign: "Virgo",
      moonDegree: 19.87,
      description: "First Quarter Moon in Virgo encourages practical action and refinement.",
    },
    {
      date: "2026-06-18",
      time: "11:45",
      aspectType: "Full Moon",
      aspectCategory: "opposition",
      moonSign: "Sagittarius",
      moonDegree: 26.33,
      description: "Full Moon in Sagittarius illuminates truth and expansion.",
    },
    {
      date: "2026-06-25",
      time: "03:20",
      aspectType: "Last Quarter",
      aspectCategory: "square",
      moonSign: "Pisces",
      moonDegree: 2.76,
      description: "Last Quarter Moon in Pisces calls for reflection and spiritual insight.",
    },
  ];

  for (const aspect of moonAspects) {
    await connection.execute(
      "INSERT INTO moon_aspects (date, time, aspect_type, aspect_category, moon_sign, moon_degree, description, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [
        aspect.date,
        aspect.time,
        aspect.aspectType,
        aspect.aspectCategory,
        aspect.moonSign,
        aspect.moonDegree,
        aspect.description,
        "astro-seek",
      ]
    );
  }
  console.log(`✓ Imported ${moonAspects.length} moon aspects`);
}

async function importPlanetaryAspects() {
  const aspects = [
    {
      planet1: "Sun",
      planet2: "Moon",
      aspectType: "Conjunction",
      orb: 8.5,
      interpretation:
        "The Sun-Moon conjunction represents unity of conscious will and emotional nature. This aspect suggests harmony between ego and instinct.",
      strengthScore: 95,
      keywords: ["harmony", "unity", "integration", "wholeness"],
    },
    {
      planet1: "Venus",
      planet2: "Mars",
      aspectType: "Trine",
      orb: 4.2,
      interpretation:
        "Venus-Mars trine indicates natural attraction and ease in romantic and creative pursuits. Passion flows smoothly with affection.",
      strengthScore: 85,
      keywords: ["attraction", "passion", "creativity", "harmony"],
    },
    {
      planet1: "Mercury",
      planet2: "Jupiter",
      aspectType: "Square",
      orb: 6.8,
      interpretation:
        "Mercury-Jupiter square can create tension between detailed thinking and expansive vision. Communication may be grandiose or exaggerated.",
      strengthScore: 72,
      keywords: ["tension", "expansion", "communication", "learning"],
    },
    {
      planet1: "Saturn",
      planet2: "Pluto",
      aspectType: "Sextile",
      orb: 2.1,
      interpretation:
        "Saturn-Pluto sextile provides disciplined transformation and deep structural change. Power is wielded with responsibility.",
      strengthScore: 78,
      keywords: ["transformation", "discipline", "power", "structure"],
    },
    {
      planet1: "Uranus",
      planet2: "Neptune",
      aspectType: "Quincunx",
      orb: 5.3,
      interpretation:
        "Uranus-Neptune quincunx creates adjustment between innovation and spirituality. Ideals require practical grounding.",
      strengthScore: 65,
      keywords: ["innovation", "spirituality", "adjustment", "ideals"],
    },
  ];

  for (const aspect of aspects) {
    await connection.execute(
      "INSERT INTO planetary_aspects (planet1, planet2, aspect_type, orb, interpretation, strength_score, keywords, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [
        aspect.planet1,
        aspect.planet2,
        aspect.aspectType,
        aspect.orb,
        aspect.interpretation,
        aspect.strengthScore,
        JSON.stringify(aspect.keywords),
        "framework",
      ]
    );
  }
  console.log(`✓ Imported ${aspects.length} planetary aspects`);
}

async function importAsteroids() {
  const asteroids = [
    {
      name: "Amor",
      number: 1221,
      archetype: "Divine Love",
      keywords: ["unconditional love", "compassion", "spiritual connection"],
      delineation:
        "Amor represents the highest form of love—spiritual, unconditional, and transcendent. It shows where we can love without attachment.",
      glyph: "♡",
    },
    {
      name: "Amphitrite",
      number: 29,
      archetype: "Queen of the Sea",
      keywords: ["partnership", "devotion", "emotional depth"],
      delineation:
        "Amphitrite symbolizes devoted partnership and emotional commitment. She shows how we partner and the depths of emotional bonding.",
      glyph: "♆",
    },
    {
      name: "Vulkanus",
      number: 944,
      archetype: "Cosmic Forge",
      keywords: ["power", "creation", "transformation"],
      delineation:
        "Vulkanus represents raw creative power and the ability to forge new realities. It shows our capacity for transformation and manifestation.",
      glyph: "⚒",
    },
    {
      name: "Chiron",
      number: 2060,
      archetype: "The Wounded Healer",
      keywords: ["healing", "wisdom", "integration"],
      delineation:
        "Chiron represents our deepest wound and our greatest healing gift. Through our pain, we become healers for others.",
      glyph: "♃",
    },
    {
      name: "Pallas",
      number: 2,
      archetype: "Wisdom Warrior",
      keywords: ["strategy", "wisdom", "creative intelligence"],
      delineation:
        "Pallas embodies creative intelligence and strategic wisdom. She shows where we can solve problems with insight and skill.",
      glyph: "♀",
    },
  ];

  for (const asteroid of asteroids) {
    await connection.execute(
      "INSERT INTO asteroids (name, number, archetype, keywords, delineation, glyph, source) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [
        asteroid.name,
        asteroid.number,
        asteroid.archetype,
        JSON.stringify(asteroid.keywords),
        asteroid.delineation,
        asteroid.glyph,
        "framework",
      ]
    );
  }
  console.log(`✓ Imported ${asteroids.length} asteroids`);
}

async function importTechnicalLayers() {
  const layers = [
    {
      layerType: "midpoints",
      name: "Sun/Moon Midpoint",
      description: "The midpoint between Sun and Moon represents the integration of conscious and unconscious drives.",
      calculation: "(Sun longitude + Moon longitude) / 2",
      interpretation: "Shows the balance point between ego and emotion, will and instinct.",
      keywords: ["integration", "balance", "synthesis"],
    },
    {
      layerType: "fixed_stars",
      name: "Sirius",
      description: "The brightest star in the night sky, located in Canis Major.",
      calculation: "Longitude: 14° Canis Major",
      interpretation:
        "Sirius brings brilliance, fame, and spiritual illumination. It amplifies whatever it touches in the chart.",
      keywords: ["brilliance", "illumination", "fame", "spiritual"],
    },
    {
      layerType: "chart_construction",
      name: "Ascendant",
      description: "The rising sign at the moment of birth, marking the eastern horizon.",
      calculation: "Determined by exact birth time and location",
      interpretation:
        "The Ascendant represents how we appear to others and our outward personality expression.",
      keywords: ["persona", "appearance", "first impression"],
    },
    {
      layerType: "chart_construction",
      name: "Midheaven",
      description: "The highest point in the natal chart, marking the south point of the ecliptic.",
      calculation: "Determined by birth time and location",
      interpretation: "The Midheaven represents career, public image, and life direction.",
      keywords: ["career", "public image", "destiny", "vocation"],
    },
    {
      layerType: "harmonic_layers",
      name: "5th Harmonic",
      description: "Divides the zodiac into 5 equal parts, emphasizing creative expression.",
      calculation: "Divide all longitudes by 5 and reduce to 0-360°",
      interpretation:
        "The 5th harmonic reveals creative talents, artistic abilities, and romantic attractions.",
      keywords: ["creativity", "art", "romance", "expression"],
    },
  ];

  for (const layer of layers) {
    await connection.execute(
      "INSERT INTO technical_layers (layer_type, name, description, calculation, interpretation, keywords, source) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [
        layer.layerType,
        layer.name,
        layer.description,
        layer.calculation,
        layer.interpretation,
        JSON.stringify(layer.keywords),
        "framework",
      ]
    );
  }
  console.log(`✓ Imported ${layers.length} technical layers`);
}

async function importFrameworkEntries() {
  const entries = [
    // Zodiac Signs
    {
      category: "zodiac_sign",
      name: "Aries",
      keywords: ["courage", "initiative", "passion", "independence"],
      description: "The Ram - Cardinal Fire sign, ruled by Mars.",
      rulerships: "Mars",
      dignities: "Exaltation: Sun",
      shadowTraits: "Impulsive, aggressive, selfish",
      vocational: "Pioneer, entrepreneur, soldier, athlete",
      health: "Head, face, blood pressure",
      compatibility: "Leo, Sagittarius",
      interpretation:
        "Aries initiates action and brings courage to new beginnings. This sign embodies the warrior spirit and the drive to forge ahead.",
    },
    {
      category: "zodiac_sign",
      name: "Taurus",
      keywords: ["stability", "sensuality", "loyalty", "material"],
      description: "The Bull - Fixed Earth sign, ruled by Venus.",
      rulerships: "Venus",
      dignities: "Exaltation: Moon",
      shadowTraits: "Stubborn, possessive, materialistic",
      vocational: "Banker, artist, farmer, chef",
      health: "Throat, neck, thyroid",
      compatibility: "Virgo, Capricorn",
      interpretation:
        "Taurus grounds energy into material reality and builds lasting value. This sign represents sensuality, loyalty, and earthly pleasures.",
    },
    {
      category: "zodiac_sign",
      name: "Gemini",
      keywords: ["communication", "curiosity", "adaptability", "intellect"],
      description: "The Twins - Mutable Air sign, ruled by Mercury.",
      rulerships: "Mercury",
      dignities: "Exaltation: None",
      shadowTraits: "Scattered, superficial, inconsistent",
      vocational: "Writer, teacher, journalist, salesperson",
      health: "Lungs, nervous system, hands",
      compatibility: "Libra, Aquarius",
      interpretation:
        "Gemini brings communication, curiosity, and mental agility. This sign explores ideas and connects diverse perspectives.",
    },
    // Planets
    {
      category: "planet",
      name: "Sun",
      keywords: ["identity", "will", "vitality", "core self"],
      description: "The center of our solar system, representing core identity and life force.",
      rulerships: "Leo",
      dignities: "Exaltation: Aries",
      shadowTraits: "Ego, arrogance, pride",
      vocational: "Leadership, authority, creative expression",
      health: "Heart, spine, vital energy",
      compatibility: "Fire signs",
      interpretation:
        "The Sun represents your core identity, will, and life purpose. It shows where you shine and what gives you vitality.",
    },
    {
      category: "planet",
      name: "Moon",
      keywords: ["emotions", "instinct", "nurturing", "security"],
      description: "Earth's natural satellite, representing emotional nature and inner world.",
      rulerships: "Cancer",
      dignities: "Exaltation: Taurus",
      shadowTraits: "Moodiness, dependency, emotional volatility",
      vocational: "Caregiver, counselor, homemaker",
      health: "Stomach, breasts, digestion",
      compatibility: "Water signs",
      interpretation:
        "The Moon represents your emotional nature, instincts, and need for security. It shows how you process feelings and nurture.",
    },
    {
      category: "planet",
      name: "Mercury",
      keywords: ["communication", "intellect", "commerce", "adaptability"],
      description: "The messenger planet, representing mind and communication.",
      rulerships: "Gemini, Virgo",
      dignities: "Exaltation: Virgo",
      shadowTraits: "Deception, nervousness, superficiality",
      vocational: "Writer, speaker, trader, teacher",
      health: "Nervous system, hands, lungs",
      compatibility: "Air signs",
      interpretation:
        "Mercury represents your mind, communication style, and how you process information. It governs learning and commerce.",
    },
    // Houses
    {
      category: "house",
      name: "1st House",
      keywords: ["self", "appearance", "personality", "identity"],
      description: "The house of self, ruled by the Ascendant.",
      rulerships: "Aries",
      dignities: "Angular house",
      shadowTraits: "Self-centeredness, vanity",
      vocational: "Self-employment, personal branding",
      health: "Overall vitality and physical appearance",
      compatibility: "Personal development",
      interpretation:
        "The 1st House represents how you appear to the world and your personal identity. Planets here strongly influence your personality.",
    },
    {
      category: "house",
      name: "7th House",
      keywords: ["partnership", "marriage", "relationships", "contracts"],
      description: "The house of partnership, ruled by the Descendant.",
      rulerships: "Libra",
      dignities: "Angular house",
      shadowTraits: "Codependency, people-pleasing",
      vocational: "Counseling, mediation, partnerships",
      health: "Kidneys, lower back",
      compatibility: "Relationship dynamics",
      interpretation:
        "The 7th House governs marriage, partnerships, and open enemies. It shows the qualities you seek in others.",
    },
    {
      category: "house",
      name: "10th House",
      keywords: ["career", "public image", "authority", "achievement"],
      description: "The house of career and public standing, ruled by the Midheaven.",
      rulerships: "Capricorn",
      dignities: "Angular house",
      shadowTraits: "Workaholism, status obsession",
      vocational: "Leadership, public roles, authority",
      health: "Bones, knees, career stress",
      compatibility: "Professional development",
      interpretation:
        "The 10th House represents career, public image, and life direction. Planets here influence your professional path and reputation.",
    },
  ];

  for (const entry of entries) {
    await connection.execute(
      "INSERT INTO framework_entries (category, name, keywords, description, rulerships, dignities, shadow_traits, vocational, health, compatibility, interpretation, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [
        entry.category,
        entry.name,
        JSON.stringify(entry.keywords),
        entry.description,
        entry.rulerships,
        entry.dignities,
        entry.shadowTraits,
        entry.vocational,
        entry.health,
        entry.compatibility,
        entry.interpretation,
        "framework",
      ]
    );
  }
  console.log(`✓ Imported ${entries.length} framework entries`);
}

async function importSynastryOverlays() {
  const overlays = [
    {
      innerChartName: "Jenny",
      outerChartName: "Jimmy",
      planetName: "Venus",
      innerHouse: 7,
      outerHouse: 7,
      interpretation: "Jimmy's Venus in Jenny's 7th House indicates romantic attraction and desire for partnership.",
      direction: "outer_to_inner",
    },
    {
      innerChartName: "Jenny",
      outerChartName: "Jimmy",
      planetName: "Mars",
      innerHouse: 8,
      outerHouse: 8,
      interpretation: "Jimmy's Mars in Jenny's 8th House brings passion, intensity, and deep transformation to the relationship.",
      direction: "outer_to_inner",
    },
    {
      innerChartName: "Jenny",
      outerChartName: "Jimmy",
      planetName: "Sun",
      innerHouse: 1,
      outerHouse: 1,
      interpretation: "Jimmy's Sun in Jenny's 1st House illuminates her identity and brings vitality to how she presents herself.",
      direction: "outer_to_inner",
    },
    {
      innerChartName: "Jenny",
      outerChartName: "Jimmy",
      planetName: "Moon",
      innerHouse: 4,
      outerHouse: 4,
      interpretation: "Jenny's Moon in Jimmy's 4th House creates emotional security and a sense of home in the relationship.",
      direction: "inner_to_outer",
    },
    {
      innerChartName: "Jenny",
      outerChartName: "Jimmy",
      planetName: "Mercury",
      innerHouse: 3,
      outerHouse: 3,
      interpretation: "Jenny's Mercury in Jimmy's 3rd House facilitates communication and intellectual connection.",
      direction: "inner_to_outer",
    },
  ];

  for (const overlay of overlays) {
    await connection.execute(
      "INSERT INTO synastry_overlays (inner_chart_name, outer_chart_name, planet_name, inner_house, outer_house, interpretation, direction, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [
        overlay.innerChartName,
        overlay.outerChartName,
        overlay.planetName,
        overlay.innerHouse,
        overlay.outerHouse,
        overlay.interpretation,
        overlay.direction,
        "framework",
      ]
    );
  }
  console.log(`✓ Imported ${overlays.length} synastry overlays`);
}

try {
  await importMoonAspects();
  await importPlanetaryAspects();
  await importAsteroids();
  await importTechnicalLayers();
  await importFrameworkEntries();
  await importSynastryOverlays();
  console.log("\n✓ All data imported successfully!");
} catch (error) {
  console.error("Error during import:", error);
} finally {
  await connection.end();
}
