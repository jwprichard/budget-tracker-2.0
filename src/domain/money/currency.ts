import Decimal from 'decimal.js';
import { dinero, toDecimal, add, subtract, multiply, toSnapshot, NZD } from 'dinero.js';

/**
 * Money type using bigint for cents to avoid floating point errors
 */
export type Money = {
  amountCents: bigint;
  currency: string;
};

/**
 * Convert Money type to dinero.js object for currency-aware operations
 */
export function toDinero(money: Money) {
  if (money.currency !== 'NZD') {
    throw new Error(`Unsupported currency: ${money.currency}. Only NZD is currently supported.`);
  }

  return dinero({
    amount: Number(money.amountCents),
    currency: NZD,
  });
}

/**
 * Format money for display
 * @example formatMoney({ amountCents: 12345n, currency: 'NZD' }) => "NZD 123.45"
 */
export function formatMoney(money: Money): string {
  const dineroObj = toDinero(money);
  const decimalValue = toDecimal(dineroObj);
  return `${money.currency} ${decimalValue}`;
}

/**
 * Add two money amounts safely using decimal.js
 * @throws Error if currencies don't match
 */
export function addMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new Error(`Cannot add different currencies: ${a.currency} and ${b.currency}`);
  }

  const dineroA = toDinero(a);
  const dineroB = toDinero(b);
  const result = add(dineroA, dineroB);
  const snapshot = toSnapshot(result);

  return {
    amountCents: BigInt(snapshot.amount),
    currency: a.currency,
  };
}

/**
 * Subtract two money amounts safely using decimal.js
 * @throws Error if currencies don't match
 */
export function subtractMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new Error(`Cannot subtract different currencies: ${a.currency} and ${b.currency}`);
  }

  const dineroA = toDinero(a);
  const dineroB = toDinero(b);
  const result = subtract(dineroA, dineroB);
  const snapshot = toSnapshot(result);

  return {
    amountCents: BigInt(snapshot.amount),
    currency: a.currency,
  };
}

/**
 * Multiply money by a scalar factor using decimal.js
 */
export function multiplyMoney(money: Money, factor: number): Money {
  const dineroObj = toDinero(money);
  const result = multiply(dineroObj, { amount: Math.round(factor * 100), scale: 2 });
  const snapshot = toSnapshot(result);

  return {
    amountCents: BigInt(snapshot.amount),
    currency: money.currency,
  };
}

/**
 * Convert decimal dollars to integer cents using decimal.js to avoid float precision issues
 * @example dollarsToCents(123.45) => 12345n
 * @example dollarsToCents(0.01) => 1n
 */
export function dollarsToCents(dollars: number): bigint {
  const decimal = new Decimal(dollars);
  const cents = decimal.times(100).round();
  return BigInt(cents.toString());
}

/**
 * Convert integer cents to decimal dollar string
 * Returns string (not number) to avoid float precision issues
 * @example centsToDollars(12345n) => "123.45"
 * @example centsToDollars(1n) => "0.01"
 */
export function centsToDollars(cents: bigint): string {
  const decimal = new Decimal(cents.toString());
  const dollars = decimal.dividedBy(100);
  return dollars.toFixed(2);
}
