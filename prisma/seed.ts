import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Don Owens Fitness database...");

  // 1. Seed Admin User
  const adminEmail = (process.env.ADMIN_SEED_EMAIL || "admin@donowensfitness.com").toLowerCase();
  const adminPassword = process.env.ADMIN_SEED_PASSWORD || "ChangeMeNow!2026";
  const adminName = process.env.ADMIN_SEED_NAME || "Don Owens";
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: adminName,
      passwordHash,
      role: "ADMIN",
      isActive: true,
    },
  });

  // 2. Seed Site Settings
  await prisma.siteSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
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
    },
  });

  // 3. Seed Products
  const powerPress = await prisma.product.upsert({
    where: { slug: "power-press-machine" },
    update: {},
    create: {
      slug: "power-press-machine",
      name: "Power Press Machine",
      category: "Weight machines",
      subtitle: "Chest and triceps · Dynabody Fitness",
      description:
        "The Power Press designed by Dynabody Fitness is one of the hottest Chest and Tricep machines on the market today. Designed by Powerlifter Keith Harrison, he has successfully put the piece in multiple D1 Football programs in the southeast.",
      priceCents: 249500,
      priceLabel: "Last listed price",
      priceNote: "Call to confirm current price and delivery.",
      imageUrl: "https://www.donowensfitness.com/wp-content/uploads/2021/09/Steel-Rack-Red.png",
      galleryJson: JSON.stringify([
        "https://www.donowensfitness.com/wp-content/uploads/2021/09/DynaBody4.21.21-2.jpg",
      ]),
      specsJson: JSON.stringify([
        { label: "Price", value: "$2,495", confirmed: false },
        { label: "Category", value: "Weight machines", confirmed: true },
        { label: "Target muscles", value: "Chest and triceps", confirmed: true },
        { label: "Builder", value: "Dynabody Fitness", confirmed: true },
        { label: "Finishes", value: "Shown in red and green", confirmed: false },
        { label: "Warranty and delivery", value: "Coverage, shipping and setup confirmed by phone", confirmed: false },
      ]),
      inStock: true,
      featured: true,
      published: true,
    },
  });

  // 4. Seed Blog Posts
  await prisma.blogPost.upsert({
    where: { slug: "seize-the-day" },
    update: {},
    create: {
      slug: "seize-the-day",
      title: "Seize the Day",
      excerpt:
        "The older we get in life the more we realize that success is received from your environment. So control your thoughts and your ideas inside yourself.",
      content: [
        "## Things to consider:",
        "The older we get in life the more we realize that success is received from your environment. So control your thoughts and your ideas inside yourself.",
        "Continuously make suggestions to yourself throughout the day and eventually they will be received automatically by your subconscious mind.",
      ].join("\n\n"),
      pullQuote: "Use your five senses as a guidepost, because only you can get results for you.",
      coverImage: "https://www.donowensfitness.com/wp-content/uploads/2021/10/gr_c-2.jpg",
      coverAlt: "Two people standing on red rocks at the Grand Canyon under a bright blue sky",
      category: "Fitness",
      readTimeMinutes: 1,
      published: true,
      publishedAt: new Date("2021-10-09T12:00:00Z"),
      authorId: admin.id,
      authorName: "Don Owens",
    },
  });

  // 5. Seed Testimonials (idempotent check)
  const testimonialCount = await prisma.testimonial.count();
  if (testimonialCount === 0) {
    await prisma.testimonial.create({
      data: {
        authorName: "Donald W",
        authorRole: "One on one client",
        initials: "DW",
        quote:
          "Don Owens was able to kickstart my weight loss of over 125 pounds. His stretches and regular workouts I found to be critical!",
        metricVal: "125",
        metricUnit: "lbs",
        metricDesc: "Lost by Donald W with Don's coaching",
        featured: true,
        sortOrder: 0,
        published: true,
      },
    });
  }

  // 6. Seed FAQs (idempotent check)
  const faqCount = await prisma.faqItem.count();
  if (faqCount === 0) {
    await prisma.faqItem.createMany({
      data: [
        {
          question: "How many clients do you take on?",
          answer: "I only take on 12 customers monthly, so every client gets a hands-on, one-on-one approach.",
          category: "GENERAL",
          sortOrder: 1,
          published: true,
        },
        {
          question: "Do you help with nutrition?",
          answer: "Yes. One on one coaching includes individual custom diets built around your goals and your lifestyle.",
          category: "GENERAL",
          sortOrder: 2,
          published: true,
        },
        {
          question: "Can you train the staff at my gym?",
          answer:
            "Yes. I have a proven formula to take current employees and new hires through a process that provides results and efficiency.",
          category: "GENERAL",
          sortOrder: 3,
          published: true,
        },
        {
          question: "How much experience do you have?",
          answer:
            "We have coached, taught, trained, managed and organized fitness centers across the country for going on forty years.",
          category: "GENERAL",
          sortOrder: 4,
          published: true,
        },
        {
          question: "How do I get started?",
          answer: "Fill out the contact form or call (317) 496-6244 to book a consultation.",
          category: "GENERAL",
          sortOrder: 5,
          published: true,
        },
      ],
    });
  }

  // 6b. The questions on the coaching and booking pages (Admin > FAQs, one group per page)
  const experience = "We have coached, taught, trained, managed and organized fitness centers across the country for going on forty years.";
  const getStarted = "Fill out the contact form or call (317) 496-6244 to book a consultation.";
  if ((await prisma.faqItem.count({ where: { category: "ONE_ON_ONE" } })) === 0) {
    await prisma.faqItem.createMany({
      data: [
        { category: "ONE_ON_ONE", sortOrder: 1, published: true, question: "How many clients do you take on?", answer: "I only take on 12 customers monthly, so every client gets a hands-on, one-on-one approach." },
        { category: "ONE_ON_ONE", sortOrder: 2, published: true, question: "Do you help with nutrition?", answer: "Yes. One on one coaching includes individual custom diets built around your goals and your lifestyle." },
        { category: "ONE_ON_ONE", sortOrder: 3, published: true, question: "How much experience do you have?", answer: experience },
        { category: "ONE_ON_ONE", sortOrder: 4, published: true, question: "How do I get started?", answer: getStarted },
      ],
    });
  }
  if ((await prisma.faqItem.count({ where: { category: "GYM_COACHING" } })) === 0) {
    await prisma.faqItem.createMany({
      data: [
        { category: "GYM_COACHING", sortOrder: 1, published: true, question: "Can you train the staff at my gym?", answer: "Yes. I have a proven formula to take current employees and new hires through a process that provides results and efficiency." },
        { category: "GYM_COACHING", sortOrder: 2, published: true, question: "How much experience do you have?", answer: experience },
        { category: "GYM_COACHING", sortOrder: 3, published: true, question: "How do I get started?", answer: getStarted },
      ],
    });
  }
  if ((await prisma.faqItem.count({ where: { category: "BOOKING" } })) === 0) {
    await prisma.faqItem.createMany({
      data: [
        { category: "BOOKING", sortOrder: 1, published: true, question: "How do I get started?", answer: getStarted },
        { category: "BOOKING", sortOrder: 2, published: true, question: "How many clients do you take on?", answer: "I only take on 12 customers monthly, so every client gets a hands-on, one-on-one approach." },
        { category: "BOOKING", sortOrder: 3, published: true, question: "Can you train the staff at my gym?", answer: "Yes. I have a proven formula to take current employees and new hires through a process that provides results and efficiency." },
      ],
    });
  }

  // 7. Seed sample records so the admin dashboard is immediately clear (only when empty)
  if ((await prisma.inquiry.count()) === 0) {
    await prisma.inquiry.createMany({
      data: [
        {
          type: "ONE_ON_ONE",
          name: "Sarah Miller",
          email: "sarah.example@email.com",
          phone: "(317) 555-0148",
          subject: "One on one coaching",
          message: "Looking to build strength and get a realistic nutrition plan for the next 6 months.",
          status: "NEW",
        },
        {
          type: "GYM_COACHING",
          name: "Marcus Bennett",
          email: "marcus.example@club.com",
          organization: "Northside Barbell Club",
          teamSize: "8",
          subject: "Coaching for your gym",
          message: "Interested in onboarding training for 3 new trainers and 5 existing coaches.",
          status: "CONTACTED",
        },
      ],
    });
  }

  if ((await prisma.appointment.count()) === 0) {
    await prisma.appointment.create({
      data: {
        service: "One on one coaching",
        preferredDays: JSON.stringify(["Tuesday", "Thursday"]),
        preferredTimes: JSON.stringify(["Morning"]),
        name: "David Carter",
        email: "david.example@email.com",
        phone: "(317) 555-0192",
        message: "Would love to schedule an initial consultation next week.",
        status: "PENDING",
      },
    });
  }

  if ((await prisma.quoteRequest.count()) === 0) {
    await prisma.quoteRequest.create({
      data: {
        productId: powerPress.id,
        productName: powerPress.name,
        name: "Coach Ryan Hayes",
        email: "ryan.example@school.edu",
        phone: "(317) 555-0166",
        organization: "Hamilton Strength Program",
        quantity: 2,
        message: "Looking for red frame finish and delivery timeline to Noblesville.",
        status: "NEW",
      },
    });
  }

  console.log(`Seed complete. Admin email: ${adminEmail}`);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
