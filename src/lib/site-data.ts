import { prisma } from "@/lib/db";
import type { PublicSiteSettings } from "@/types";

export const DEFAULT_SITE_SETTINGS: PublicSiteSettings = {
  businessName: "Don Owens Fitness",
  tagline: "Everyone should enjoy health, nutrition and a balanced and happy lifestyle.",
  phone: "(317) 496-6244",
  phoneHref: "+13174966244",
  email: "info@donowensfitness.com",
  streetAddress: "14701 Cumberland Rd Ste 430",
  city: "Noblesville",
  state: "IN",
  postalCode: "46060",
  mapQuery: "14701 Cumberland Rd Ste 430, Noblesville, IN 46060",
  yearsExperience: 40,
  monthlyClientLimit: 12,
  activeClientsCount: 9,
};

export async function getPublicSiteSettings(): Promise<PublicSiteSettings> {
  try {
    const row = await prisma.siteSettings.findUnique({
      where: { id: "default" },
    });
    if (!row) return DEFAULT_SITE_SETTINGS;
    return {
      businessName: row.businessName,
      tagline: row.tagline,
      phone: row.phone,
      phoneHref: row.phoneHref,
      email: row.email,
      streetAddress: row.streetAddress,
      city: row.city,
      state: row.state,
      postalCode: row.postalCode,
      mapQuery: row.mapQuery,
      yearsExperience: row.yearsExperience,
      monthlyClientLimit: row.monthlyClientLimit,
      activeClientsCount: row.activeClientsCount,
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function getPublishedFaqs(category?: string) {
  try {
    return await prisma.faqItem.findMany({
      where: {
        published: true,
        ...(category ? { category } : {}),
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
  } catch {
    return [];
  }
}
