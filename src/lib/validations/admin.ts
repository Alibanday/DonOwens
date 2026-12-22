import { z } from "zod";

export const updateInquirySchema = z.object({
  status: z.enum(["NEW", "CONTACTED", "ARCHIVED"]).optional(),
  notes: z.string().max(4000).optional().nullable(),
});

export const updateAppointmentSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"]).optional(),
  scheduledAt: z.string().optional().nullable(),
  notes: z.string().max(4000).optional().nullable(),
});

export const updateQuoteSchema = z.object({
  status: z.enum(["NEW", "QUOTED", "CLOSED"]).optional(),
  quotedPrice: z.coerce.number().min(0).max(1000000).optional().nullable(),
  notes: z.string().max(4000).optional().nullable(),
});

export const updateCommentSchema = z.object({
  status: z.enum(["PENDING", "APPROVED", "SPAM"]),
});

export const blogPostSchema = z.object({
  title: z.string().trim().min(2, "Title is required.").max(180),
  slug: z.string().trim().min(2).max(180).optional(),
  excerpt: z.string().trim().min(10, "Excerpt should be at least 10 characters.").max(600),
  content: z.string().trim().min(10, "Content is required.").max(50000),
  pullQuote: z.string().trim().max(400).optional().or(z.literal("")),
  coverImage: z.string().trim().min(1, "Cover image URL is required.").max(500),
  coverAlt: z.string().trim().max(240).optional().or(z.literal("")),
  category: z.string().trim().min(2).max(60).default("Fitness"),
  published: z.boolean().default(false),
});

export const productSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(160).optional(),
  category: z.string().trim().min(2).max(80).default("Weight machines"),
  subtitle: z.string().trim().max(200).optional().or(z.literal("")),
  description: z.string().trim().min(10).max(5000),
  priceDollars: z.coerce.number().min(0).max(1000000).optional().nullable(),
  priceLabel: z.string().trim().max(80).default("Last listed price"),
  priceNote: z.string().trim().max(240).optional().or(z.literal("")),
  imageUrl: z.string().trim().min(1, "Add at least one product photo.").max(500),
  inStock: z.boolean().default(true),
  featured: z.boolean().default(false),
  published: z.boolean().default(true),
  specsJson: z.string().max(20000).optional().nullable(),
  galleryJson: z.string().max(20000).optional().nullable(),
  bannerUrl: z.string().trim().max(500).optional().nullable(),
  optionsJson: z.string().max(20000).optional().nullable(),
  trackStock: z.boolean().default(true),
});

export const testimonialSchema = z.object({
  authorName: z.string().trim().min(2).max(120),
  authorRole: z.string().trim().max(120).default("One on one client"),
  initials: z.string().trim().min(1).max(4).default("CO"),
  quote: z.string().trim().min(10).max(1200),
  metricVal: z.string().trim().max(20).optional().or(z.literal("")),
  metricUnit: z.string().trim().max(20).optional().or(z.literal("")),
  metricDesc: z.string().trim().max(200).optional().or(z.literal("")),
  featured: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  published: z.boolean().default(true),
});

export const faqSchema = z.object({
  question: z.string().trim().min(5).max(300),
  answer: z.string().trim().min(5).max(2000),
  category: z.enum(["GENERAL", "ONE_ON_ONE", "GYM_COACHING", "BOOKING"]).default("GENERAL"),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  published: z.boolean().default(true),
});

export const settingsSchema = z.object({
  businessName: z.string().trim().min(2).max(120),
  tagline: z.string().trim().min(5).max(400),
  phone: z.string().trim().min(7).max(40),
  phoneHref: z.string().trim().min(7).max(40),
  email: z.string().trim().email().max(160),
  streetAddress: z.string().trim().min(3).max(200),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(20),
  postalCode: z.string().trim().min(3).max(20),
  mapQuery: z.string().trim().min(3).max(240),
  yearsExperience: z.coerce.number().int().min(1).max(100),
  monthlyClientLimit: z.coerce.number().int().min(1).max(500),
  activeClientsCount: z.coerce.number().int().min(0).max(500),
});

/* ---------- Inventory, courses, clients, orders ---------- */

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal("")).nullable();
const optionalInt = (min: number, max: number) =>
  z.preprocess((v) => (v === "" || v === undefined ? null : v), z.coerce.number().int().min(min).max(max).nullable()).optional();
const optionalMoney = z.preprocess(
  (v) => (v === "" || v === undefined ? null : v),
  z.coerce.number().min(0).max(1000000).nullable()
).optional();

export const productEditSchema = productSchema.extend({
  sku: optionalText(60),
  stockQuantity: z.coerce.number().int().min(0).max(100000).default(0),
  lowStockThreshold: z.coerce.number().int().min(0).max(100000).default(2),
  costDollars: optionalMoney,
});

export const stockAdjustSchema = z.object({
  change: z.coerce.number().int().min(-100000).max(100000).refine((v) => v !== 0, "Enter how many units to add or remove."),
  reason: z.enum(["RESTOCK", "SALE", "RETURN", "ADJUSTMENT", "DAMAGED"]).default("ADJUSTMENT"),
  note: optionalText(300),
});

export const inventorySettingsSchema = z.object({
  sku: optionalText(60),
  lowStockThreshold: z.coerce.number().int().min(0).max(100000).optional(),
  costDollars: optionalMoney,
});

export const courseSchema = z.object({
  title: z.string().trim().min(2, "Title is required.").max(160),
  slug: z.string().trim().max(160).optional().or(z.literal("")),
  summary: z.string().trim().min(5, "Add a short summary.").max(300),
  description: z.string().trim().min(10, "Add a description.").max(8000),
  category: z.string().trim().min(2).max(80).default("Coaching"),
  format: z.enum(["IN_PERSON", "ONLINE", "HYBRID"]).default("IN_PERSON"),
  level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "ALL"]).default("ALL"),
  priceDollars: optionalMoney,
  durationWeeks: optionalInt(1, 520),
  sessions: optionalInt(1, 1000),
  capacity: optionalInt(1, 10000),
  imageUrl: optionalText(500),
  startDate: optionalText(40),
  published: z.boolean().default(false),
  featured: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const clientSchema = z.object({
  name: z.string().trim().min(2, "Name is required.").max(120),
  email: z.string().trim().email("Enter a valid email.").max(160).optional().or(z.literal("")).nullable(),
  phone: optionalText(40),
  program: z.string().trim().min(2).max(120).default("One on one coaching"),
  status: z.enum(["LEAD", "ACTIVE", "PAUSED", "PAST"]).default("ACTIVE"),
  startDate: optionalText(40),
  goals: optionalText(2000),
  notes: optionalText(4000),
});

export const clientLogSchema = z.object({
  type: z.enum(["SESSION", "CHECK_IN", "MEASUREMENT", "NUTRITION", "PAYMENT", "NOTE"]).default("SESSION"),
  title: z.string().trim().min(2, "Add a short title.").max(160),
  details: optionalText(4000),
  weightLbs: optionalMoney,
  loggedAt: optionalText(40),
});

export const orderItemSchema = z.object({
  kind: z.enum(["PRODUCT", "COURSE", "CUSTOM"]),
  productId: optionalText(60),
  courseId: optionalText(60),
  name: z.string().trim().max(160).optional().or(z.literal("")),
  unitPriceDollars: optionalMoney,
  quantity: z.coerce.number().int().min(1).max(1000).default(1),
});

export const orderSchema = z.object({
  clientId: optionalText(60),
  customerName: z.string().trim().min(2, "Customer name is required.").max(120),
  customerEmail: z.string().trim().email("Enter a valid email.").max(160).optional().or(z.literal("")).nullable(),
  customerPhone: optionalText(40),
  status: z.enum(["PENDING", "PAID", "FULFILLED", "CANCELLED", "REFUNDED"]).default("PENDING"),
  paymentMethod: optionalText(60),
  notes: optionalText(4000),
  items: z.array(orderItemSchema).min(1, "Add at least one item.").max(50),
});

export const updateOrderSchema = z.object({
  status: z.enum(["PENDING", "PAID", "FULFILLED", "CANCELLED", "REFUNDED"]).optional(),
  paymentMethod: optionalText(60),
  notes: optionalText(4000),
});
