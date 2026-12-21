export type UserRole = "ADMIN" | "EDITOR";

export type InquiryType = "CONTACT" | "ONE_ON_ONE" | "GYM_COACHING";
export type InquiryStatus = "NEW" | "CONTACTED" | "ARCHIVED";

export type AppointmentStatus = "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
export type QuoteStatus = "NEW" | "QUOTED" | "CLOSED";
export type CommentStatus = "PENDING" | "APPROVED" | "SPAM";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface ProductSpec {
  label: string;
  value: string;
  confirmed: boolean;
}

export interface PublicSiteSettings {
  businessName: string;
  tagline: string;
  phone: string;
  phoneHref: string;
  email: string;
  streetAddress: string;
  city: string;
  state: string;
  postalCode: string;
  mapQuery: string;
  yearsExperience: number;
  monthlyClientLimit: number;
  activeClientsCount: number;
}
