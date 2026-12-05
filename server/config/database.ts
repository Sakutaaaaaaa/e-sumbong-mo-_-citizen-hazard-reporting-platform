import mongoose from 'mongoose';
import { seedUsers } from '../models/userModel.ts';
import { seedReports } from '../models/reportModel.ts';

const DEFAULT_MONGO_URI = 'mongodb://127.0.0.1:27017/esumbongmo';

let activeUri = process.env.MONGODB_URI || DEFAULT_MONGO_URI;

export async function connectDatabase(customUri?: string): Promise<typeof mongoose> {
  const targetUri = customUri || process.env.MONGODB_URI || DEFAULT_MONGO_URI;

  if (mongoose.connection.readyState === 1 && activeUri === targetUri) {
    return mongoose;
  }

  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  await mongoose.connect(targetUri);
  activeUri = targetUri;

  await seedUsers();
  await seedReports();

  return mongoose;
}

export async function closeDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDatabaseName(): string {
  return mongoose.connection.name || 'esumbongmo';
}

export function getDatabaseUri(): string {
  return activeUri;
}