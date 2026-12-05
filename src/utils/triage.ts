import { HazardCategory, MunicipalDepartment, SeverityLevel, HazardReport } from '../types';

/**
 * Calculates great-circle distance between two GPS coordinates using Haversine formula (returns meters)
 */
export function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Earth radius in meters
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * Tokenizes and normalizes text for keyword / semantic overlap
 */
function tokenizeText(text: string): Set<string> {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);
  return new Set(cleaned);
}

/**
 * Calculates Jaccard similarity coefficient between two strings (0.0 to 1.0)
 */
export function calculateTextSimilarity(text1: string, text2: string): number {
  const setA = tokenizeText(text1);
  const setB = tokenizeText(text2);

  if (setA.size === 0 || setB.size === 0) return 0;

  let intersectionCount = 0;
  for (const token of setA) {
    if (setB.has(token)) {
      intersectionCount++;
    }
  }

  const unionCount = setA.size + setB.size - intersectionCount;
  return unionCount === 0 ? 0 : intersectionCount / unionCount;
}

/**
 * AI-assisted text classifier for hazard categories, severity, and responsible LGU department
 */
export function classifyHazardDescription(text: string): {
  category: HazardCategory;
  confidence: number;
  suggestedDepartment: MunicipalDepartment;
  suggestedSeverity: SeverityLevel;
} {
  const lower = text.toLowerCase();

  // Keyword lexicons with English & Filipino terms common in Philippine local governance
  const categoriesMap: {
    category: HazardCategory;
    department: MunicipalDepartment;
    keywords: string[];
    criticalKeywords: string[];
  }[] = [
    {
      category: 'ELECTRICAL_HAZARD',
      department: 'Rizal Electric & Municipal Lighting Division',
      keywords: [
        'electric',
        'kuryente',
        'poste',
        'wire',
        'cable',
        'transformer',
        'spark',
        'dangling',
        'ground',
        'live wire',
        'electric post',
        'kable',
        'poste ng ilaw',
      ],
      criticalKeywords: ['spark', 'apoy', 'live wire', 'nakakuryente', 'burning', 'bagsak na poste'],
    },
    {
      category: 'FLOODING',
      department: 'Montalban Disaster Risk Reduction & Management Office (MDRRMO)',
      keywords: [
        'flood',
        'baha',
        'drainage',
        'gutter',
        'overflow',
        'canal',
        'kanal',
        'impassable',
        'deep water',
        'submerged',
        'tubig',
        'kulang sa daluyan',
        'wawa',
        'ilog',
      ],
      criticalKeywords: ['chest deep', 'impassable', 'rescue', 'lumulubog', 'lagpas tao', 'overflowing river', 'wawa dam'],
    },
    {
      category: 'ROAD_HAZARD',
      department: 'Montalban Municipal Engineering Office (MEO)',
      keywords: [
        'pothole',
        'lubak',
        'road',
        'crack',
        'asphalt',
        'concrete',
        'pavement',
        'sinkhole',
        'butas',
        'kalsada',
        'dalan',
        'uneven',
        'bitak',
      ],
      criticalKeywords: ['sinkhole', 'collapsed road', 'bumigay', 'malaking bitak', 'motorcycle accident'],
    },
    {
      category: 'STREETLIGHT_DEFECT',
      department: 'Rizal Electric & Municipal Lighting Division',
      keywords: [
        'streetlight',
        'street light',
        'ilaw',
        'poste',
        'dark',
        'dilim',
        'patay ang ilaw',
        'busted bulb',
        'undervehicle light',
        'lamp post',
      ],
      criticalKeywords: ['pitch black', 'accident prone', 'holdap', 'dangerous intersection'],
    },
    {
      category: 'WATER_LEAK',
      department: 'Rodriguez Public Works & Infrastructure Office',
      keywords: [
        'burst pipe',
        'tubo',
        'manila water',
        'water district',
        'water leak',
        'tulo',
        'tumagas',
        'pressure',
        'water main',
        'leaking pipe',
      ],
      criticalKeywords: ['gusher', 'flooding road', 'massive rupture', 'washed out'],
    },
    {
      category: 'FALLEN_DEBRIS',
      department: 'Montalban Environmental & Waste Management Office',
      keywords: [
        'tree',
        'puno',
        'branch',
        'debris',
        'sangay',
        'harang',
        'obstruction',
        'signboard',
        'tumba',
        'nagbara',
        'basura',
        'landslide',
        'guho',
      ],
      criticalKeywords: ['blocked both lanes', 'crushed car', 'tumbang puno', 'live wire tangle', 'landslide'],
    },
  ];

  let bestMatch: HazardCategory = 'OTHER';
  let bestDept: MunicipalDepartment = 'Montalban Municipal Engineering Office (MEO)';
  let highestScore = 0;
  let hasCriticalTrigger = false;

  for (const item of categoriesMap) {
    let score = 0;
    for (const kw of item.keywords) {
      if (lower.includes(kw)) {
        score += 1;
      }
    }
    for (const crit of item.criticalKeywords) {
      if (lower.includes(crit)) {
        score += 2.5;
        hasCriticalTrigger = true;
      }
    }
    if (score > highestScore) {
      highestScore = score;
      bestMatch = item.category;
      bestDept = item.department;
    }
  }

  // Calculate normalized confidence
  const confidence = Math.min(0.96, Math.max(0.45, 0.5 + highestScore * 0.12));

  // Determine severity
  let severity: SeverityLevel = 'MEDIUM';
  if (hasCriticalTrigger || highestScore >= 3.5) {
    severity = 'CRITICAL';
  } else if (highestScore >= 2) {
    severity = 'HIGH';
  } else if (highestScore <= 0.8) {
    severity = 'LOW';
  }

  return {
    category: bestMatch,
    confidence: Number(confidence.toFixed(2)),
    suggestedDepartment: bestDept,
    suggestedSeverity: severity,
  };
}

/**
 * Detects if a new report is likely a duplicate of an existing unresolved report.
 * Criteria: Proximity <= 180 meters AND (same category OR high text similarity >= 0.28).
 */
export function detectDuplicateReport(
  candidate: {
    title: string;
    description: string;
    category: HazardCategory;
    lat: number;
    lng: number;
  },
  existingReports: HazardReport[]
): {
  isDuplicate: boolean;
  match?: HazardReport;
  distanceMeters: number;
  similarityScore: number;
  reason: string;
} {
  const unresolved = existingReports.filter(
    (r) => r.status !== 'RESOLVED' && r.status !== 'Resolved' && r.status !== 'MERGED_DUPLICATE'
  );

  let closestMatch: HazardReport | null = null;
  let minDistance = Infinity;
  let bestSimilarity = 0;

  const candidateCombined = `${candidate.title} ${candidate.description}`;

  for (const report of unresolved) {
    const dist = calculateHaversineDistance(
      candidate.lat,
      candidate.lng,
      report.location.lat,
      report.location.lng
    );

    const reportCombined = `${report.title} ${report.description}`;
    const similarity = calculateTextSimilarity(candidateCombined, reportCombined);

    // Distance threshold: 180 meters
    if (dist <= 180) {
      const isSameCategory = candidate.category === report.category;
      const isHighSimilarity = similarity >= 0.25;

      if (isSameCategory || isHighSimilarity) {
        if (dist < minDistance) {
          minDistance = dist;
          bestSimilarity = similarity;
          closestMatch = report;
        }
      }
    }
  }

  if (closestMatch) {
    return {
      isDuplicate: true,
      match: closestMatch,
      distanceMeters: minDistance,
      similarityScore: Number(bestSimilarity.toFixed(2)),
      reason: `Matches ticket ${closestMatch.ticketNumber} within ${minDistance}m (${closestMatch.location.streetOrLandmark}) with category match.`,
    };
  }

  return {
    isDuplicate: false,
    distanceMeters: 0,
    similarityScore: 0,
    reason: 'No overlapping reports detected within 180m radius.',
  };
}

/**
 * Generates an official iUlat Montalban ticket ID (e.g. IUM-2026-0145)
 */
export function generateTicketNumber(seq: number): string {
  const padded = String(seq).padStart(4, '0');
  return `IUM-2026-${padded}`;
}

/**
 * Calculates SLA remaining hours and alert thresholds
 */
export function calculateSLAStatus(report: HazardReport): {
  isBreached: boolean;
  isApproaching: boolean;
  hoursElapsed: number;
  hoursRemaining: number;
  maxAllowedHours: number;
} {
  // Max resolution window in hours based on severity
  const slaHoursBySeverity: Record<SeverityLevel, number> = {
    CRITICAL: 12,
    HIGH: 24,
    MEDIUM: 48,
    LOW: 96,
  };

  const maxAllowedHours = slaHoursBySeverity[report.severity] || 48;
  const createdDate = new Date(report.createdAt).getTime();
  const currentDate = Date.now();
  const hoursElapsed = Math.max(0, (currentDate - createdDate) / (1000 * 60 * 60));
  const hoursRemaining = maxAllowedHours - hoursElapsed;

  const isResolved = report.status === 'RESOLVED' || report.status === 'Resolved';
  const isBreached = hoursRemaining <= 0 && !isResolved;
  const isApproaching = hoursRemaining > 0 && hoursRemaining <= maxAllowedHours * 0.25 && !isResolved;

  return {
    isBreached,
    isApproaching,
    hoursElapsed: Number(hoursElapsed.toFixed(1)),
    hoursRemaining: Number(hoursRemaining.toFixed(1)),
    maxAllowedHours,
  };
}
