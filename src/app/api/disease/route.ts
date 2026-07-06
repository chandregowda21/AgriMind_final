import { NextResponse } from "next/server";
import { db } from "@/db";
import { diseasePredictions } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireUser, getFarmerForUser } from "@/lib/server-utils";

export const dynamic = "force-dynamic";

const DISEASE_LIBRARY = [
  {
    diseaseName: "Leaf Blight",
    confidence: 94.5,
    severity: "Moderate",
    treatment: "Apply copper-based fungicide. Ensure proper spacing between plants for air circulation. Avoid overhead watering.",
  },
  {
    diseaseName: "Powdery Mildew",
    confidence: 91.2,
    severity: "Mild",
    treatment: "Spray sulfur-based fungicide or neem oil. Remove affected leaves and improve sunlight exposure.",
  },
  {
    diseaseName: "Bacterial Leaf Spot",
    confidence: 88.7,
    severity: "Severe",
    treatment: "Remove and destroy infected plants. Apply copper bactericide. Rotate crops next season.",
  },
  {
    diseaseName: "Rust",
    confidence: 92.9,
    severity: "Moderate",
    treatment: "Apply Mancozeb or Propiconazole fungicide. Avoid wetting foliage during irrigation.",
  },
];

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response!;

  let history: any[] = [];
  if (user.role === "FARMER") {
    const farmer = await getFarmerForUser(user.id);
    if (farmer) {
      history = await db.query.diseasePredictions.findMany({
        where: eq(diseasePredictions.farmerId, farmer.id),
        orderBy: [desc(diseasePredictions.detectedAt)],
      });
    }
  } else {
    history = await db.query.diseasePredictions.findMany({
      orderBy: [desc(diseasePredictions.detectedAt)],
    });
  }
  return NextResponse.json({ history });
}

export async function POST(req: Request) {
  const { user, response } = await requireUser();
  if (!user) return response!;
  if (user.role !== "FARMER") {
    return NextResponse.json({ error: "Only farmers can run disease detection" }, { status: 403 });
  }

  const farmer = await getFarmerForUser(user.id);
  if (!farmer) {
    return NextResponse.json({ error: "Farmer profile not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  // Simulated AI model — deterministic pick based on filename
  const seed = (body.fileName || "").length;
  const prediction = DISEASE_LIBRARY[seed % DISEASE_LIBRARY.length];

  const [saved] = await db.insert(diseasePredictions).values({
    farmerId: farmer.id,
    diseaseName: prediction.diseaseName,
    confidenceScore: prediction.confidence.toString(),
    suggestedTreatment: prediction.treatment,
    imageUrl: body.fileName || "uploaded-image.jpg",
  }).returning();

  return NextResponse.json({ prediction: { ...prediction, id: saved.id } }, { status: 201 });
}
