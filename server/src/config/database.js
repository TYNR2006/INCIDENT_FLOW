import mongoose from 'mongoose';

/**
 * Connect to MongoDB using the configured URI.
 * Throws an error if MONGODB_URI is missing or connection fails.
 */
export const connectDatabase = async (uri = process.env.MONGODB_URI) => {
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, {
    autoIndex: true,
  });

  return conn;
};
