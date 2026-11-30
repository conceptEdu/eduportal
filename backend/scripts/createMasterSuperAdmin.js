
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const connectDB = require("../config/db");
const SuperAdmin = require("../models/SuperAdmin");

const createMasterSuperAdmin = async () => {
  try {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      throw new Error(
        "ADMIN_EMAIL or ADMIN_PASSWORD is missing in .env"
      );
    }

    if (password.length < 12) {
      throw new Error(
        "Master Admin password must contain at least 12 characters"
      );
    }

    await connectDB();

    // Check whether a Master Super Admin already exists
    const existingMaster = await SuperAdmin.findOne({
      isMaster: true
    });

    if (existingMaster) {
      if (existingMaster.email === email) {
        console.log("Master Super Admin already exists.");
        return;
      }

      throw new Error(
        "A different Master Super Admin already exists. No changes made."
      );
    }

    // Prevent converting another Super Admin into Master
    const existingAccount = await SuperAdmin.findOne({ email });

    if (existingAccount) {
      throw new Error(
        "This email already belongs to another Super Admin. No changes made."
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await SuperAdmin.create({
      name: "Portal Master Admin",
      email,
      password: hashedPassword,
      role: "superadmin",
      isMaster: true,
      isActive: true,
      createdBy: null
    });

    console.log("Master Super Admin created successfully.");
    console.log("Email:", email);
    console.log("Password was securely hashed.");
  } catch (error) {
    console.error("Master Super Admin Setup Error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createMasterSuperAdmin();
