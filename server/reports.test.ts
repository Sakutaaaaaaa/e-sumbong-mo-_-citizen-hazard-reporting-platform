import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApiApp } from '../server.ts';
import { closeDatabase } from './config/database.ts';

describe('E-Sumbong Mo Express + SQLite REST API CRUD', () => {
  let server: Server;
  let baseUrl: string;
  let tempDbPath: string;
  let createdReportId: number;

  before(async () => {
    tempDbPath = path.join(os.tmpdir(), `esumbongmo-test-${Date.now()}.db`);
    const app = createApiApp(tempDbPath);
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    closeDatabase();
    for (const suffix of ['', '-wal', '-shm']) {
      const target = `${tempDbPath}${suffix}`;
      if (fs.existsSync(target)) {
        fs.unlinkSync(target);
      }
    }
  });

  it('GET /api/reports returns seeded SQLite hazard reports', async () => {
    const res = await fetch(`${baseUrl}/api/reports`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.count, 6);
    assert.equal(Array.isArray(body.data), true);
    assert.ok(body.data[0].fullName);
    assert.ok(body.data[0].hazardType);
    assert.ok(body.data[0].dateReported);
  });

  it('GET /api/reports/stats returns accurate SQLite status counts', async () => {
    const res = await fetch(`${baseUrl}/api/reports/stats`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.deepEqual(body.data, {
      totalReports: 6,
      pendingReports: 2,
      underReview: 2,
      inProgress: 1,
      resolved: 1,
    });
  });

  it('POST /api/reports validates required fields and rejects bad payloads', async () => {
    const res = await fetch(`${baseUrl}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName: 'A', email: 'not-an-email' }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.ok(body.error);
  });

  it('POST /api/reports creates a new hazard report in SQLite', async () => {
    const res = await fetch(`${baseUrl}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Juan Dela Cruz',
        email: 'juan.delacruz@montalban.ph',
        contactNumber: '+63 917 800 1234',
        hazardType: 'ROAD_HAZARD',
        title: 'Deep Sinkhole Near Montalban Market',
        description: 'Large road depression near the public market entrance causing traffic slowdown.',
        location: 'M.H. Del Pilar St., Brgy. Balite, Rodriguez, Rizal',
        image: 'javascript:alert(1)',
        status: 'Pending',
      }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.fullName, 'Juan Dela Cruz');
    assert.equal(body.data.status, 'Pending');
    // Verify unsafe image URL was sanitized to safe default
    assert.equal(body.data.image.startsWith('/src/assets/'), true);
    assert.ok(body.data.id > 0);
    createdReportId = body.data.id;
  });

  it('GET /api/reports/:id retrieves the created report and rejects invalid IDs', async () => {
    const badRes = await fetch(`${baseUrl}/api/reports/abc`);
    assert.equal(badRes.status, 400);

    const missingRes = await fetch(`${baseUrl}/api/reports/99999`);
    assert.equal(missingRes.status, 404);

    const okRes = await fetch(`${baseUrl}/api/reports/${createdReportId}`);
    assert.equal(okRes.status, 200);
    const body = await okRes.json();
    assert.equal(body.success, true);
    assert.equal(body.data.id, createdReportId);
    assert.equal(body.data.email, 'juan.delacruz@montalban.ph');
  });

  it('PUT /api/reports/:id updates report details, status, and dashboard stats', async () => {
    const res = await fetch(`${baseUrl}/api/reports/${createdReportId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Resolved',
        location: 'M.H. Del Pilar St. corner J.P. Rizal Ave, Brgy. Balite',
        dispatchNote: 'Asphalt patched and road cleared by MEO Quick Response Team.',
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.status, 'Resolved');
    assert.equal(body.data.location, 'M.H. Del Pilar St. corner J.P. Rizal Ave, Brgy. Balite');
    assert.ok(body.data.resolvedAt);

    const statsRes = await fetch(`${baseUrl}/api/reports/stats`);
    const statsBody = await statsRes.json();
    assert.equal(statsBody.data.totalReports, 7);
    assert.equal(statsBody.data.resolved, 2);
  });

  it('DELETE /api/reports/:id permanently removes the report from SQLite', async () => {
    const delRes = await fetch(`${baseUrl}/api/reports/${createdReportId}`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 200);
    const delBody = await delRes.json();
    assert.equal(delBody.success, true);
    assert.equal(delBody.data.id, createdReportId);

    const afterGet = await fetch(`${baseUrl}/api/reports/${createdReportId}`);
    assert.equal(afterGet.status, 404);

    const statsRes = await fetch(`${baseUrl}/api/reports/stats`);
    const statsBody = await statsRes.json();
    assert.equal(statsBody.data.totalReports, 6);
    assert.equal(statsBody.data.resolved, 1);
  });
});
