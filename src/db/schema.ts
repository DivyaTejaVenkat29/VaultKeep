import {
  sqliteTable,
  text,
  integer,
  real,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  planTier: text("plan_tier", { enum: ["FREE", "PRO"] })
    .notNull()
    .default("FREE"),
  vaultToken: text("vault_token").notNull().unique(),
  createdAt: text("created_at").notNull(),
});
export const households = sqliteTable("households", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  inviteCode: text("invite_code").notNull().unique(),
  ownerId: text("owner_id")
    .notNull()
    .references(() => users.id),
});
export const members = sqliteTable(
  "household_members",
  {
    id: text("id").primaryKey(),
    householdId: text("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["OWNER", "MEMBER"] }).notNull(),
    joinedAt: text("joined_at").notNull(),
  },
  (t) => [uniqueIndex("member_unique").on(t.householdId, t.userId)],
);
export const appliances = sqliteTable("appliances", {
  id: text("id").primaryKey(),
  householdId: text("household_id")
    .notNull()
    .references(() => households.id, { onDelete: "cascade" }),
  createdById: text("created_by_id")
    .notNull()
    .references(() => users.id),
  name: text("name").notNull(),
  category: text("category").notNull(),
  brand: text("brand").notNull(),
  modelNumber: text("model_number").notNull().default(""),
  serialNumber: text("serial_number").notNull().default(""),
  roomLocation: text("room_location").notNull(),
  purchaseDate: text("purchase_date").notNull(),
  purchaseDateVerified: integer("purchase_date_verified", { mode: "boolean" })
    .notNull()
    .default(false),
  purchasePrice: real("purchase_price").notNull().default(0),
  currency: text("currency").notNull().default("INR"),
  retailerName: text("retailer_name").notNull().default(""),
  invoiceImageUrl: text("invoice_image_url"),
  serialStickerImageUrl: text("serial_sticker_image_url"),
  productImageUrl: text("product_image_url"),
  brandSupportPhone: text("brand_support_phone").notNull().default(""),
  brandSupportUrl: text("brand_support_url").notNull().default(""),
  brandSupportEmail: text("brand_support_email").notNull().default(""),
  extractionConfidence: real("extraction_confidence"),
  rawExtractedJson: text("raw_extracted_json", { mode: "json" }),
  notes: text("notes").notNull().default(""),
  reviewStatus: text("review_status", { enum: ["VERIFIED", "PENDING_REVIEW"] })
    .notNull()
    .default("VERIFIED"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});
export const coverages = sqliteTable("warranty_coverages", {
  id: text("id").primaryKey(),
  applianceId: text("appliance_id")
    .notNull()
    .references(() => appliances.id, { onDelete: "cascade" }),
  componentName: text("component_name").notNull(),
  durationMonths: integer("duration_months").notNull(),
  isEstimate: integer("is_estimate", { mode: "boolean" })
    .notNull()
    .default(true),
  startBasis: text("start_basis", {
    enum: ["PURCHASE", "AFTER_STANDARD", "CUSTOM", "UNKNOWN"],
  })
    .notNull()
    .default("PURCHASE"),
  standardMonths: integer("standard_months").notNull().default(0),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  status: text("status", {
    enum: ["ACTIVE", "EXPIRING_SOON", "EXPIRED", "UNKNOWN", "UPCOMING"],
  }).notNull(),
  alert30DaySent: integer("alert_30_day_sent", { mode: "boolean" })
    .notNull()
    .default(false),
});
export const serviceLogs = sqliteTable("service_logs", {
  id: text("id").primaryKey(),
  applianceId: text("appliance_id")
    .notNull()
    .references(() => appliances.id, { onDelete: "cascade" }),
  serviceDate: text("service_date").notNull(),
  serviceType: text("service_type").notNull(),
  technicianOrVendor: text("technician_or_vendor").notNull(),
  cost: real("cost").notNull(),
  notes: text("notes").notNull(),
  receiptImageUrl: text("receipt_image_url"),
  nextServiceDate: text("next_service_date"),
});
export const notifications = sqliteTable("notifications", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  applianceId: text("appliance_id").references(() => appliances.id, {
    onDelete: "cascade",
  }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  dedupeKey: text("dedupe_key").notNull().unique(),
  read: integer("read", { mode: "boolean" }).notNull().default(false),
  delivered: integer("delivered", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
});
export const ingestions = sqliteTable("inbound_ingestions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  provider: text("provider").notNull(),
  externalId: text("external_id").notNull().unique(),
  payload: text("payload", { mode: "json" }).notNull(),
  status: text("status").notNull(),
  applianceId: text("appliance_id").references(() => appliances.id, {
    onDelete: "set null",
  }),
  createdAt: text("created_at").notNull(),
});
export const uploads = sqliteTable("uploads", {
  id: text("id").primaryKey(),
  householdId: text("household_id")
    .notNull()
    .references(() => households.id),
  filename: text("filename").notNull(),
  mime: text("mime").notNull(),
  createdAt: text("created_at").notNull(),
});
export const magicTokens = sqliteTable("magic_tokens", {
  tokenHash: text("token_hash").primaryKey(),
  email: text("email").notNull(),
  expiresAt: integer("expires_at").notNull(),
});
export const rateLimits = sqliteTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: integer("reset_at").notNull(),
});
