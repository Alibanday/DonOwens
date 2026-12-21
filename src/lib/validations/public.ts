import { z } from "zod";

export const inquirySchema = z.object({
  type: z.enum(["CONTACT", "ONE_ON_ONE", "GYM_COACHING"]).default("CONTACT"),
  name: z.string().trim().min(2, "Please enter your name.").max(120),
  email: z.string().trim().email("Please enter a valid email address.").max(160),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  organization: z.string().trim().max(140).optional().or(z.literal("")),
  teamSize: z.string().trim().max(40).optional().or(z.literal("")),
  subject: z.string().trim().max(160).optional().or(z.literal("")),
  message: z.string().trim().min(1, "Please share a quick message.").max(4000),
});

export const appointmentSchema = z.object({
  service: z.string().trim().min(2, "Please select what you would like to discuss.").max(120),
  preferredDays: z.array(z.string().trim().max(20)).max(7).default([]),
  preferredTimes: z.array(z.string().trim().max(20)).max(3).default([]),
  name: z.string().trim().min(2, "Please enter your name.").max(120),
  email: z.string().trim().email("Please enter a valid email address.").max(160),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  message: z.string().trim().max(3000).optional().or(z.literal("")),
});

export const quoteRequestSchema = z.object({
  productId: z.string().trim().max(80).optional().or(z.literal("")),
  productName: z.string().trim().min(2, "Product name is required.").max(160),
  name: z.string().trim().min(2, "Please enter your name.").max(120),
  email: z.string().trim().email("Please enter a valid email address.").max(160),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  organization: z.string().trim().max(140).optional().or(z.literal("")),
  quantity: z.coerce.number().int().min(1).max(100).default(1),
  message: z.string().trim().max(3000).optional().or(z.literal("")),
});

export const commentSchema = z.object({
  postSlug: z.string().trim().min(1).max(160),
  authorName: z.string().trim().min(2, "Please enter your name.").max(100),
  authorEmail: z.string().trim().email("Please enter a valid email address.").max(160),
  website: z
    .string()
    .trim()
    .max(200)
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => !val || /^https?:\/\//i.test(val) || /^[a-z0-9.-]+\.[a-z]{2,}/i.test(val),
      "Please enter a valid website URL."
    ),
  content: z.string().trim().min(3, "Please write a comment before submitting.").max(2500),
});

/* ---------- Shop ---------- */
export const cartLineSchema = z.object({
  productId: z.string().trim().min(1).max(60),
  quantity: z.coerce.number().int().min(1).max(99),
  options: z.record(z.string().max(80), z.string().max(120)).optional(),
});

export const cartSchema = z.object({
  items: z.array(cartLineSchema).max(50),
});

export const checkoutSchema = z.object({
  items: z.array(cartLineSchema).min(1, "Your cart is empty.").max(50),
  name: z.string().trim().min(2, "Enter your name.").max(120),
  email: z.string().trim().email("Enter a valid email address.").max(160),
  phone: z.string().trim().min(7, "Enter a phone number so Don can confirm your order.").max(40),
  fulfilment: z.enum(["PICKUP", "DELIVERY"]),
  address: z.string().trim().max(200).optional().or(z.literal("")),
  city: z.string().trim().max(80).optional().or(z.literal("")),
  state: z.string().trim().max(40).optional().or(z.literal("")),
  postalCode: z.string().trim().max(20).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
});
