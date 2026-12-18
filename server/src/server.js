import 'dotenv/config';
import app from './app.js';
import { connectDatabase } from './config/database.js';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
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
