const mongoose = require('mongoose');

let lastConnectionError = null;

const connectDB = async () => {
  try {
    lastConnectionError = null;
    const conn = await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://172.30.252.74:27017/datingapp');
    console.log(`[MongoDB Connected] host: ${conn.connection.host}`);
    
    // Reset all users' online status to false on startup to prevent ghost online users
    try {
      const User = require('./models/User');
      await User.updateMany({}, { isOnline: false });
      console.log('[MongoDB] Reset all users online status to false on startup.');
    } catch (err) {
      console.error('[MongoDB] Failed to reset online statuses:', err.message);
    }

    return conn;
  } catch (error) {
    lastConnectionError = error;
    console.error(`[MongoDB Failed] Error: ${error.message}`);
  }
};

const getLastConnectionError = () => lastConnectionError;

module.exports = { connectDB, getLastConnectionError };
