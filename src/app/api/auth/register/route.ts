import { db } from "@/db";
import { users, farmers } from "@/db/schema";
import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { eq } from "drizzle-orm";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    // ---- validation ----
    if (!name || name.length < 2) {
      return NextResponse.json({ error: "Name must be at least 2 characters" }, { status: 400 });
    }
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ error: "A valid email address is required" }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
    }

    const existingUser = await db.query.users.findFirst({
      where: eq(users.email, email),
    });
    if (existingUser) {
      return NextResponse.json({ error: "Email already in use" }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // SECURITY: public registration is ALWAYS a farmer.
    // Admin accounts can only be created via seeding / by an existing admin.
    const [user] = await db.insert(users).values({
      name,
      email,
      passwordHash,
      role: "FARMER",
    }).returning();

    const landAreaNum = parseFloat(body.landArea);
    await db.insert(farmers).values({
      userId: user.id,
      landArea: Number.isFinite(landAreaNum) ? landAreaNum.toString() : null,
      village: typeof body.village === "string" ? body.village.trim() || null : null,
      district: typeof body.district === "string" ? body.district.trim() || null : null,
      state: typeof body.state === "string" ? body.state.trim() || null : null,
    });

    return NextResponse.json({ message: "Registration successful" }, { status: 201 });
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json({ error: "Registration failed. Please try again." }, { status: 500 });
  }
}
