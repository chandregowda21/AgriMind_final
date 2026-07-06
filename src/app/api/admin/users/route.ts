import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, farmers } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/server-utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response!;
  if (user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const allUsers = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      phone: users.phone,
      createdAt: users.createdAt,
      village: farmers.village,
      district: farmers.district,
      state: farmers.state,
      landArea: farmers.landArea,
    })
    .from(users)
    .leftJoin(farmers, eq(farmers.userId, users.id))
    .orderBy(desc(users.createdAt));

  return NextResponse.json({ users: allUsers });
}
