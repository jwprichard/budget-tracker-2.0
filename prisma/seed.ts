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

// Default expense categories (NZ-specific) with emoji icons and hex colors
const EXPENSE_CATEGORIES = [
  { name: 'Groceries',     icon: '🛒', color: '#22c55e' },
  { name: 'Transport',     icon: '🚌', color: '#3b82f6' },
  { name: 'Dining Out',    icon: '🍽️', color: '#f97316' },
  { name: 'Utilities',     icon: '⚡', color: '#eab308' },
  { name: 'Rent/Mortgage', icon: '🏠', color: '#8b5cf6' },
  { name: 'Insurance',     icon: '🛡️', color: '#6b7280' },
  { name: 'Subscriptions', icon: '📱', color: '#ec4899' },
  { name: 'Entertainment', icon: '🎬', color: '#a855f7' },
  { name: 'Health',        icon: '❤️', color: '#ef4444' },
  { name: 'Shopping',      icon: '🛍️', color: '#14b8a6' },
  { name: 'Education',     icon: '📚', color: '#0ea5e9' },
  { name: 'Travel',        icon: '✈️', color: '#f59e0b' },
  { name: 'Personal Care', icon: '🧖', color: '#d946ef' },
];

// Default income categories with emoji icons and hex colors
const INCOME_CATEGORIES = [
  { name: 'Salary',       icon: '💼', color: '#22c55e' },
  { name: 'Interest',     icon: '🏦', color: '#3b82f6' },
  { name: 'Refunds',      icon: '↩️', color: '#6b7280' },
  { name: 'Other Income', icon: '💰', color: '#eab308' },
];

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
    const cat = EXPENSE_CATEGORIES[i];
    await prisma.category.create({
      data: {
        name: cat.name,
        icon: cat.icon,
        color: cat.color,
        type: 'expense',
        isDefault: true,
        sortOrder: i,
      },
    });
    console.log(`  Created expense category: ${cat.icon} ${cat.name} (${cat.color})`);
  }

  // Create income categories
  console.log('Creating income categories...');
  for (let i = 0; i < INCOME_CATEGORIES.length; i++) {
    const cat = INCOME_CATEGORIES[i];
    await prisma.category.create({
      data: {
        name: cat.name,
        icon: cat.icon,
        color: cat.color,
        type: 'income',
        isDefault: true,
        sortOrder: i + EXPENSE_CATEGORIES.length,
      },
    });
    console.log(`  Created income category: ${cat.icon} ${cat.name} (${cat.color})`);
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
  - ${EXPENSE_CATEGORIES.length} expense categories (with emoji icons and hex colors)
  - ${INCOME_CATEGORIES.length} income categories (with emoji icons and hex colors)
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
