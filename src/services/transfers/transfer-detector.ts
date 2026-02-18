/**
 * Transfer Detection Service
 *
 * Detects transfer pairs between user's own accounts using confidence scoring.
 * Scoring factors: opposite amounts, date proximity, cross-account requirement.
 */

import { prisma } from "@/src/lib/db";
import Decimal from "decimal.js";
import type {
  TransferCandidate,
  TransferDetectionResult,
} from "./transfer-types";
import { AUTO_APPROVE_THRESHOLD, REVIEW_THRESHOLD } from "./transfer-types";

/**
 * Calculate confidence score for a potential transfer pair
 *
 * Scoring rules:
 * - Opposite amounts: +40 points (REQUIRED - skip if same sign)
 * - Different accounts: +30 points (REQUIRED - skip if same account)
 * - Date within 1 day: +35 points
 * - Date within 2 days: +30 points
 * - Date within 3-7 days: +10 points
 * - Date > 7 days: Skip pair
 *
 * @returns Confidence score (0-100) or null if pair should be skipped
 */
function calculateConfidence(
  tx1: { amountCents: bigint; date: Date; accountId: string },
  tx2: { amountCents: bigint; date: Date; accountId: string }
): { confidence: number; reasons: string[] } | null {
  const reasons: string[] = [];

  // REQUIRED: Different accounts
  if (tx1.accountId === tx2.accountId) {
    return null; // Skip same-account pairs
  }

  // REQUIRED: Opposite signs (one positive, one negative)
  const amount1 = new Decimal(tx1.amountCents.toString());
  const amount2 = new Decimal(tx2.amountCents.toString());

  if (amount1.isPositive() === amount2.isPositive()) {
    return null; // Skip if both same sign
  }

  // Check date proximity
  const dateDiffMs = Math.abs(tx1.date.getTime() - tx2.date.getTime());
  const dateDiffDays = dateDiffMs / (1000 * 60 * 60 * 24);

  if (dateDiffDays > 7) {
    return null; // Skip pairs more than 7 days apart
  }

  // Start scoring
  let confidence = 0;

  // Opposite amounts: +40 points
  confidence += 40;
  reasons.push("Opposite amounts");

  // Different accounts: +30 points
  confidence += 30;
  reasons.push("Different accounts");

  // Date proximity scoring
  if (dateDiffDays <= 1) {
    confidence += 35;
    reasons.push("Date within 1 day");
  } else if (dateDiffDays <= 2) {
    confidence += 30;
    reasons.push("Date within 2 days");
  } else if (dateDiffDays <= 7) {
    confidence += 10;
    reasons.push("Date within 3-7 days");
  }

  return { confidence, reasons };
}

/**
 * Detect potential transfer pairs for a user
 *
 * Groups transactions by absolute amount, then scores all pairs within each group.
 * Only returns pairs that meet minimum requirements (opposite signs, different accounts, date proximity).
 *
 * @param userId - User ID to detect transfers for
 * @returns Array of transfer candidates with confidence scores
 */
export async function detectTransfers(
  userId: string
): Promise<TransferCandidate[]> {
  // Fetch all transactions from last 90 days
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

  const transactions = await prisma.transaction.findMany({
    where: {
      account: {
        userId,
      },
      date: {
        gte: ninetyDaysAgo,
      },
    },
    include: {
      account: true,
    },
    orderBy: {
      date: "desc",
    },
  });

  // Group transactions by absolute amount
  const amountGroups = new Map<string, typeof transactions>();

  for (const tx of transactions) {
    const absAmount = new Decimal(tx.amountCents.toString()).abs().toString();

    if (!amountGroups.has(absAmount)) {
      amountGroups.set(absAmount, []);
    }
    amountGroups.get(absAmount)!.push(tx);
  }

  // Find transfer pairs within each amount group
  const candidates: TransferCandidate[] = [];

  for (const [_amount, group] of amountGroups) {
    if (group.length < 2) {
      continue; // Need at least 2 transactions to form a pair
    }

    // Check all pairs within this group
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const tx1 = group[i];
        const tx2 = group[j];

        const result = calculateConfidence(
          {
            amountCents: tx1.amountCents,
            date: tx1.date,
            accountId: tx1.accountId,
          },
          {
            amountCents: tx2.amountCents,
            date: tx2.date,
            accountId: tx2.accountId,
          }
        );

        if (result) {
          candidates.push({
            transactionId: tx1.id,
            matchedTransactionId: tx2.id,
            confidence: result.confidence,
            reasons: result.reasons,
          });
        }
      }
    }
  }

  // Sort by confidence (highest first)
  candidates.sort((a, b) => b.confidence - a.confidence);

  return candidates;
}

/**
 * Apply transfer detection with auto-approval
 *
 * Detects transfers, then auto-marks high-confidence pairs in TransactionOverlay.
 * Returns summary of auto-approved and pending-review candidates.
 *
 * @param userId - User ID to detect transfers for
 * @param autoApproveThreshold - Minimum confidence for auto-approval (default 80)
 * @returns Transfer detection result with auto-approved and pending-review lists
 */
export async function applyTransferDetection(
  userId: string,
  autoApproveThreshold: number = AUTO_APPROVE_THRESHOLD
): Promise<TransferDetectionResult> {
  const candidates = await detectTransfers(userId);

  // Split candidates by threshold
  const autoApproved: TransferCandidate[] = [];
  const pendingReview: TransferCandidate[] = [];

  for (const candidate of candidates) {
    if (candidate.confidence >= autoApproveThreshold) {
      autoApproved.push(candidate);
    } else if (candidate.confidence >= REVIEW_THRESHOLD) {
      pendingReview.push(candidate);
    }
  }

  // Auto-mark high-confidence transfers
  for (const candidate of autoApproved) {
    // Use transaction to mark both sides atomically
    await prisma.$transaction([
      // Mark first transaction as transfer
      prisma.transactionOverlay.upsert({
        where: {
          transactionId: candidate.transactionId,
        },
        update: {
          isTransfer: true,
          transferMatchId: candidate.matchedTransactionId,
        },
        create: {
          transactionId: candidate.transactionId,
          isTransfer: true,
          transferMatchId: candidate.matchedTransactionId,
        },
      }),
      // Mark matched transaction as transfer
      prisma.transactionOverlay.upsert({
        where: {
          transactionId: candidate.matchedTransactionId,
        },
        update: {
          isTransfer: true,
          transferMatchId: candidate.transactionId,
        },
        create: {
          transactionId: candidate.matchedTransactionId,
          isTransfer: true,
          transferMatchId: candidate.transactionId,
        },
      }),
    ]);
  }

  return {
    autoApproved,
    pendingReview,
    totalCandidates: candidates.length,
  };
}
