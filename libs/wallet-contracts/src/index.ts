/**
 * Message patterns shared by the wallet microservices.
 *
 * The gateway sends these messages to the responsible service.
 */
export const WALLET_PATTERNS = {
  userGet: 'wallet.user.get',
  depositCreate: 'wallet.deposit.create',
  withdrawCreate: 'wallet.withdraw.create',
  transferCreate: 'wallet.transfer.create',
  monthlyStatsCalculate: 'wallet.monthly-stats.calculate',
} as const;

/**
 * Transaction statuses stored in the database.
 */
export type TransactionStatus = 'HELD' | 'COMPLETED' | 'FAILED';

/**
 * A transaction shared between the ledger and statistics services.
 *
 * Dates cross the TCP boundary as ISO 8601 strings.
 */
export interface WalletTransaction {
  id: number;
  accountFromId: number | null;
  accountToId: number | null;
  amount: number;
  status: TransactionStatus;
  parentId: number | null;
  createdAt: string;
}

/**
 * Account information returned by the ledger service.
 */
export interface WalletAccount {
  id: number;
  currency: string;
  balance: number;
  available: number;
  transactions: WalletTransaction[];
}

/**
 * Complete wallet information returned by the ledger service.
 *
 * The top-level transactions collection contains unique transactions
 * associated with the user's accounts. It is used internally when
 * requesting monthly statistics.
 */
export interface UserWallet {
  id: number;
  name: string;
  accounts: WalletAccount[];
  transactions: WalletTransaction[];
}

/**
 * Request and response contracts for retrieving a user wallet.
 */
export interface GetUserRequest {
  name: string;
}

export type GetUserResponse = UserWallet | null;

/**
 * Request contract for depositing money into an account.
 */
export interface DepositRequest {
  accountId: number;
  amount: number;
}

/**
 * Request contract for withdrawing money from an account.
 */
export interface WithdrawRequest {
  accountId: number;
  amount: number;
}

/**
 * Request contract for transferring money between accounts.
 */
export interface TransferRequest {
  fromAccountId: number;
  toAccountId: number;
  amount: number;
}

/**
 * Result returned after a successful wallet mutation.
 */
export interface WalletMutationResponse {
  transaction: WalletTransaction;
}

/**
 * Input passed to the statistics service.
 */
export interface CalculateMonthlyStatsRequest {
  accounts: Array<{
    id: number;
    currency: string;
  }>;
  transactions: WalletTransaction[];
}

/**
 * One month's income and expense statistics.
 */
export interface MonthlyStat {
  month: string;
  currency: string;
  income: number;
  expense: number;
  count: number;
}

/**
 * Result returned by the statistics service.
 */
export type CalculateMonthlyStatsResponse = MonthlyStat[];

/**
 * User wallet enriched with monthly statistics by the gateway.
 */
export interface UserWalletWithStats extends UserWallet {
  monthlyStats: MonthlyStat[];
}
