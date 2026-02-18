import { AkahuClient } from "akahu";
import {
  IBankingProvider,
  InternalAccount,
  InternalTransaction,
} from "./provider.interface";

/**
 * Akahu Banking Provider Adapter
 *
 * CRITICAL: This is the ONLY file (besides src/lib/akahu/client.ts) that imports
 * the Akahu SDK. Domain services must never import 'akahu' directly - they use
 * IBankingProvider instead.
 *
 * This adapter transforms Akahu API responses into our internal normalized format,
 * preserving the complete raw response for debugging and future extensibility.
 */
export class AkahuAdapter implements IBankingProvider {
  constructor(
    private readonly client: AkahuClient,
    private readonly userToken: string
  ) {}

  /**
   * Fetch all connected accounts from Akahu
   * Maps Akahu account structure to internal format
   */
  async getAccounts(): Promise<InternalAccount[]> {
    const accounts = await this.client.accounts.list(this.userToken);

    return accounts.map((account) => ({
      id: account._id, // Use Akahu's ID as internal ID for v1
      externalId: account._id,
      provider: "akahu",
      name: account.name,
      type: account.type || "unknown",
      currency: account.formatted_account || "NZD", // Akahu doesn't expose currency directly
      balanceCents:
        account.balance?.current !== undefined
          ? BigInt(Math.round(account.balance.current * 100))
          : undefined,
      lastSyncAt: account.refreshed?.balance
        ? new Date(account.refreshed.balance)
        : undefined,
      rawData: account, // Preserve complete Akahu response
    }));
  }

  /**
   * Fetch transactions for a specific account
   * Maps Akahu transaction structure to internal format
   *
   * @param accountId - Akahu account ID
   * @param since - Fetch transactions from this date onward
   */
  async getTransactions(
    accountId: string,
    since: Date
  ): Promise<InternalTransaction[]> {
    const response = await this.client.accounts.listTransactions(
      this.userToken,
      accountId,
      {
        start: since.toISOString(),
      }
    );

    return response.items.map((transaction) => {
      // Akahu amounts: positive = credit (money in), negative = debit (money out)
      const amount = transaction.amount || 0;
      const isCredit = amount > 0;

      return {
        externalId: transaction._id,
        accountId: accountId, // Internal account ID (same as externalId in v1)
        date: new Date(transaction.date),
        amountCents: BigInt(Math.round(amount * 100)), // Preserve sign: positive = credit, negative = debit
        currency: "NZD", // Akahu v2.4.0 doesn't expose currency on transactions
        merchant: transaction.description || "Unknown", // Akahu v2.4.0 doesn't expose merchant separately
        description: transaction.description || "",
        type: isCredit ? "credit" : "debit",
        status: transaction.type === "DEBIT" || transaction.type === "CREDIT"
          ? "posted"
          : "pending",
        rawData: transaction, // Preserve complete Akahu response
      };
    });
  }

  /**
   * Trigger Akahu to refresh account data
   * This queues a refresh request with Akahu
   */
  async refreshConnection(): Promise<void> {
    // Akahu refreshAll triggers refresh for all connected accounts
    await this.client.accounts.refreshAll(this.userToken);
  }
}
