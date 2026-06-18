import mongoose from 'mongoose';

const connectDB = async () => {
  const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/smarthospital';
  
  try {
    // Set connection options
    mongoose.set('strictQuery', false);
    const conn = await mongoose.connect(mongoURI);
    console.log(`📡 MongoDB Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`❌ Database Connection Error: ${error.message}`);
    console.log('⚠️ Warning: MongoDB is not running locally. Continuing in Sandbox In-Memory Database Mode for developer convenience.');
    return false;
  }
};

export default connectDB;
