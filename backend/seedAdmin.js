/**
 * Admin Seed Script
 * Run once: node seedAdmin.js
 * Creates an admin user in MongoDB with isAdmin = true
 */
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/nearby_explorer';

// ── Admin credentials (change if you like) ──────────────────────
const ADMIN_NAME     = 'Admin';
const ADMIN_EMAIL    = 'admin@nearby.com';
const ADMIN_PASSWORD = 'Admin@123';
// ────────────────────────────────────────────────────────────────

async function seedAdmin() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Check if admin already exists
    const existing = await User.findOne({ email: ADMIN_EMAIL });
    if (existing) {
      // If found but not admin, make them admin
      if (!existing.isAdmin) {
        existing.isAdmin = true;
        await existing.save();
        console.log('✅ Existing user promoted to admin!');
      } else {
        console.log('ℹ️  Admin user already exists. No changes made.');
      }
    } else {
      // Create brand-new admin user
      await User.create({
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        isAdmin: true,
      });
      console.log('✅ Admin user created successfully!');
    }

    console.log('');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('  📧  Email    :', ADMIN_EMAIL);
    console.log('  🔑  Password :', ADMIN_PASSWORD);
    console.log('  🛡️   Role     : Admin');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('');

  } catch (err) {
    console.error('❌ Seed error:', err.message);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
    process.exit(0);
  }
}

seedAdmin();
