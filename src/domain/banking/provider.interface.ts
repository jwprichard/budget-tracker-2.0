/**
 * Banking Provider Abstraction Layer
 *
 * This interface isolates banking provider implementations (Akahu, Plaid, etc.)
 * from domain logic. Provider-specific code should ONLY exist in adapter implementations.
 *
 * Domain services import IBankingProvider, never provider SDKs directly.
 */

/**
 * Internal representation of a bank account
 * Normalized across all banking providers
 */
export interface InternalAccount {
  /** Internal database ID */
  id: string;

  /** Provider's account identifier (e.g., Akahu account ID) */
  externalId: string;

  /** Banking provider name (e.g., "akahu", "plaid") */
  provider: string;

  /** Human-readable account name */
  name: string;

  /** Account type (checking, savings, credit, etc.) */
  type: string;

  /** Currency code (e.g., "NZD", "USD") */
  currency: string;

  /** Current balance in integer cents (null if unavailable) */
  balanceCents?: bigint;

  /** Last successful sync timestamp */
  lastSyncAt?: Date;

  /** Complete API response from provider (for debugging/auditing) */
  rawData: unknown;
}

/**
 * Internal representation of a transaction
 * Normalized across all banking providers
 */
export interface InternalTransaction {
  /** Provider's transaction identifier */
  externalId: string;

  /** Internal account ID (links to InternalAccount.id) */
  accountId: string;

  /** Transaction date */
  date: Date;

  /** Amount in integer cents (always positive, sign determined by type) */
  amountCents: bigint;

  /** Currency code */
  currency: string;

  /** Merchant/counterparty name */
  merchant: string;

  /** Transaction description */
  description: string;

  /** Transaction direction */
  type: "debit" | "credit";

  /** Transaction status */
  status: "pending" | "posted";

  /** Complete API response from provider (for debugging/auditing) */
  rawData: unknown;
}

/**
 * Banking Provider Interface
 *
 * Implementations must handle provider-specific authentication, API calls,
 * and data transformation to internal format.
 */
export interface IBankingProvider {
  /**
   * Retrieve all connected bank accounts
   * @returns Array of normalized account objects
   */
  getAccounts(): Promise<InternalAccount[]>;

  /**
   * Retrieve transactions for a specific account
   * @param accountId - Provider's account identifier
   * @param since - Fetch transactions from this date onward
   * @returns Array of normalized transaction objects
   */
  getTransactions(accountId: string, since: Date): Promise<InternalTransaction[]>;

  /**
   * Trigger provider to refresh account data
   * Some providers may queue refresh instead of immediate sync
   */
  refreshConnection(): Promise<void>;
}
