import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateHaversineDistance,
  calculateTextSimilarity,
  classifyHazardDescription,
  detectDuplicateReport,
  generateTicketNumber,
  calculateSLAStatus,
} from './triage';
import { HazardReport } from '../types';

test('calculateHaversineDistance measures distance accurately', () => {
  // Manila City Hall to National University Manila (~2.5km)
  const manilaCityHall = { lat: 14.5896, lng: 120.9815 };
  const nuManila = { lat: 14.6044, lng: 120.9946 };
  const dist = calculateHaversineDistance(
    manilaCityHall.lat,
    manilaCityHall.lng,
    nuManila.lat,
    nuManila.lng
  );
  assert.ok(dist > 2000 && dist < 3000, `Expected ~2.5km, got ${dist}m`);

  // Same point distance should be 0
  const zeroDist = calculateHaversineDistance(14.5, 121.0, 14.5, 121.0);
  assert.equal(zeroDist, 0);
});

test('calculateTextSimilarity returns higher score for overlapping text', () => {
  const t1 = 'Malalim na lubak sa kalsada bago mag crossing';
  const t2 = 'Lubak sa kalsada malapit sa crossing dangerous';
  const sim = calculateTextSimilarity(t1, t2);
  assert.ok(sim > 0.25, `Expected substantial similarity, got ${sim}`);

  const diff1 = 'Baha sa gutter street water deep';
  const diff2 = 'Busted streetlight dark alley at night';
  const diffSim = calculateTextSimilarity(diff1, diff2);
  assert.equal(diffSim, 0);
});

test('classifyHazardDescription accurately identifies hazard and assigns proper department', () => {
  // Electrical hazard test
  const elecResult = classifyHazardDescription('May bumagsak na poste ng kuryente at may live wire na umuusok!');
  assert.equal(elecResult.category, 'ELECTRICAL_HAZARD');
  assert.equal(elecResult.suggestedDepartment, 'Rizal Electric & Municipal Lighting Division');
  assert.equal(elecResult.suggestedSeverity, 'CRITICAL');

  // Road hazard test
  const roadResult = classifyHazardDescription('Deep pothole on asphalt pavement, motorcycle hit the rim');
  assert.equal(roadResult.category, 'ROAD_HAZARD');
  assert.equal(roadResult.suggestedDepartment, 'Montalban Municipal Engineering Office (MEO)');

  // Flooding test
  const floodResult = classifyHazardDescription('Baradong kanal at baha sa gutter umabot na sa tuhod');
  assert.equal(floodResult.category, 'FLOODING');
  assert.equal(floodResult.suggestedDepartment, 'Montalban Disaster Risk Reduction & Management Office (MDRRMO)');

  // Streetlight test
  const streetLightResult = classifyHazardDescription('Patay ang ilaw sa streetlight napakadilim ng street corner');
  assert.equal(streetLightResult.category, 'STREETLIGHT_DEFECT');
});

test('detectDuplicateReport flags reports in close proximity with similar subject', () => {
  const existing: HazardReport[] = [
    {
      id: 'rep-1',
      ticketNumber: 'IUM-2026-0001',
      title: 'Malaking lubak sa tapat ng barangay hall',
      description: 'Pothole damaged car tires',
      category: 'ROAD_HAZARD',
      severity: 'HIGH',
      status: 'TRIAGED',
      location: {
        lat: 14.7176,
        lng: 121.1444,
        barangay: 'Barangay San Jose (Montalban)',
        streetOrLandmark: 'J.P. Rizal Ave near Town Center',
      },
      citizenName: 'Juan Dela Cruz',
      citizenEmail: 'juan@example.com',
      mediaUrl: '',
      mediaType: 'photo',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  // Report 40 meters away with same category
  const candidateClose = {
    title: 'Lubak sa J.P. Rizal avenue',
    description: 'Deep road crater in front of barangay hall',
    category: 'ROAD_HAZARD' as const,
    lat: 14.7178, // ~25m away
    lng: 121.1445,
  };

  const checkClose = detectDuplicateReport(candidateClose, existing);
  assert.equal(checkClose.isDuplicate, true);
  assert.equal(checkClose.match?.id, 'rep-1');

  // Report 2 km away (should not be duplicate)
  const candidateFar = {
    title: 'Lubak sa Rodriguez Highway',
    description: 'Road damage on highway',
    category: 'ROAD_HAZARD' as const,
    lat: 14.7350,
    lng: 121.1600,
  };
  const checkFar = detectDuplicateReport(candidateFar, existing);
  assert.equal(checkFar.isDuplicate, false);
});

test('generateTicketNumber pads sequence to 4 digits', () => {
  assert.equal(generateTicketNumber(1), 'IUM-2026-0001');
  assert.equal(generateTicketNumber(84), 'IUM-2026-0084');
  assert.equal(generateTicketNumber(1250), 'IUM-2026-1250');
});

test('calculateSLAStatus computes remaining hours and triggers warning when approaching threshold', () => {
  // Report created 10 hours ago with 12h CRITICAL SLA
  const pastTime = new Date(Date.now() - 10 * 3600 * 1000).toISOString();
  const report: HazardReport = {
    id: 'test-1',
    ticketNumber: 'ESM-2026-0099',
    title: 'Poste ng kuryente nakatagilid',
    description: 'Sparking transformer',
    category: 'ELECTRICAL_HAZARD',
    severity: 'CRITICAL',
    status: 'IN_PROGRESS',
    location: { lat: 14.6, lng: 121.0, barangay: 'Bgy 1', streetOrLandmark: 'Main St' },
    citizenName: 'Maria Clara',
    citizenEmail: 'maria@example.com',
    mediaUrl: '',
    mediaType: 'photo',
    createdAt: pastTime,
    updatedAt: pastTime,
  };

  const sla = calculateSLAStatus(report);
  assert.equal(sla.maxAllowedHours, 12);
  assert.ok(sla.hoursElapsed >= 9.9 && sla.hoursElapsed <= 10.1);
  assert.ok(sla.hoursRemaining < 3);
  assert.equal(sla.isApproaching, true);
});
