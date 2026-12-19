import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

describe('health endpoint', () => {
  it('reports the API as available without a database connection', async () => {
    const response = await request(app).get('/api/health').expect(200);

    expect(response.body).toMatchObject({
      success: true,
      status: 'ok',
      service: 'IncidentFlow API',
    });
    expect(Number.isNaN(Date.parse(response.body.timestamp))).toBe(false);
  });
});
