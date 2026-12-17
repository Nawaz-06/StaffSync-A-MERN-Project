import dotenv from 'dotenv';
import mongoose from 'mongoose';
import migrateLegacyDepartments from '../utils/migrateLegacyDepartments.js';

dotenv.config();

const run = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required. Set it in server-backend/.env.');
  }
  await mongoose.connect(process.env.MONGO_URI, { dbName: 'staffsync' });
  const migrated = await migrateLegacyDepartments();
  console.log(`Migrated ${migrated} employee department assignment(s).`);
};

run()
  .catch((error) => {
    console.error(`Department migration failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState) await mongoose.disconnect();
  });
