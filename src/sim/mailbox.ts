import { recordObtainedItem } from "./achievements";
import { autoEquipBest, normalizeItem } from "./items";
import { normalizeParty } from "./heroes";
import { addRewardLog, goldReward, itemReward } from "./reward_log";
import { normalizeRewards } from "./rewards";
import { stashUnequippedItem } from "./stash";
import type { Item, MailboxMessage, MailboxState, SimState } from "./types";

export const mailboxRefreshCooldownTicks = 5 * 30;

export function initialMailbox(): MailboxState {
  return { messages: [], claimed: 0, refreshes: 0, lastRefreshTick: 0 };
}

export function normalizeMailbox(value?: Partial<MailboxState>): MailboxState {
  return {
    messages: (value?.messages ?? []).map(cloneMessage),
    claimed: whole(value?.claimed),
    refreshes: whole(value?.refreshes),
    lastRefreshTick: whole(value?.lastRefreshTick),
  };
}

export function addMailboxItem(state: SimState, title: string, item: Item): SimState {
  const mailbox = normalizeMailbox(state.mailbox);
  const message = { id: `mail-${state.tick}-${mailbox.messages.length}`, title, item };
  const mailed = recordObtainedItem({ ...state, mailbox: { ...mailbox, messages: [message, ...mailbox.messages] } }, item);
  return addRewardLog(mailed, itemReward("mailbox", "우편 도착", item));
}

export function claimMailboxMessage(state: SimState, id: unknown): SimState {
  const mailbox = normalizeMailbox(state.mailbox);
  const message = mailbox.messages.find((item) => item.id === id);
  if (!message || message.claimed) return { ...state, mailbox };
  if (message.chests) return claimChestMessage(state, mailbox, message);
  const heroes = message.item ? autoEquipBest(state.heroes, message.item) : state.heroes;
  const player = { ...state.player, gold: state.player.gold + (message.gold ?? 0) };
  const messages = mailbox.messages.map((item) => (item.id === message.id ? { ...item, claimed: true } : item));
  const base = { ...state, heroes, player, mailbox: { ...mailbox, messages, claimed: mailbox.claimed + 1 } };
  const stashed = message.item ? stashUnequippedItem(base, message.item) : base;
  const claimed = recordObtainedItem(stashed, message.item);
  return normalizeParty(addClaimLog(claimed, message));
}

export function refreshMailbox(state: SimState): SimState {
  const mailbox = normalizeMailbox(state.mailbox);
  if (mailboxRefreshWait({ ...state, mailbox }) > 0) return { ...state, mailbox };
  const refreshed = { ...mailbox, refreshes: mailbox.refreshes + 1, lastRefreshTick: whole(state.tick) };
  return { ...state, mailbox: refreshed };
}

export function mailboxRefreshWait(state: Pick<SimState, "mailbox" | "tick">): number {
  const mailbox = normalizeMailbox(state.mailbox);
  if (mailbox.refreshes <= 0) return 0;
  const elapsed = whole(state.tick) - mailbox.lastRefreshTick;
  return Math.max(0, mailboxRefreshCooldownTicks - elapsed);
}

function cloneMessage(message: MailboxMessage): MailboxMessage {
  return { ...message, item: cloneItem(message.item), chests: cloneChests(message.chests) };
}

function cloneItem(item?: Item): Item | undefined {
  return normalizeItem(item);
}

function addClaimLog(state: SimState, message: MailboxMessage): SimState {
  if (message.chests) return addRewardLog(state, goldReward("mailbox", "상자 우편 수령", 0, chestDetail(message.chests)));
  if (message.item) return addRewardLog(state, itemReward("mailbox", "우편 수령", message.item, message.gold ?? 0));
  return addRewardLog(state, goldReward("mailbox", "우편 수령", message.gold ?? 0));
}

function claimChestMessage(state: SimState, mailbox: MailboxState, message: MailboxMessage): SimState {
  const chests = cloneChests(message.chests) ?? { normal: 0, boss: 0, actBoss: 0 };
  const rewards = addRewardChests(normalizeRewards(state.rewards), chests);
  const messages = mailbox.messages.map((item) => (item.id === message.id ? { ...item, claimed: true } : item));
  return addClaimLog({ ...state, rewards, mailbox: { ...mailbox, messages, claimed: mailbox.claimed + 1 } }, message);
}

function addRewardChests(rewards: SimState["rewards"], chests: NonNullable<MailboxMessage["chests"]>): SimState["rewards"] {
  return {
    ...rewards,
    normalChests: rewards.normalChests + chests.normal,
    bossChests: rewards.bossChests + chests.boss,
    actBossChests: rewards.actBossChests + chests.actBoss,
    chests: rewards.chests + chests.normal + chests.boss + chests.actBoss,
  };
}

function cloneChests(chests?: MailboxMessage["chests"]): MailboxMessage["chests"] {
  if (!chests) return undefined;
  return { normal: whole(chests.normal), boss: whole(chests.boss), actBoss: whole(chests.actBoss) };
}

function chestDetail(chests: NonNullable<MailboxMessage["chests"]>): string {
  const total = chests.normal + chests.boss + chests.actBoss;
  return `상자 ${total}개 · N${chests.normal}/B${chests.boss}/A${chests.actBoss}`;
}

function whole(value: unknown): number {
  return Math.max(0, Math.floor(Number(value) || 0));
}
