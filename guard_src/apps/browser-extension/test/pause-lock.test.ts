import { beforeEach, describe, expect, it, vi } from "vitest";

const { store, area } = vi.hoisted(() => {
  const data: Record<string, unknown> = {};
  return {
    store: data,
    area: {
      get: (key: string) => Promise.resolve(key in data ? { [key]: data[key] } : {}),
      set: (record: Record<string, unknown>) => {
        Object.assign(data, record);
        return Promise.resolve();
      },
    },
  };
});
vi.mock("webextension-polyfill", () => ({
  default: { storage: { local: area, sync: area } },
}));

import { createCommitmentLock } from "@aguard/domain";
import { saveCommitmentLock } from "../src/storage/commitment-storage";
import { ProtectionLockedError, setFilteringPaused } from "../src/storage/rule-storage";

describe("pause is blocked while a commitment lock is active", () => {
  beforeEach(() => {
    for (const key of Object.keys(store)) delete store[key];
  });

  it("allows pausing with no lock", async () => {
    await expect(setFilteringPaused(true)).resolves.toBeUndefined();
  });

  it("refuses to pause under an active lock but still allows resuming", async () => {
    const now = new Date();
    await saveCommitmentLock(
      createCommitmentLock(
        { id: "l1", ownerId: "u", kind: "SELF", startsAt: new Date(now.getTime() - 1000), endsAt: new Date(now.getTime() + 86_400_000), earlyReleaseFeeMinor: 1000, currency: "USD" },
        now,
      ),
    );
    await expect(setFilteringPaused(true)).rejects.toBeInstanceOf(ProtectionLockedError);
    await expect(setFilteringPaused(false)).resolves.toBeUndefined();
  });
});
