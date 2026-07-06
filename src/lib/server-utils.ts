import { db } from "@/db";
import { farmers } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getUser } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function requireUser() {
  const user = await getUser();
  if (!user) {
    return { user: null, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  return { user, response: null };
}

export async function getFarmerForUser(userId: number) {
  return db.query.farmers.findFirst({
    where: eq(farmers.userId, userId),
  });
}
