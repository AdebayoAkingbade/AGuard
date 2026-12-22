import { beforeEach, describe, expect, it, vi } from "vitest";

const { store, area, dnr } = vi.hoisted(() => {
  const data: Record<string, unknown> = {};
  let rules: Array<{ id: number }> = [];
  return {
    store: data,
    area: {
      get: (key: string) => Promise.resolve(key in data ? { [key]: data[key] } : {}),
      set: (record: Record<string, unknown>) => {
        Object.assign(data, record);
        return Promise.resolve();
      },
    },
    dnr: {
      getDynamicRules: () => Promise.resolve(rules),
      updateDynamicRules: (update: { removeRuleIds: number[]; addRules: Array<{ id: number }> }) => {
        rules = [...rules.filter((r) => !update.removeRuleIds.includes(r.id)), ...update.addRules];
        return Promise.resolve();
      },
      current: () => rules,
    },
  };
});
vi.mock("webextension-polyfill", () => ({
  default: { storage: { local: area, sync: area }, declarativeNetRequest: dnr },
}));

import { createCommitmentLock } from "@aguard/domain";
import { getBlockSelection, setBlockSelection } from "../src/storage/blocking-storage";
import { saveCommitmentLock } from "../src/storage/commitment-storage";

describe("site blocking", () => {
  beforeEach(() => {
    for (const key of Object.keys(store)) delete store[key];
    void dnr.updateDynamicRules({ removeRuleIds: [1], addRules: [] });
  });

  it("installs a redirect rule for the selected presets", async () => {
    await setBlockSelection({ presets: ["SOCIAL"], custom: ["https://www.example.org/x"] });
    const [rule] = dnr.current() as unknown as Array<{ condition: { requestDomains: string[] } }>;
    expect(rule?.condition.requestDomains).toContain("instagram.com");
    expect(rule?.condition.requestDomains).toContain("example.org");
  });

  it("refuses to unblock while locked, but still allows adding sites", async () => {
    const now = new Date();
    await setBlockSelection({ presets: ["SOCIAL"], custom: [] });
    await saveCommitmentLock(
      createCommitmentLock(
        { id: "l", ownerId: "u", kind: "SELF", startsAt: new Date(now.getTime() - 1000), endsAt: new Date(now.getTime() + 86_400_000), earlyReleaseFeeMinor: 300000, currency: "NGN" },
        now,
      ),
    );
    await expect(setBlockSelection({ presets: [], custom: [] })).rejects.toThrow(/locked/);
    await setBlockSelection({ presets: ["SOCIAL", "GAMBLING"], custom: [] });
    expect((await getBlockSelection()).presets).toEqual(["SOCIAL", "GAMBLING"]);
  });
});
