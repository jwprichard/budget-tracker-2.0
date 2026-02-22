"use server";

/**
 * Transaction Server Actions
 *
 * Server actions for transaction modifications via TransactionOverlay.
 * Preserves immutability of Transaction records.
 */

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/src/lib/db";

// Validation schema for note updates
const updateNotesSchema = z.object({
  transactionId: z.string().cuid(),
  notes: z.string().max(500),
});

// Validation schema for transfer toggle
const toggleTransferSchema = z.object({
  transactionId: z.string().cuid(),
  isTransfer: z.boolean(),
});

// Validation schema for category assignment
const assignCategorySchema = z.object({
  transactionId: z.string().cuid(),
  categoryId: z.string().cuid().nullable(),
});

/**
 * Update transaction notes
 *
 * Upserts TransactionOverlay with new notes. Preserves other overlay fields.
 *
 * @param data - Transaction ID and notes text
 * @returns Success result or error
 */
export async function updateTransactionNotes(data: {
  transactionId: string;
  notes: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    // Validate input
    const validated = updateNotesSchema.parse(data);

    // Upsert overlay with notes
    await prisma.transactionOverlay.upsert({
      where: {
        transactionId: validated.transactionId,
      },
      update: {
        notes: validated.notes,
      },
      create: {
        transactionId: validated.transactionId,
        notes: validated.notes,
      },
    });

    return { success: true };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: `Validation error: ${error.errors.map((e) => e.message).join(", ")}`,
      };
    }

    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Toggle transfer status
 *
 * Marks or unmarks a transaction as a transfer in TransactionOverlay.
 * When unmarking (isTransfer=false), also clears transferMatchId.
 * When marking (isTransfer=true), does NOT auto-detect match (manual mark).
 *
 * @param data - Transaction ID and transfer status
 * @returns Success result or error
 */
export async function toggleTransferStatus(data: {
  transactionId: string;
  isTransfer: boolean;
}): Promise<{ success: boolean; error?: string }> {
  try {
    // Validate input
    const validated = toggleTransferSchema.parse(data);

    // Upsert overlay with transfer status
    await prisma.transactionOverlay.upsert({
      where: {
        transactionId: validated.transactionId,
      },
      update: {
        isTransfer: validated.isTransfer,
        // Clear transferMatchId when unmarking
        transferMatchId: validated.isTransfer ? undefined : null,
      },
      create: {
        transactionId: validated.transactionId,
        isTransfer: validated.isTransfer,
      },
    });

    return { success: true };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: `Validation error: ${error.errors.map((e) => e.message).join(", ")}`,
      };
    }

    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Assign (or clear) a category on a transaction
 *
 * Upserts TransactionOverlay with new categoryId. Preserves other overlay fields.
 * Pass null to clear the category (show as Uncategorized).
 * Calls revalidatePath('/reports') after successful upsert for cross-page cache consistency.
 * Transactions page updates optimistically via local state (no revalidatePath needed there).
 *
 * @param data - Transaction ID and category ID (or null to clear)
 * @returns Success result or error
 */
export async function assignCategory(data: {
  transactionId: string;
  categoryId: string | null;
}): Promise<{ success: boolean; error?: string }> {
  try {
    // Validate input
    const validated = assignCategorySchema.parse(data);

    // Upsert overlay with categoryId
    await prisma.transactionOverlay.upsert({
      where: {
        transactionId: validated.transactionId,
      },
      update: {
        categoryId: validated.categoryId,
      },
      create: {
        transactionId: validated.transactionId,
        categoryId: validated.categoryId,
      },
    });

    // Revalidate reports page so category breakdown reflects new assignment
    revalidatePath('/reports');

    return { success: true };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: `Validation error: ${error.errors.map((e) => e.message).join(", ")}`,
      };
    }

    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
