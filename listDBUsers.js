const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./src/models/User');

async function listDBUsers() {
  try {
    await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
    console.log('MongoDB Connected');

    const users = await User.find({});
    console.log(`\n--- ALL USER DOCUMENTS IN DB (${users.length}) ---`);
    users.forEach((u, idx) => {
      console.log(`${idx + 1}. ID: ${u._id} | Username: ${u.username} | Email: ${u.email} | Name: ${u.name} | isAdmin: ${u.isAdmin} | role: ${u.role} | isProfileComplete: ${u.isProfileComplete}`);
    });

    process.exit(0);
  } catch (error) {
    console.error('Error listing users:', error);
    process.exit(1);
  }
}

listDBUsers();
