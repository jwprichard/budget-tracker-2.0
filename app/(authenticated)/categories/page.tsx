/**
 * Categories Page (Server Component)
 *
 * Loads all non-archived categories and categorization rules via Prisma,
 * then passes them to the CategoriesPage client component.
 */

export const dynamic = "force-dynamic";

import { prisma } from "@/src/lib/db";
import { CategoriesPage } from "./components/categories-page";

export default async function CategoriesServerPage() {
  const [categories, rules] = await Promise.all([
    prisma.category.findMany({
      where: { isArchived: false },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.categorizationRule.findMany({
      orderBy: { priority: "asc" },
      include: { category: true },
    }),
  ]);

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Categories</h1>
      <CategoriesPage categories={categories} rules={rules} />
    </div>
  );
}
