import { describe, expect, test } from "vitest";
import {
  claimMailboxMessage,
  addMailboxItem,
  mailboxRefreshCooldownTicks,
  mailboxRefreshWait,
  refreshMailbox,
} from "../src/sim/mailbox";
import { buyPetInState, petOffer, petStatBonus, recordPetKills, selectActivePet, supporterRewardBonus } from "../src/sim/pets";
import { recordPortalStage, stageKey, travelPortal } from "../src/sim/portal";
import type { Entity, Item, ItemStats } from "../src/sim/types";
import { baseState } from "./support";

describe("pets, portal, and mailbox", () => {
  test("pets require monster progress and gold before becoming companions", () => {
    const progressed = recordPetKills(baseState(1).pets, enemies("bat", 8));
    const broke = { ...baseState(1), pets: progressed, player: { ...baseState(1).player, gold: 0 } };
    const funded = { ...broke, player: { ...broke.player, gold: petOffer(broke, "bat").cost } };
    const bought = buyPetInState(funded, "bat");

    expect(progressed.unlocked).not.toContain("bat");
    expect(petOffer(broke, "bat").canBuy).toBe(false);
    expect(bought.pets.unlocked).toContain("bat");
    expect(bought.pets.active).toBe("bat");
    expect(bought.player.gold).toBe(0);
    expect(petStatBonus(bought.pets).power).toBeGreaterThan(0);
  });

  test("supporter pets do not grant rewards before selection", () => {
    expect(supporterRewardBonus(baseState(6).pets)).toEqual({ exp: 0, gold: 0, commonChest: 0 });
  });

  test("unlocked pets can be selected as visual companions", () => {
    const pets = { ...baseState(12).pets, unlocked: ["bat"], active: "bat" };
    const locked = selectActivePet(pets, "ghost");
    const selected = selectActivePet(locked, "bat");

    expect(pets.active).toBe("bat");
    expect(locked.active).toBe("bat");
    expect(selected.active).toBe("bat");
  });

  test("portal records completed stages and travels only to unlocked keys", () => {
    const state = baseState(2);
    const key = stageKey({ act: 2, stage: 3, difficulty: 1, stageKills: 9, bossKills: 12, stageStartedTick: 0 });
    const portal = recordPortalStage(state.portal, { act: 2, stage: 3, difficulty: 1, stageKills: 9, bossKills: 12, stageStartedTick: 0 });
    const next = travelPortal({ ...state, portal }, key);

    expect(next.portal.travels).toBe(1);
    expect(next.progress.act).toBe(2);
    expect(next.progress.stage).toBe(3);
  });

  test("mailbox claim equips item to the best class and marks message claimed", () => {
    const state = addMailboxItem(baseState(3), "구매품", item("mail-blade", { power: 20 }));
    const message = state.mailbox.messages[0];
    const next = claimMailboxMessage(state, message.id);

    expect(next.mailbox.claimed).toBe(1);
    expect(next.mailbox.messages[0].claimed).toBe(true);
    expect(next.heroes.find((hero) => hero.cls === "warrior")?.equipment?.weapon?.id).toBe("mail-blade");
    expect(state.rewards.history[0]).toMatchObject({ source: "mailbox", title: "우편 도착" });
    expect(next.rewards.history[0]).toMatchObject({ source: "mailbox", title: "우편 수령" });
  });

  test("mailbox item arrival and legacy claim record obtained gear rarity", () => {
    const mailed = addMailboxItem(baseState(4), "희귀 구매품", { ...item("arcana-mail", { power: 1 }), rarity: "Arcana" });
    const legacy = { ...baseState(5), mailbox: mailed.mailbox };
    const claimed = claimMailboxMessage(legacy, mailed.mailbox.messages[0].id);

    expect(mailed.achievements.obtainedRarities).toContain("Arcana");
    expect(claimed.achievements.obtainedRarities).toContain("Arcana");
  });

  test("mailbox refresh is immediate once and then waits five seconds", () => {
    const first = refreshMailbox(baseState(6));
    const blocked = refreshMailbox({ ...first, tick: mailboxRefreshCooldownTicks - 1 });
    const second = refreshMailbox({ ...first, tick: mailboxRefreshCooldownTicks });

    expect(first.mailbox.refreshes).toBe(1);
    expect(first.mailbox.lastRefreshTick).toBe(0);
    expect(mailboxRefreshWait(first)).toBe(mailboxRefreshCooldownTicks);
    expect(blocked.mailbox.refreshes).toBe(1);
    expect(second.mailbox.refreshes).toBe(2);
    expect(mailboxRefreshWait(second)).toBe(mailboxRefreshCooldownTicks);
  });
});

function enemy(monster: string): Entity {
  return { ...baseState(9).player, id: `enemy-${monster}`, kind: "enemy", monster, hp: 0 };
}

function enemies(monster: string, count: number): Entity[] {
  return Array.from({ length: count }, (_, index) => ({ ...enemy(monster), id: `enemy-${monster}-${index}` }));
}

function item(id: string, stats: ItemStats): Item {
  return { id, name: id, slot: "weapon", type: "sword", rarity: "희귀", level: 5, power: 10, stats, affixes: [] };
}
