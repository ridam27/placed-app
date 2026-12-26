import { NextResponse } from "next/server";

export function handleDbError(error, fallbackMessage = "Internal server error") {
  if (error.code === "MONGO_NOT_CONFIGURED") {
    return NextResponse.json({ error: error.message }, { status: 503 });
  }
  if (error.code === 11000) {
    return NextResponse.json(
      { error: "A record with this unique value already exists." },
      { status: 409 }
    );
  }
  if (error.name === "ValidationError") {
    const first = Object.values(error.errors)[0];
    return NextResponse.json(
      { error: first?.message || "Validation failed" },
      { status: 400 }
    );
  }
  return NextResponse.json(
    { error: error.message || fallbackMessage },
    { status: 500 }
  );
}
