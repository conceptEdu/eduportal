
const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGO_URI;

    // Validate MongoDB URI
    if (!mongoURI || typeof mongoURI !== "string") {
      throw new Error("MONGO_URI is missing in environment variables");
    }

    // MongoDB Connection Configuration
    const conn = await mongoose.connect(mongoURI, {
      maxPoolSize: 20,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      connectTimeoutMS: 10000,
      retryWrites: true
    });

    console.log("-----------------------------------");
    console.log("EduPortal MongoDB Connected");
    console.log(`Host: ${conn.connection.host}`);
    console.log(`Database: ${conn.connection.name}`);
    console.log(`Ready State: ${conn.connection.readyState}`);
    console.log("-----------------------------------");

    return conn;

  } catch (error) {
    console.error("-----------------------------------");
    console.error("EduPortal MongoDB Connection Failed");
    console.error(error.message);
    console.error("-----------------------------------");

    throw error;
  }
};

module.exports = connectDB;
