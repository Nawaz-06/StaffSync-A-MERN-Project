
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';

dotenv.config();

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      dbName: 'staffsync'
    });

    console.log('Connected to:', mongoose.connection.name);

    const email = 'admin@staffsync.com';
    const password = process.env.ADMIN_RESET_PASSWORD;

    if (!password || password.length < 6) {
      throw new Error('Set ADMIN_RESET_PASSWORD to a password of at least 6 characters.');
    }

    const existingAdmin = await User.findOne({ email });

    if (existingAdmin) {
      console.log('Admin account already exists. No duplicate created.');
      return;
    }

    const admin = await User.create({
      name: 'System Administrator',
      email,
      password,
      role: 'Admin'
    });

    console.log('Admin account created successfully!');
    console.log('Email:', admin.email);
    console.log('Role:', admin.role);

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();
