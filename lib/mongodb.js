import mongoose from "mongoose";

const cached = globalThis._mongooseCache || { conn: null, promise: null };

if (!globalThis._mongooseCache) {
  globalThis._mongooseCache = cached;
}

export function isMongoConfigured() {
  const uri = process.env.MONGODB_URI;
  return Boolean(uri && uri.trim() && !uri.includes("<username>") && !uri.includes("<password>"));
}

export async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!isMongoConfigured()) {
    const err = new Error(
      "MONGODB_URI is not configured. Add your MongoDB Atlas connection string to .env.local."
    );
    err.code = "MONGO_NOT_CONFIGURED";
    throw err;
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
      })
      .then((mongooseInstance) => mongooseInstance);
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}
