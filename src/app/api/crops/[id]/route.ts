import { NextResponse } from "next/server";
import { db } from "@/db";
import { crops } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser, getFarmerForUser } from "@/lib/server-utils";

export const dynamic = "force-dynamic";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, response } = await requireUser();
  if (!user) return response!;

  const { id } = await params;
  const cropId = parseInt(id);
  if (!Number.isFinite(cropId)) {
    return NextResponse.json({ error: "Invalid crop id" }, { status: 400 });
  }

  const crop = await db.query.crops.findFirst({ where: eq(crops.id, cropId) });
  if (!crop) {
    return NextResponse.json({ error: "Crop not found" }, { status: 404 });
  }

  if (user.role === "FARMER") {
    const farmer = await getFarmerForUser(user.id);
    if (!farmer || crop.farmerId !== farmer.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  await db.delete(crops).where(eq(crops.id, cropId));
  return NextResponse.json({ message: "Crop deleted" });
}
