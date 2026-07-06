import { NextResponse } from "next/server";
import { db } from "@/db";
import { crops } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireUser, getFarmerForUser } from "@/lib/server-utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response!;

  let list: any[] = [];
  if (user.role === "FARMER") {
    const farmer = await getFarmerForUser(user.id);
    if (farmer) {
      list = await db.query.crops.findMany({
        where: eq(crops.farmerId, farmer.id),
        orderBy: [desc(crops.createdAt)],
      });
    }
  } else {
    list = await db.query.crops.findMany({ orderBy: [desc(crops.createdAt)] });
  }
  return NextResponse.json({ crops: list });
}

export async function POST(req: Request) {
  const { user, response } = await requireUser();
  if (!user) return response!;
  if (user.role !== "FARMER") {
    return NextResponse.json({ error: "Only farmers can add crops" }, { status: 403 });
  }

  const farmer = await getFarmerForUser(user.id);
  if (!farmer) {
    return NextResponse.json({ error: "Farmer profile not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body.name !== "string" || !body.name.trim()) {
    return NextResponse.json({ error: "Crop name is required" }, { status: 400 });
  }

  const duration = parseInt(body.growthDuration);
  const yieldNum = parseFloat(body.expectedYield);

  const [crop] = await db.insert(crops).values({
    farmerId: farmer.id,
    name: body.name.trim(),
    season: typeof body.season === "string" ? body.season.trim() || null : null,
    variety: typeof body.variety === "string" ? body.variety.trim() || null : null,
    growthDuration: Number.isFinite(duration) ? duration : null,
    expectedYield: Number.isFinite(yieldNum) ? yieldNum.toString() : null,
  }).returning();

  return NextResponse.json({ crop }, { status: 201 });
}
