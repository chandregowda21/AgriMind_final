import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

const secretKey = process.env.JWT_SECRET || "super-secret-key-agrimind-123456";
const key = new TextEncoder().encode(secretKey);

export async function encrypt(payload: any) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(key);
}

export async function decrypt(input: string): Promise<any> {
  const { payload } = await jwtVerify(input, key, {
    algorithms: ["HS256"],
  });
  return payload;
}

export async function getSession() {
  // 1. Prefer Authorization: Bearer <token> header (works in iframes where
  //    third-party cookies are blocked by the browser)
  try {
    const hdrs = await headers();
    const authHeader = hdrs.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      try {
        return await decrypt(authHeader.slice(7));
      } catch {
        // fall through to cookie
      }
    }
  } catch {
    // headers() unavailable in some contexts; fall through
  }

  // 2. Fallback to session cookie (works when preview opened directly)
  const cookieStore = await cookies();
  const session = cookieStore.get("session")?.value;
  if (!session) return null;
  try {
    return await decrypt(session);
  } catch (error) {
    return null;
  }
}

export async function getUser() {
  const session = await getSession();
  if (!session?.userId) return null;

  const user = await db.query.users.findFirst({
    where: eq(users.id, session.userId),
  });

  if (!user) return null;

  const { passwordHash, ...userWithoutPassword } = user;
  return userWithoutPassword;
}
