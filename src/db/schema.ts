import { pgTable, serial, varchar, text, timestamp, integer, decimal, boolean, json } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: varchar("role", { length: 50 }).notNull().default("FARMER"), // ADMIN or FARMER
  phone: varchar("phone", { length: 20 }),
  address: text("address"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const farmers = pgTable("farmers", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull().unique(),
  landArea: decimal("land_area", { precision: 10, scale: 2 }), // in acres/hectares
  village: varchar("village", { length: 255 }),
  district: varchar("district", { length: 255 }),
  state: varchar("state", { length: 255 }),
  irrigationMethod: varchar("irrigation_method", { length: 100 }),
  soilType: varchar("soil_type", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const crops = pgTable("crops", {
  id: serial("id").primaryKey(),
  farmerId: integer("farmer_id").references(() => farmers.id).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  season: varchar("season", { length: 100 }),
  variety: varchar("variety", { length: 255 }),
  growthDuration: integer("growth_duration"), // in days
  expectedYield: decimal("expected_yield", { precision: 10, scale: 2 }), // in tons/kg
  status: varchar("status", { length: 100 }).default("GROWING"), // GROWING, HARVESTED
  plantedAt: timestamp("planted_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const soilReports = pgTable("soil_reports", {
  id: serial("id").primaryKey(),
  farmerId: integer("farmer_id").references(() => farmers.id).notNull(),
  ph: decimal("ph", { precision: 4, scale: 2 }),
  nitrogen: decimal("nitrogen", { precision: 8, scale: 2 }),
  potassium: decimal("potassium", { precision: 8, scale: 2 }),
  phosphorus: decimal("phosphorus", { precision: 8, scale: 2 }),
  moisture: decimal("moisture", { precision: 5, scale: 2 }),
  organicCarbon: decimal("organic_carbon", { precision: 5, scale: 2 }),
  recommendations: text("recommendations"),
  reportDate: timestamp("report_date").defaultNow(),
});

export const diseasePredictions = pgTable("disease_predictions", {
  id: serial("id").primaryKey(),
  farmerId: integer("farmer_id").references(() => farmers.id).notNull(),
  imageUrl: text("image_url"),
  diseaseName: varchar("disease_name", { length: 255 }),
  confidenceScore: decimal("confidence_score", { precision: 5, scale: 2 }),
  suggestedTreatment: text("suggested_treatment"),
  detectedAt: timestamp("detected_at").defaultNow(),
});

export const marketplaceProducts = pgTable("marketplace_products", {
  id: serial("id").primaryKey(),
  farmerId: integer("farmer_id").references(() => farmers.id).notNull(),
  productName: varchar("product_name", { length: 255 }).notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  quantity: decimal("quantity", { precision: 10, scale: 2 }).notNull(),
  unit: varchar("unit", { length: 50 }),
  contactDetails: varchar("contact_details", { length: 255 }),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  expiresAt: timestamp("expires_at").notNull(),
});
