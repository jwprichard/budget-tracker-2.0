/**
 * Categorization Service
 *
 * Auto-categorizes transactions by matching against CategorizationRules.
 * Only touches uncategorized transactions — manual assignments are never overwritten.
 *
 * Architecture:
 * - Rules fetched ordered by priority ASC (0 = highest priority)
 * - Uncategorized = overlay is null OR overlay.categoryId is null
 * - First matching rule wins (case-insensitive merchant substring match)
 * - Errors are non-fatal: caller wraps in try/catch
 */

import { prisma } from "@/src/lib/db";

/**
 * Apply categorization rules to all uncategorized transactions for the given user.
 *
 * Uncategorized transactions are those where:
 *   - overlay is null (no overlay row exists), OR
 *   - overlay.categoryId is null (overlay exists but no category assigned)
 *
 * Manual category assignments (non-null categoryId) are never overwritten.
 *
 * @param userId - The user whose transactions to categorize
 * @returns Object with counts of categorized and skipped transactions
 */
export async function applyCategorizationRules(
  userId: string
): Promise<{ categorized: number; skipped: number }> {
  // Fetch all rules ordered by priority ASC (0 = highest priority)
  const rules = await prisma.categorizationRule.findMany({
    orderBy: { priority: "asc" },
  });

  // Early exit if no rules exist
  if (rules.length === 0) {
    return { categorized: 0, skipped: 0 };
  }

  // Find all uncategorized transactions for this user's accounts
  // Uncategorized = overlay is null OR overlay.categoryId is null
  const uncategorizedTransactions = await prisma.transaction.findMany({
    where: {
      account: {
        userId,
      },
      OR: [{ overlay: null }, { overlay: { categoryId: null } }],
    },
    select: {
      id: true,
      merchant: true,
    },
  });

  let categorized = 0;
  const skipped = uncategorizedTransactions.length;

  for (const transaction of uncategorizedTransactions) {
    // Find the first matching rule (priority already sorted ASC)
    const matchingRule = rules.find((rule) =>
      transaction.merchant
        .toLowerCase()
        .includes(rule.matchText.toLowerCase())
    );

    if (matchingRule) {
      // Upsert overlay with the matched category
      await prisma.transactionOverlay.upsert({
        where: { transactionId: transaction.id },
        update: { categoryId: matchingRule.categoryId },
        create: {
          transactionId: transaction.id,
          categoryId: matchingRule.categoryId,
        },
      });
      categorized++;
    }
  }

  return { categorized, skipped: skipped - categorized };
}
