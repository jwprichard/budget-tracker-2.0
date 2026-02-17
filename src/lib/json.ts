/**
 * BigInt JSON Serializer
 *
 * Safely serializes objects containing BigInt values to JSON.
 * Does NOT pollute the global BigInt.prototype (anti-pattern per research).
 *
 * Usage:
 * ```ts
 * const obj = { balance: 12345n };
 * const json = serializeBigInt(obj); // '{"balance":"12345"}'
 * ```
 */

/**
 * Serialize an object containing BigInt values to JSON string
 *
 * @param obj - Object to serialize (may contain BigInt values)
 * @returns JSON string with BigInt values converted to strings
 */
export function serializeBigInt<T>(obj: T): string {
  return JSON.stringify(obj, (_key, value) => {
    // Convert BigInt to string for JSON serialization
    if (typeof value === "bigint") {
      return value.toString();
    }
    return value;
  });
}
