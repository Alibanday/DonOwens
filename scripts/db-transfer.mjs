/*
 * Copies the site's data from one database to another, through a JSON file.
 *
 *   node scripts/db-transfer.mjs export   reads the database DATABASE_URL points at
 *                                         and writes prisma/data-export.json
 *   node scripts/db-transfer.mjs import   writes that file into the database
 *                                         DATABASE_URL points at (the new Supabase one)
 *
 * The export holds password hashes and customer details: it is kept out of git
 * (.gitignore) and should be deleted once the import is done.
 * Import only adds rows; it skips any that already exist (same id), so it is safe to re-run.
 */
import { readFile, writeFile } from "node:fs/promises";
import { PrismaClient } from "@prisma/client";

const FILE = new URL("../prisma/data-export.json", import.meta.url);

/* Parents before children, so every link points at a row that is already there */
const MODELS = [
  "user", "siteSettings", "product", "course", "client", "testimonial", "faqItem",
  "blogPost", "blogComment", "stockMovement", "clientLog", "order", "orderItem",
  "inquiry", "appointment", "quoteRequest",
];

const mode = process.argv[2];
const prisma = new PrismaClient();

try {
  if (mode === "export") {
    const data = {};
    for (const m of MODELS) {
      data[m] = await prisma[m].findMany();
      console.log(`${m.padEnd(14)} ${data[m].length}`);
    }
    await writeFile(FILE, JSON.stringify(data, null, 2));
    console.log(`\nSaved to prisma/data-export.json`);
  } else if (mode === "import") {
    const data = JSON.parse(await readFile(FILE, "utf8"));
    for (const m of MODELS) {
      const rows = data[m] ?? [];
      if (rows.length === 0) { console.log(`${m.padEnd(14)} 0`); continue; }
      const { count } = await prisma[m].createMany({ data: rows, skipDuplicates: true });
      console.log(`${m.padEnd(14)} ${count} added of ${rows.length}`);
    }
    console.log("\nDone. Delete prisma/data-export.json now that the data is copied.");
  } else {
    console.log("Usage: node scripts/db-transfer.mjs export | import");
    process.exitCode = 1;
  }
} finally {
  await prisma.$disconnect();
}
