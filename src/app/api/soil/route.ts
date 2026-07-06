import { NextResponse } from "next/server";
import { db } from "@/db";
import { soilReports } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireUser, getFarmerForUser } from "@/lib/server-utils";

export const dynamic = "force-dynamic";

function buildRecommendation(ph: number, n: number, p: number, k: number, moisture: number) {
  const tips: string[] = [];
  if (ph < 6) tips.push("Soil is acidic — apply agricultural lime to raise pH.");
  else if (ph > 7.5) tips.push("Soil is alkaline — add gypsum or organic compost to lower pH.");
  else tips.push("pH is in the optimal range for most crops.");
  if (n < 80) tips.push("Nitrogen is low — apply urea or grow legume cover crops.");
  if (p < 30) tips.push("Phosphorus is low — apply DAP or rock phosphate.");
  if (k < 40) tips.push("Potassium is low — apply MOP (muriate of potash).");
  if (moisture < 20) tips.push("Moisture is low — increase irrigation frequency.");
  else if (moisture > 60) tips.push("Moisture is high — improve drainage to avoid root rot.");
  if (tips.length === 1) tips.push("Nutrient levels look balanced. Maintain with NPK 10-26-26 as needed.");
  return tips.join(" ");
}

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response!;

  let reports: any[] = [];
  if (user.role === "FARMER") {
    const farmer = await getFarmerForUser(user.id);
    if (farmer) {
      reports = await db.query.soilReports.findMany({
        where: eq(soilReports.farmerId, farmer.id),
        orderBy: [desc(soilReports.reportDate)],
      });
    }
  } else {
    reports = await db.query.soilReports.findMany({ orderBy: [desc(soilReports.reportDate)] });
  }
  return NextResponse.json({ reports });
}

export async function POST(req: Request) {
  const { user, response } = await requireUser();
  if (!user) return response!;
  if (user.role !== "FARMER") {
    return NextResponse.json({ error: "Only farmers can submit soil data" }, { status: 403 });
  }

  const farmer = await getFarmerForUser(user.id);
  if (!farmer) {
    return NextResponse.json({ error: "Farmer profile not found" }, { status: 404 });
  }

  const body = await req.json();
  const ph = parseFloat(body.ph);
  const nitrogen = parseFloat(body.nitrogen);
  const phosphorus = parseFloat(body.phosphorus);
  const potassium = parseFloat(body.potassium);
  const moisture = parseFloat(body.moisture);

  if ([ph, nitrogen, phosphorus, potassium, moisture].some((v) => isNaN(v))) {
    return NextResponse.json({ error: "All soil values must be numbers" }, { status: 400 });
  }

  const [report] = await db.insert(soilReports).values({
    farmerId: farmer.id,
    ph: ph.toString(),
    nitrogen: nitrogen.toString(),
    phosphorus: phosphorus.toString(),
    potassium: potassium.toString(),
    moisture: moisture.toString(),
    recommendations: buildRecommendation(ph, nitrogen, phosphorus, potassium, moisture),
  }).returning();

  return NextResponse.json({ report }, { status: 201 });
}
