import { DatabaseSync } from "node:sqlite";

export interface StoredLock {
  id: string;
  tokenHash: string;
  startsAt: string;
  endsAt: string;
  feeKobo: number;
  currency: string;
  createdAt: string;
  releasedAt: string | null;
  releaseReceiptId: string | null;
}

export interface StoredPayment {
  reference: string;
  lockId: string;
  amountKobo: number;
  status: "PENDING" | "PAID" | "FAILED";
  createdAt: string;
}

export class SqliteStore {
  private readonly db: DatabaseSync;

  constructor(path: string) {
    this.db = new DatabaseSync(path);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS locks (
        id TEXT PRIMARY KEY, token_hash TEXT NOT NULL, starts_at TEXT NOT NULL, ends_at TEXT NOT NULL,
        fee_kobo INTEGER NOT NULL, currency TEXT NOT NULL, created_at TEXT NOT NULL,
        released_at TEXT, release_receipt_id TEXT
      );
      CREATE TABLE IF NOT EXISTS payments (
        reference TEXT PRIMARY KEY, lock_id TEXT NOT NULL REFERENCES locks(id),
        amount_kobo INTEGER NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS ix_payments_lock ON payments(lock_id);
    `);
  }

  insertLock(lock: StoredLock): void {
    this.db
      .prepare("INSERT INTO locks VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .run(lock.id, lock.tokenHash, lock.startsAt, lock.endsAt, lock.feeKobo, lock.currency, lock.createdAt, lock.releasedAt, lock.releaseReceiptId);
  }

  getLock(id: string): StoredLock | null {
    const row = this.db.prepare("SELECT * FROM locks WHERE id = ?").get(id) as Record<string, unknown> | undefined;
    return row
      ? {
          id: String(row.id),
          tokenHash: String(row.token_hash),
          startsAt: String(row.starts_at),
          endsAt: String(row.ends_at),
          feeKobo: Number(row.fee_kobo),
          currency: String(row.currency),
          createdAt: String(row.created_at),
          releasedAt: typeof row.released_at === "string" ? row.released_at : null,
          releaseReceiptId: typeof row.release_receipt_id === "string" ? row.release_receipt_id : null,
        }
      : null;
  }

  /** Returns true only for the call that performs the release (idempotent for replays). */
  markReleased(id: string, releasedAt: string, receiptId: string): boolean {
    const result = this.db
      .prepare("UPDATE locks SET released_at = ?, release_receipt_id = ? WHERE id = ? AND released_at IS NULL")
      .run(releasedAt, receiptId, id);
    return Number(result.changes) === 1;
  }

  insertPayment(payment: StoredPayment): void {
    this.db.prepare("INSERT INTO payments VALUES (?, ?, ?, ?, ?)").run(payment.reference, payment.lockId, payment.amountKobo, payment.status, payment.createdAt);
  }

  getPayment(reference: string): StoredPayment | null {
    const row = this.db.prepare("SELECT * FROM payments WHERE reference = ?").get(reference) as Record<string, unknown> | undefined;
    return row
      ? {
          reference: String(row.reference),
          lockId: String(row.lock_id),
          amountKobo: Number(row.amount_kobo),
          status: String(row.status) as StoredPayment["status"],
          createdAt: String(row.created_at),
        }
      : null;
  }

  pendingPaymentsFor(lockId: string): StoredPayment[] {
    return (this.db.prepare("SELECT reference FROM payments WHERE lock_id = ? AND status = 'PENDING'").all(lockId) as Array<{ reference: string }>)
      .map((row) => this.getPayment(row.reference))
      .filter((payment): payment is StoredPayment => payment !== null);
  }

  setPaymentStatus(reference: string, status: StoredPayment["status"]): void {
    this.db.prepare("UPDATE payments SET status = ? WHERE reference = ?").run(status, reference);
  }
}
