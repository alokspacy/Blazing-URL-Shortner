import mongoose from "mongoose";

let isMongoConnected = false;

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn("\n⚠️  No MONGODB_URI environment variable specified.");
    console.log("ℹ️  Running in IN-MEMORY DATABASE fallback mode (data will not persist after server restarts).\n");
    isMongoConnected = false;
    return;
  }

  try {
    // Set 3-second connection timeout so fallback occurs quickly instead of hanging
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000
    });
    console.log("✨ MongoDB database connected successfully!");
    isMongoConnected = true;
  } catch (error) {
    console.error(`\n❌ Failed to connect to MongoDB: ${error.message}`);
    console.log("⚠️  Fallback: Running in IN-MEMORY DATABASE mode (data will not persist after server restarts).\n");
    isMongoConnected = false;
  }
}

export function getDBStatus() {
  return isMongoConnected;
}
