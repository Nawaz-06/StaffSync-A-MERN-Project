
import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';

const resetPassword = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      dbName: 'staffsync'
    });

    const user = await User.findOne({
      email: 'admin@staffsync.com'
    });

    if (!user) {
      throw new Error('Admin account not found');
    }

    const newPassword = process.env.ADMIN_RESET_PASSWORD;

    if (!newPassword || newPassword.length < 6) {
      throw new Error('Provide a password of at least 6 characters');
    }

    user.password = newPassword;
    user.role = 'Admin';

    await user.save();

    console.log('Admin password reset successfully.');
    console.log('Admin email:', user.email);
    console.log('Admin role:', user.role);

  } catch (error) {
    console.error('Password reset failed:', error.message);
  } finally {
    await mongoose.disconnect();
  }
};

resetPassword();
