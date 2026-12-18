import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/database.js';
import { User } from '../models/User.js';
import { Incident } from '../models/Incident.js';
import { Comment } from '../models/Comment.js';
import { ActivityLog } from '../models/ActivityLog.js';

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'DemoPass123!';

export const seedDatabase = async () => {
  await connectDatabase();

  await Promise.all([
    ActivityLog.deleteMany({}),
    Comment.deleteMany({}),
    Incident.deleteMany({}),
    User.deleteMany({}),
  ]);

  const users = await User.create([
    {
      name: 'Arjun Mehta',
      email: 'admin@incidentflow.dev',
      password: DEMO_PASSWORD,
      role: 'ADMIN',
      team: 'Platform',
    },
    {
      name: 'Priya Nair',
      email: 'priya@incidentflow.dev',
      password: DEMO_PASSWORD,
      role: 'ENGINEER',
      team: 'Platform',
    },
    {
      name: 'Rohan Verma',
      email: 'rohan@incidentflow.dev',
      password: DEMO_PASSWORD,
      role: 'ENGINEER',
      team: 'Platform',
    },
    {
      name: 'Sneha Kulkarni',
      email: 'sneha@incidentflow.dev',
      password: DEMO_PASSWORD,
      role: 'ENGINEER',
      team: 'Security',
    },
  ]);

  const [admin, priya, rohan, sneha] = users;

  const now = Date.now();
  const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000);

  const incidents = await Incident.create([
    {
      incidentId: 'INC-1001',
      title: 'Production PostgreSQL primary connection pool exhausted',
      description:
        'Checkout microservice reporting 503 errors due to max_connections limit reached on primary RDS instance during peak traffic.',
      severity: 'CRITICAL',
      status: 'INVESTIGATING',
      category: 'DATABASE',
      team: 'Platform',
      reporter: priya._id,
      assignedTo: rohan._id,
      createdAt: daysAgo(1),
      updatedAt: daysAgo(0),
    },
    {
      incidentId: 'INC-1002',
      title: 'Kubernetes ingress TLS certificate renewal failure',
      description:
        'Cert-manager failed ACME DNS-01 challenge for api.prod.incidentflow.dev. Certificate expires in 36 hours.',
      severity: 'CRITICAL',
      status: 'OPEN',
      category: 'SECURITY',
      team: 'Security',
      reporter: admin._id,
      assignedTo: sneha._id,
      createdAt: daysAgo(0),
      updatedAt: daysAgo(0),
    },
    {
      incidentId: 'INC-1003',
      title: 'Elevated p99 latency on auth token validation endpoint',
      description:
        'Latency spiked from 45ms to 920ms on /api/auth/verify across ap-south-1 nodes after v2.14.0 rollout.',
      severity: 'HIGH',
      status: 'INVESTIGATING',
      category: 'APPLICATION',
      team: 'Platform',
      reporter: rohan._id,
      assignedTo: priya._id,
      createdAt: daysAgo(2),
      updatedAt: daysAgo(1),
    },
    {
      incidentId: 'INC-1004',
      title: 'Redis cache eviction storm causing session drops',
      description:
        'Memory usage hit 98% on cache-cluster-02, triggering volatile-lru evictions and forcing users to re-authenticate.',
      severity: 'HIGH',
      status: 'RESOLVED',
      category: 'INFRASTRUCTURE',
      team: 'Platform',
      reporter: admin._id,
      assignedTo: priya._id,
      resolvedAt: daysAgo(2),
      createdAt: daysAgo(4),
      updatedAt: daysAgo(2),
    },
    {
      incidentId: 'INC-1005',
      title: 'Intermittent packet loss between NAT gateway and webhook worker',
      description:
        'Outbound webhook deliveries timing out at 8% failure rate in eu-west-1 availability zone B.',
      severity: 'MEDIUM',
      status: 'OPEN',
      category: 'NETWORK',
      team: 'Platform',
      reporter: priya._id,
      assignedTo: null,
      createdAt: daysAgo(3),
      updatedAt: daysAgo(3),
    },
    {
      incidentId: 'INC-1006',
      title: 'Staging CI runner disk space alert above 90%',
      description:
        'Docker build cache on self-hosted GitHub Actions runner-04 exceeded 90% disk utilization.',
      severity: 'LOW',
      status: 'RESOLVED',
      category: 'INFRASTRUCTURE',
      team: 'Platform',
      reporter: rohan._id,
      assignedTo: rohan._id,
      resolvedAt: daysAgo(5),
      createdAt: daysAgo(6),
      updatedAt: daysAgo(5),
    },
  ]);

  await Comment.create([
    {
      incident: incidents[0]._id,
      author: rohan._id,
      content: 'Identified long-running analytical queries holding connections. Scaling PgBouncer pool size and terminating idle sessions.',
    },
    {
      incident: incidents[0]._id,
      author: admin._id,
      content: 'Confirmed with payments team — please keep status updated every 15 minutes until p99 stabilizes.',
    },
    {
      incident: incidents[3]._id,
      author: priya._id,
      content: 'Increased Redis node memory from 8GB to 16GB and set maxmemory-policy to allkeys-lru. Monitoring confirmed zero evictions.',
    },
  ]);

  await ActivityLog.create([
    {
      incident: incidents[0]._id,
      user: priya._id,
      action: 'INCIDENT_CREATED',
      newValue: 'INC-1001',
      details: 'Created with severity CRITICAL in DATABASE',
    },
    {
      incident: incidents[0]._id,
      user: admin._id,
      action: 'ENGINEER_ASSIGNED',
      previousValue: 'Unassigned',
      newValue: 'Rohan Verma',
    },
    {
      incident: incidents[0]._id,
      user: rohan._id,
      action: 'STATUS_CHANGED',
      previousValue: 'OPEN',
      newValue: 'INVESTIGATING',
    },
    {
      incident: incidents[3]._id,
      user: priya._id,
      action: 'INCIDENT_RESOLVED',
      previousValue: 'INVESTIGATING',
      newValue: 'RESOLVED',
    },
  ]);

  console.log('Seeded IncidentFlow database successfully.');
  await mongoose.disconnect();
};

if (process.argv[1]?.endsWith('seedData.js')) {
  seedDatabase().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}
