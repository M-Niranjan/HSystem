import mongoose from 'mongoose';

const connectDB = async () => {
  const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/smarthospital';
  
  try {
    // Set connection options with rapid failover to sandbox mode if offline or DNS hangs
    mongoose.set('strictQuery', false);
    const connPromise = mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 3000,
      connectTimeoutMS: 3000
    });

    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('MongoDB connection timeout (3000ms)')), 3000);
    });

    const conn = await Promise.race([connPromise, timeoutPromise]);
    console.log(`📡 MongoDB Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`❌ Database Connection Error: ${error.message}`);
    console.log('⚠️ Warning: MongoDB is not reachable. Continuing in Sandbox In-Memory Database Mode for developer convenience.');
    return false;
  }
};

export default connectDB;
