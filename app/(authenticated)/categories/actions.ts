"use server";

/**
 * Category and Rule Server Actions
 *
 * Server actions for category management and categorization rule CRUD.
 * Custom categories can be created, edited, and archived.
 * Default categories are locked (cannot be modified or archived).
 * Rules can be created, updated, deleted, and reordered.
 */

import { z } from "zod";
import { prisma } from "@/src/lib/db";
import { revalidatePath } from "next/cache";

// ---- Validation Schemas ----

const createCategorySchema = z.object({
  name: z.string().min(1).max(50),
  type: z.enum(["income", "expense"]),
  icon: z.string().optional(),
  color: z.string().optional(),
});

const editCategorySchema = z.object({
  id: z.string().cuid(),
  name: z.string().min(1).max(50),
  icon: z.string().optional(),
  color: z.string().optional(),
});

const categoryIdSchema = z.string().cuid();

const createRuleSchema = z.object({
  matchText: z.string().min(1).max(100),
  categoryId: z.string().cuid(),
});

const updateRuleSchema = z.object({
  id: z.string().cuid(),
  matchText: z.string().min(1).max(100),
  categoryId: z.string().cuid(),
});

const reorderRulesSchema = z.array(
  z.object({
    id: z.string().cuid(),
    priority: z.number().int().min(0),
  })
);

// ---- Category Actions ----

/**
 * Create a new custom category.
 */
export async function createCategory(data: {
  name: string;
  type: string;
  icon?: string;
  color?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const validated = createCategorySchema.parse(data);

    await prisma.category.create({
      data: {
        name: validated.name,
        type: validated.type,
        icon: validated.icon ?? null,
        color: validated.color ?? null,
        isDefault: false,
        isArchived: false,
      },
    });

    revalidatePath("/categories");
    revalidatePath("/transactions");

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
 * Edit a custom category name, icon, and color.
 * Default categories cannot be edited.
 */
export async function editCategory(data: {
  id: string;
  name: string;
  icon?: string;
  color?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const validated = editCategorySchema.parse(data);

    const existing = await prisma.category.findUnique({
      where: { id: validated.id },
    });

    if (!existing) {
      return { success: false, error: "Category not found" };
    }

    if (existing.isDefault) {
      return {
        success: false,
        error: "Default categories cannot be edited",
      };
    }

    await prisma.category.update({
      where: { id: validated.id },
      data: {
        name: validated.name,
        icon: validated.icon ?? null,
        color: validated.color ?? null,
      },
    });

    revalidatePath("/categories");
    revalidatePath("/transactions");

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
 * Archive a custom category.
 * Atomically nulls all transaction overlay categoryIds, then sets isArchived = true.
 * Default categories cannot be archived.
 */
export async function archiveCategory(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const validatedId = categoryIdSchema.parse(id);

    const existing = await prisma.category.findUnique({
      where: { id: validatedId },
    });

    if (!existing) {
      return { success: false, error: "Category not found" };
    }

    if (existing.isDefault) {
      return {
        success: false,
        error: "Default categories cannot be archived",
      };
    }

    // Atomically: null all transaction overlays for this category, then archive
    await prisma.$transaction([
      prisma.transactionOverlay.updateMany({
        where: { categoryId: validatedId },
        data: { categoryId: null },
      }),
      prisma.category.update({
        where: { id: validatedId },
        data: { isArchived: true },
      }),
    ]);

    revalidatePath("/categories");
    revalidatePath("/transactions");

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

// ---- Rule Actions ----

/**
 * Create a new categorization rule.
 * Priority is set to max existing + 1 so new rules go to bottom.
 */
export async function createRule(data: {
  matchText: string;
  categoryId: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const validated = createRuleSchema.parse(data);

    // Find max existing priority
    const maxPriorityRule = await prisma.categorizationRule.findFirst({
      orderBy: { priority: "desc" },
      select: { priority: true },
    });

    const nextPriority = (maxPriorityRule?.priority ?? -1) + 1;

    await prisma.categorizationRule.create({
      data: {
        matchText: validated.matchText,
        categoryId: validated.categoryId,
        priority: nextPriority,
      },
    });

    revalidatePath("/categories");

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
 * Update an existing categorization rule.
 */
export async function updateRule(data: {
  id: string;
  matchText: string;
  categoryId: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const validated = updateRuleSchema.parse(data);

    await prisma.categorizationRule.update({
      where: { id: validated.id },
      data: {
        matchText: validated.matchText,
        categoryId: validated.categoryId,
      },
    });

    revalidatePath("/categories");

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
 * Delete a categorization rule.
 */
export async function deleteRule(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const validatedId = categoryIdSchema.parse(id);

    await prisma.categorizationRule.delete({
      where: { id: validatedId },
    });

    revalidatePath("/categories");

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
 * Reorder categorization rules by updating their priorities.
 * Uses a Prisma transaction to batch-set all priorities atomically.
 */
export async function reorderRules(
  updates: { id: string; priority: number }[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const validated = reorderRulesSchema.parse(updates);

    await prisma.$transaction(
      validated.map((item) =>
        prisma.categorizationRule.update({
          where: { id: item.id },
          data: { priority: item.priority },
        })
      )
    );

    revalidatePath("/categories");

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
