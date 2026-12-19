import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../src/app.js';
import { User } from '../src/models/User.js';
import { Incident } from '../src/models/Incident.js';
import { Comment } from '../src/models/Comment.js';
import { ActivityLog } from '../src/models/ActivityLog.js';

let mongoServer;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test_jwt_secret_key_for_incidentflow_32chars';
  if (process.env.TEST_MONGODB_URI) {
    if (process.env.ALLOW_TEST_DB_CLEANUP !== 'true') {
      throw new Error(
        'Set ALLOW_TEST_DB_CLEANUP=true only when TEST_MONGODB_URI points to an explicitly disposable test database.'
      );
    }
    const databaseName = process.env.TEST_MONGODB_URI.match(/\/([^/?]+)(?:\?|$)/)?.[1];
    if (databaseName !== 'incidentflow_test') {
      throw new Error(
        'TEST_MONGODB_URI must point to the dedicated database named "incidentflow_test".'
      );
    }
    await mongoose.connect(process.env.TEST_MONGODB_URI);
  } else {
    mongoServer = await MongoMemoryServer.create({
      binary: { version: '7.0.24' },
    });
    await mongoose.connect(mongoServer.getUri());
  }
}, 300000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await Promise.all([
    ActivityLog.deleteMany({}),
    Comment.deleteMany({}),
    Incident.deleteMany({}),
    User.deleteMany({}),
  ]);
});

const createAuthAgent = async ({ name, email, password = 'Password123!', role = 'ENGINEER', team = 'Platform' }) => {
  const user = await User.create({ name, email, password, role, team });
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email, password }).expect(200);
  return { agent, user };
};

describe('IncidentFlow Backend API Integration Tests', () => {
  describe('Authentication & Authorization', () => {
    it('registers a new user, hashes password, and blocks duplicate email', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Priya Nair',
          email: 'priya@incidentflow.dev',
          password: 'Password123!',
          team: 'Platform',
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('priya@incidentflow.dev');
      expect(res.body.data.user.password).toBeUndefined();
      expect(res.headers['set-cookie']).toBeDefined();

      const dbUser = await User.findOne({ email: 'priya@incidentflow.dev' }).select('+password');
      expect(dbUser.password).not.toBe('Password123!');

      await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Duplicate',
          email: 'priya@incidentflow.dev',
          password: 'Password123!',
        })
        .expect(409);
    });

    it('logs in with valid credentials and rejects invalid credentials', async () => {
      await User.create({
        name: 'Rohan',
        email: 'rohan@incidentflow.dev',
        password: 'Password123!',
        role: 'ENGINEER',
      });

      const ok = await request(app)
        .post('/api/auth/login')
        .send({ email: 'rohan@incidentflow.dev', password: 'Password123!' })
        .expect(200);
      expect(ok.body.data.user.email).toBe('rohan@incidentflow.dev');

      await request(app)
        .post('/api/auth/login')
        .send({ email: 'rohan@incidentflow.dev', password: 'WrongPassword!' })
        .expect(401);
    });

    it('rejects unauthenticated requests to protected routes', async () => {
      await request(app).get('/api/incidents').expect(401);
      await request(app).get('/api/dashboard/stats').expect(401);
      await request(app).get('/api/auth/me').expect(401);
    });

    it('rejects login for a deactivated account and supports logout', async () => {
      await User.create({
        name: 'Deactivated Engineer',
        email: 'disabled@incidentflow.dev',
        password: 'Password123!',
        role: 'ENGINEER',
        isActive: false,
      });

      await request(app)
        .post('/api/auth/login')
        .send({ email: 'disabled@incidentflow.dev', password: 'Password123!' })
        .expect(403);

      const { agent } = await createAuthAgent({
        name: 'Active Engineer',
        email: 'active@incidentflow.dev',
        role: 'ENGINEER',
      });
      const logoutRes = await agent.post('/api/auth/logout').expect(200);
      expect(logoutRes.headers['set-cookie'][0]).toContain('token=');
      await agent.get('/api/auth/me').expect(401);
    });
  });

  describe('Incident Management, RBAC & Activity Logs', () => {
    it('creates, retrieves, updates, assigns, and resolves incidents with activity logs', async () => {
      const { agent: adminAgent } = await createAuthAgent({
        name: 'Admin User',
        email: 'admin@incidentflow.dev',
        role: 'ADMIN',
        team: 'Platform',
      });
      const { agent: engAgent, user: engUser } = await createAuthAgent({
        name: 'Engineer One',
        email: 'eng1@incidentflow.dev',
        role: 'ENGINEER',
        team: 'Platform',
      });

      // Engineer creates incident
      const createRes = await engAgent
        .post('/api/incidents')
        .send({
          title: 'Database connection pool saturated',
          description: 'Primary Postgres pool reached 100% capacity in production.',
          severity: 'CRITICAL',
          category: 'DATABASE',
        })
        .expect(201);

      const incidentId = createRes.body.data.incident._id;
      expect(createRes.body.data.incident.incidentId).toMatch(/^INC-/);

      // Engineer cannot assign or delete
      await engAgent
        .patch(`/api/incidents/${incidentId}/assign`)
        .send({ assignedTo: engUser._id.toString() })
        .expect(403);
      await engAgent.delete(`/api/incidents/${incidentId}`).expect(403);

      // Admin assigns engineer
      const assignRes = await adminAgent
        .patch(`/api/incidents/${incidentId}/assign`)
        .send({ assignedTo: engUser._id.toString() })
        .expect(200);
      expect(assignRes.body.data.incident.assignedTo._id).toBe(engUser._id.toString());

      // Assigned engineer resolves incident
      const resolveRes = await engAgent
        .patch(`/api/incidents/${incidentId}`)
        .send({ status: 'RESOLVED' })
        .expect(200);
      expect(resolveRes.body.data.incident.status).toBe('RESOLVED');
      expect(resolveRes.body.data.incident.resolvedAt).toBeTruthy();

      // Verify activity logs
      const actRes = await engAgent.get(`/api/activity/incident/${incidentId}`).expect(200);
      const actions = actRes.body.data.activities.map((a) => a.action);
      expect(actions).toContain('INCIDENT_CREATED');
      expect(actions).toContain('ENGINEER_ASSIGNED');
      expect(actions).toContain('INCIDENT_RESOLVED');
    });

    it('rejects invalid input, invalid ObjectIds, and cross-team unauthorized access', async () => {
      const { agent: platformEng } = await createAuthAgent({
        name: 'Platform Eng',
        email: 'plat@incidentflow.dev',
        role: 'ENGINEER',
        team: 'Platform',
      });
      const { agent: securityEng } = await createAuthAgent({
        name: 'Security Eng',
        email: 'sec@incidentflow.dev',
        role: 'ENGINEER',
        team: 'Security',
      });

      await platformEng
        .post('/api/incidents')
        .send({ title: 'ab', description: 'short' })
        .expect(400);

      await platformEng.get('/api/incidents/not-a-valid-id').expect(400);

      const created = await securityEng
        .post('/api/incidents')
        .send({
          title: 'Secret key rotation alert',
          description: 'KMS rotation job failed for Security team vault.',
          severity: 'HIGH',
          category: 'SECURITY',
          team: 'Security',
        })
        .expect(201);

      const secIncidentId = created.body.data.incident._id;
      await platformEng.get(`/api/incidents/${secIncidentId}`).expect(403);
      await platformEng
        .patch(`/api/incidents/${secIncidentId}`)
        .send({ status: 'RESOLVED' })
        .expect(403);
    });

    it('forces engineers into their own team and rejects invalid assignment targets', async () => {
      const { agent: engineerAgent, user: engineer } = await createAuthAgent({
        name: 'Platform Engineer',
        email: 'team@incidentflow.dev',
        role: 'ENGINEER',
        team: 'Platform',
      });
      const { agent: adminAgent } = await createAuthAgent({
        name: 'Assignment Admin',
        email: 'assignment-admin@incidentflow.dev',
        role: 'ADMIN',
        team: 'Platform',
      });

      const created = await engineerAgent
        .post('/api/incidents')
        .send({
          title: 'Cross-team team input test',
          description: 'This payload tries to change the affected team.',
          team: 'Security',
        })
        .expect(201);
      expect(created.body.data.incident.team).toBe('Platform');

      const inactiveEngineer = await User.create({
        name: 'Inactive Engineer',
        email: 'inactive-engineer@incidentflow.dev',
        password: 'Password123!',
        role: 'ENGINEER',
        isActive: false,
      });
      const adminEngineer = await User.create({
        name: 'Admin As Engineer',
        email: 'admin-as-engineer@incidentflow.dev',
        password: 'Password123!',
        role: 'ADMIN',
        isActive: true,
      });

      await adminAgent
        .patch(`/api/incidents/${created.body.data.incident._id}/assign`)
        .send({ assignedTo: inactiveEngineer._id.toString() })
        .expect(400);

      await adminAgent
        .patch(`/api/incidents/${created.body.data.incident._id}/assign`)
        .send({ assignedTo: adminEngineer._id.toString() })
        .expect(400);

      await adminAgent
        .patch(`/api/incidents/${created.body.data.incident._id}/assign`)
        .send({ assignedTo: engineer._id.toString() })
        .expect(200);

      await engineerAgent
        .get(`/api/incidents?severity=NOT_A_SEVERITY`)
        .expect(400);
    });
  });

  describe('Comments & Dashboard Analytics', () => {
    it('adds comments, rejects empty comments, and computes accurate dashboard stats', async () => {
      const { agent: adminAgent } = await createAuthAgent({
        name: 'Admin User',
        email: 'admin@incidentflow.dev',
        role: 'ADMIN',
        team: 'Platform',
      });
      const engineer = await User.create({
        name: 'Assigned Engineer',
        email: 'assigned-engineer@incidentflow.dev',
        password: 'Password123!',
        role: 'ENGINEER',
        team: 'Platform',
      });

      const inc1 = await adminAgent
        .post('/api/incidents')
        .send({
          title: 'API gateway 502 spike',
          description: 'Upstream timeout on checkout service pods.',
          severity: 'CRITICAL',
          category: 'NETWORK',
          assignedTo: engineer._id.toString(),
        })
        .expect(201);

      const id1 = inc1.body.data.incident._id;

      await adminAgent
        .post(`/api/incidents/${id1}/comments`)
        .send({ content: '   ' })
        .expect(400);

      const commentRes = await adminAgent
        .post(`/api/incidents/${id1}/comments`)
        .send({ content: 'Restarted ingress controller and scaled replicas.' })
        .expect(201);
      expect(commentRes.body.data.comment.author.name).toBe('Admin User');

      const statsRes = await adminAgent.get('/api/dashboard/stats').expect(200);
      expect(statsRes.body.data.summary.total).toBe(1);
      expect(statsRes.body.data.summary.open).toBe(1);
      expect(statsRes.body.data.summary.critical).toBe(1);
      expect(statsRes.body.data.summary.assignedToMe).toBe(0);
    });
  });
});
