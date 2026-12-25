import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB, isMongoConfigured } from "@/lib/mongodb";

export const dynamic = "force-dynamic";

export async function GET() {
  const timestamp = new Date().toISOString();

  if (!isMongoConfigured()) {
    return NextResponse.json(
      {
        ok: false,
        server: "running",
        database: "not_configured",
        message:
          "MONGODB_URI is not set. Copy .env.example to .env.local and add your MongoDB Atlas URI.",
        timestamp,
      },
      { status: 503 }
    );
  }

  try {
    await connectDB();
    return NextResponse.json({
      ok: true,
      server: "running",
      database: "connected",
      dbName: mongoose.connection.name || null,
      readyState: mongoose.connection.readyState,
      timestamp,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        server: "running",
        database: "error",
        message: error.message || "Failed to connect to MongoDB.",
        timestamp,
      },
      { status: 500 }
    );
  }
}
