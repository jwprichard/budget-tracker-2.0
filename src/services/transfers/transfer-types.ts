/**
 * Transfer Detection Types
 *
 * Types for transfer detection with confidence scoring.
 */

/**
 * Transfer candidate (potential transfer pair)
 */
export interface TransferCandidate {
  transactionId: string; // First transaction ID
  matchedTransactionId: string; // Second transaction ID (matched pair)
  confidence: number; // Confidence score (0-100)
  reasons: string[]; // Reasons for match (for debugging/review)
}

/**
 * Transfer detection result
 */
export interface TransferDetectionResult {
  autoApproved: TransferCandidate[]; // High-confidence transfers (auto-marked)
  pendingReview: TransferCandidate[]; // Lower-confidence transfers (need review)
  totalCandidates: number; // Total candidates found
}

/**
 * Transfer detection thresholds
 */
export const AUTO_APPROVE_THRESHOLD = 80; // Auto-approve transfers >= 80%
export const REVIEW_THRESHOLD = 50; // Review transfers >= 50%
