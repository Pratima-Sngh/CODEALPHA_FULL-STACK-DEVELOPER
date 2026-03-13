/**
 * Database Configuration
 * Handles MongoDB connection using Mongoose
 */

const mongoose = require('mongoose');

/**
 * Connect to MongoDB database
 * Uses connection string from environment variables or defaults to local
 */
const connectDB = async () => {
  try {
    // Get MongoDB URI from environment or use default local URI
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/socialmedia';
    
    // Connect to MongoDB with options
    const conn = await mongoose.connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
