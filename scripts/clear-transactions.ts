/**
 * Clear all transactions and related data so a fresh sync picks up correct signs.
 * Run: npx tsx scripts/clear-transactions.ts
 */
import { prisma } from "../src/lib/db";

async function main() {
  const txCount = await prisma.transaction.count();
  console.log(`Deleting ${txCount} transactions (+ overlays, sync logs)...`);

  await prisma.syncLog.deleteMany({});
  await prisma.transactionOverlay.deleteMany({});
  await prisma.transaction.deleteMany({});

  // Reset account sync timestamps so next sync fetches full history
  await prisma.account.updateMany({
    data: { lastSyncAt: null, syncStatus: "pending" },
  });

  console.log("Done. Re-sync your accounts to reimport with correct signs.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
