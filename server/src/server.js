import 'dotenv/config';
import app from './app.js';
import { connectDatabase } from './config/database.js';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    if (process.env.NODE_ENV === 'production') {
      if (!process.env.MONGODB_URI) {
        throw new Error('MONGODB_URI must be configured in production.');
      }
      if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET must be configured in production.');
      }
      if (!process.env.CLIENT_URL) {
        throw new Error('CLIENT_URL must be configured in production.');
      }
    }
    await connectDatabase();
    console.log('Connected to MongoDB');

    app.listen(PORT, () => {
      console.log(`IncidentFlow API running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start IncidentFlow server:', error.message);
    process.exit(1);
  }
};

startServer();
