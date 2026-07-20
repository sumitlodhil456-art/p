const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./src/models/User');

async function resetUserPassword() {
    try {
        await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
        const user = await User.findOne({ email: 'gotam@gmail.com' });
        if (!user) {
            console.log("User gotam@gmail.com not found!");
            process.exit(1);
        }
        
        user.password = 'password123'; // Pre-save hook will hash it automatically
        await user.save();
        
        console.log("Password for gotam@gmail.com has been successfully reset to: password123");
        process.exit(0);
    } catch (e) {
        console.error("Error resetting password:", e);
        process.exit(1);
    }
}
resetUserPassword();
