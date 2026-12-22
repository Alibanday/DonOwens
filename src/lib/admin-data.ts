import type { Prisma } from "@prisma/client";
import type { z } from "zod";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/slug";
import type { courseSchema } from "@/lib/validations/admin";

/* Helpers shared by the admin APIs for inventory, orders, courses and clients */

type Tx = Prisma.TransactionClient;

/* Order statuses that hold stock and course places */
export const ACTIVE_ORDER_STATUSES = ["PENDING", "PAID", "FULFILLED"];

export class AdminError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
    this.name = "AdminError";
  }
}

export function dollarsToCents(value: number | null | undefined) {
  return value == null ? null : Math.round(value * 100);
}

/* "2026-12-22" or a full date-time; blank means none */
export function parseDate(value: string | null | undefined) {
  if (!value) return null;
  const d = new Date(value.length === 10 ? `${value}T12:00:00Z` : value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function blankToNull(value: string | null | undefined) {
  return value ? value : null;
}

/* Changes a product's stock and records why. Refuses to go below zero. */
export async function adjustStock(
  tx: Tx,
  productId: string,
  change: number,
  reason: string,
  note?: string | null,
  orderId?: string | null
) {
  const product = await tx.product.findUnique({ where: { id: productId }, select: { stockQuantity: true, name: true } });
  if (!product) throw new AdminError("Product not found.", 404);
  const balance = product.stockQuantity + change;
  if (balance < 0) {
    throw new AdminError(`Only ${product.stockQuantity} of "${product.name}" in stock.`, 409);
  }
  await tx.product.update({ where: { id: productId }, data: { stockQuantity: balance, inStock: balance > 0 } });
  await tx.stockMovement.create({
    data: { productId, change, reason, note: note || null, orderId: orderId || null, balance },
  });
  return balance;
}

/* Places already taken on a course by open orders */
export async function courseSeatsTaken(tx: Tx | typeof prisma, courseId: string, excludeOrderId?: string) {
  const agg = await tx.orderItem.aggregate({
    _sum: { quantity: true },
    where: {
      courseId,
      order: { status: { in: ACTIVE_ORDER_STATUSES }, ...(excludeOrderId ? { id: { not: excludeOrderId } } : {}) },
    },
  });
  return agg._sum.quantity ?? 0;
}

export async function nextOrderNumber(tx: Tx) {
  const all = await tx.order.findMany({ select: { number: true } });
  const max = all.reduce((m, o) => {
    const n = parseInt(o.number.replace(/\D/g, ""), 10);
    return Number.isFinite(n) && n > m ? n : m;
  }, 1000);
  return `DOF-${max + 1}`;
}

/* Takes or returns the stock and places an order holds */
export async function applyOrderStock(tx: Tx, orderId: string, direction: "take" | "return") {
  const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) throw new AdminError("Order not found.", 404);
  for (const item of order.items) {
    if (item.kind === "PRODUCT" && item.productId) {
      // Made-to-order products are always available, so their stock is not counted
      const tracked = await tx.product.findUnique({ where: { id: item.productId }, select: { trackStock: true } });
      if (tracked && !tracked.trackStock) continue;
      await adjustStock(
        tx,
        item.productId,
        direction === "take" ? -item.quantity : item.quantity,
        direction === "take" ? "SALE" : "RETURN",
        `Order ${order.number}`,
        order.id
      );
    }
    if (direction === "take" && item.kind === "COURSE" && item.courseId) {
      const course = await tx.course.findUnique({ where: { id: item.courseId }, select: { capacity: true, title: true } });
      if (course?.capacity != null) {
        const taken = await courseSeatsTaken(tx, item.courseId, order.id);
        if (taken + item.quantity > course.capacity) {
          throw new AdminError(`"${course.title}" has ${Math.max(0, course.capacity - taken)} places left.`, 409);
        }
      }
    }
  }
}

export function courseData(body: z.infer<typeof courseSchema>) {
  return {
    title: body.title,
    slug: slugify(body.slug || body.title),
    summary: body.summary,
    description: body.description,
    category: body.category,
    format: body.format,
    level: body.level,
    priceCents: dollarsToCents(body.priceDollars),
    durationWeeks: body.durationWeeks ?? null,
    sessions: body.sessions ?? null,
    capacity: body.capacity ?? null,
    imageUrl: blankToNull(body.imageUrl),
    startDate: parseDate(body.startDate),
    published: body.published,
    featured: body.featured,
    sortOrder: body.sortOrder,
  };
}
