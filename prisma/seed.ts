import { PrismaClient } from '@prisma/client';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

// Realistic NZ merchant names
const NZ_MERCHANTS = {
  supermarkets: ['Countdown', 'New World', "Pak'nSave", 'FreshChoice', 'Four Square'],
  fuel: ['BP', 'Z Energy', 'Caltex', 'Mobil', 'GAS'],
  telco: ['Spark', 'Vodafone', '2degrees', 'Skinny'],
  food: ['Hell Pizza', 'Burger King', 'KFC', "McDonald's", 'Subway', 'Dominos'],
  retail: ['The Warehouse', 'Kmart', 'Briscoes', 'Farmers', 'Countdown'],
  utilities: ['Contact Energy', 'Mercury Energy', 'Genesis Energy', 'Meridian Energy'],
  transport: ['Auckland Transport', 'Metlink', 'Uber', 'Lime'],
  entertainment: ['Sky TV', 'Netflix', 'Spotify', 'NEON'],
};

// Flatten all merchants into a single array
const ALL_NZ_MERCHANTS = Object.values(NZ_MERCHANTS).flat();

// Default expense categories (NZ-specific)
const EXPENSE_CATEGORIES = [
  'Groceries',
  'Transport',
  'Dining',
  'Utilities',
  'Rent/Mortgage',
  'Insurance',
  'Subscriptions',
  'Entertainment',
  'Health',
  'Shopping',
  'Education',
  'Gifts',
];

// Default income categories
const INCOME_CATEGORIES = ['Salary', 'Interest', 'Refunds', 'Other Income'];

async function main() {
  console.log('Starting seed...');

  // Clear existing data (development only)
  console.log('Clearing existing data...');
  await prisma.transactionOverlay.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.category.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();

  // Create default user
  console.log('Creating default user...');
  const user = await prisma.user.create({
    data: {
      email: 'user@localhost',
      name: 'Default User',
    },
  });

  // Create expense categories
  console.log('Creating expense categories...');
  for (let i = 0; i < EXPENSE_CATEGORIES.length; i++) {
    await prisma.category.create({
      data: {
        name: EXPENSE_CATEGORIES[i],
        type: 'expense',
        isDefault: true,
        sortOrder: i,
      },
    });
  }

  // Create income categories
  console.log('Creating income categories...');
  for (let i = 0; i < INCOME_CATEGORIES.length; i++) {
    await prisma.category.create({
      data: {
        name: INCOME_CATEGORIES[i],
        type: 'income',
        isDefault: true,
        sortOrder: i + EXPENSE_CATEGORIES.length,
      },
    });
  }

  // Create sample account
  console.log('Creating sample account...');
  const account = await prisma.account.create({
    data: {
      externalId: 'seed-account-1',
      provider: 'akahu',
      userId: user.id,
      name: 'ANZ Checking',
      type: 'checking',
      currency: 'NZD',
      balanceCents: 450000n, // $4,500.00
      syncStatus: 'success',
      lastSyncAt: new Date(),
      balanceUpdatedAt: new Date(),
    },
  });

  // Create 50 sample NZ transactions
  console.log('Creating sample transactions...');
  const transactions = [];

  for (let i = 0; i < 50; i++) {
    const merchant = faker.helpers.arrayElement(ALL_NZ_MERCHANTS);
    const isExpense = faker.datatype.boolean(0.9); // 90% expenses
    const amountCents = isExpense
      ? BigInt(faker.number.int({ min: -25000, max: -500 })) // $5-$250 expenses
      : BigInt(faker.number.int({ min: 500, max: 50000 })); // $5-$500 income

    transactions.push(
      prisma.transaction.create({
        data: {
          externalId: faker.string.uuid(),
          accountId: account.id,
          date: faker.date.recent({ days: 90 }), // Last 3 months
          amountCents,
          currency: 'NZD',
          merchant,
          description: faker.commerce.productDescription(),
          type: isExpense ? 'debit' : 'credit',
          status: 'posted',
          rawData: {},
          importedAt: new Date(),
        },
      })
    );
  }

  await Promise.all(transactions);

  console.log('✅ Seed completed successfully!');
  console.log(`Created:
  - 1 user (user@localhost)
  - ${EXPENSE_CATEGORIES.length} expense categories
  - ${INCOME_CATEGORIES.length} income categories
  - 1 account (ANZ Checking with balance $4,500.00)
  - 50 transactions with NZ merchant names
  `);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
