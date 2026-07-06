import { NextResponse } from "next/server";
import { db } from "@/db";
import { crops, soilReports, marketplaceProducts, diseasePredictions, users } from "@/db/schema";
import { eq, sql, desc } from "drizzle-orm";
import { requireUser, getFarmerForUser } from "@/lib/server-utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response!;

  let totalCrops = 0;
  let totalSoilReports = 0;
  let activeProducts = 0;
  let totalPredictions = 0;
  let totalUsers = 0;
  let recentCrops: any[] = [];

  if (user.role === "FARMER") {
    const farmer = await getFarmerForUser(user.id);
    if (farmer) {
      const [c] = await db.select({ count: sql<number>`count(*)::int` }).from(crops).where(eq(crops.farmerId, farmer.id));
      const [s] = await db.select({ count: sql<number>`count(*)::int` }).from(soilReports).where(eq(soilReports.farmerId, farmer.id));
      const [p] = await db.select({ count: sql<number>`count(*)::int` }).from(marketplaceProducts).where(eq(marketplaceProducts.farmerId, farmer.id));
      const [d] = await db.select({ count: sql<number>`count(*)::int` }).from(diseasePredictions).where(eq(diseasePredictions.farmerId, farmer.id));
      totalCrops = c.count;
      totalSoilReports = s.count;
      activeProducts = p.count;
      totalPredictions = d.count;
      recentCrops = await db.query.crops.findMany({
        where: eq(crops.farmerId, farmer.id),
        orderBy: [desc(crops.createdAt)],
        limit: 5,
      });
    }
  } else {
    const [c] = await db.select({ count: sql<number>`count(*)::int` }).from(crops);
    const [s] = await db.select({ count: sql<number>`count(*)::int` }).from(soilReports);
    const [p] = await db.select({ count: sql<number>`count(*)::int` }).from(marketplaceProducts);
    const [d] = await db.select({ count: sql<number>`count(*)::int` }).from(diseasePredictions);
    const [u] = await db.select({ count: sql<number>`count(*)::int` }).from(users);
    totalCrops = c.count;
    totalSoilReports = s.count;
    activeProducts = p.count;
    totalPredictions = d.count;
    totalUsers = u.count;
    recentCrops = await db.query.crops.findMany({
      orderBy: [desc(crops.createdAt)],
      limit: 5,
    });
  }

  return NextResponse.json({
    totalCrops,
    totalSoilReports,
    activeProducts,
    totalPredictions,
    totalUsers,
    recentCrops,
  });
}
