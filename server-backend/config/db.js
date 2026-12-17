
import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI is required. Set it in server-backend/.env.');
    }

    const conn = await mongoose.connect(process.env.MONGO_URI, {
      dbName: 'staffsync'
    });
    console.log('Connected database:', conn.connection.name);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    console.log(`Database Name: ${conn.connection.name}`);

  } catch (error) {
    console.error(`Error connecting to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
