import { NextResponse } from "next/server";
import { db } from "@/db";
import { marketplaceProducts } from "@/db/schema";
import { desc } from "drizzle-orm";
import { requireUser, getFarmerForUser } from "@/lib/server-utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response!;

  const products = await db.query.marketplaceProducts.findMany({
    orderBy: [desc(marketplaceProducts.createdAt)],
  });
  return NextResponse.json({ products });
}

export async function POST(req: Request) {
  const { user, response } = await requireUser();
  if (!user) return response!;
  if (user.role !== "FARMER") {
    return NextResponse.json({ error: "Only farmers can list products" }, { status: 403 });
  }

  const farmer = await getFarmerForUser(user.id);
  if (!farmer) {
    return NextResponse.json({ error: "Farmer profile not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body.productName !== "string" || !body.productName.trim()) {
    return NextResponse.json({ error: "Product name is required" }, { status: 400 });
  }

  const price = parseFloat(body.price);
  const quantity = parseFloat(body.quantity);
  if (!Number.isFinite(price) || price <= 0) {
    return NextResponse.json({ error: "Price must be a positive number" }, { status: 400 });
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return NextResponse.json({ error: "Quantity must be a positive number" }, { status: 400 });
  }

  const [product] = await db.insert(marketplaceProducts).values({
    farmerId: farmer.id,
    productName: body.productName.trim(),
    price: price.toString(),
    quantity: quantity.toString(),
    unit: typeof body.unit === "string" ? body.unit.trim() || "kg" : "kg",
    contactDetails: typeof body.contactDetails === "string" ? body.contactDetails.trim() : "",
  }).returning();

  return NextResponse.json({ product }, { status: 201 });
}
