import type { HeroClass } from "../data/classes";
import type { AchievementDef } from "../sim/achievements";
import { itemOriginText } from "../sim/provenance";
import type { EquipmentSlot, Item, ItemProvenance, ItemRarity, ItemStatKey, ItemType, Skill } from "../sim/types";
import type { Locale } from "./i18n";

type Pair = { ko: string; en: string } & Partial<Record<Locale, string>>;
type RewardEntry = { title: string; detail: string; itemName?: string; rarity?: ItemRarity; provenance?: ItemProvenance };

const classNames: Record<HeroClass, Pair> = {
  warrior: { ko: "전사", en: "Warrior" },
  archer: { ko: "헌터", en: "Hunter" },
  mage: { ko: "마법사", en: "Mage" },
  priest: { ko: "사제", en: "Priest" },
  rogue: { ko: "슬레이어", en: "Slayer" },
  knight: { ko: "기사", en: "Knight" },
  ranger: { ko: "레인저", en: "Ranger" },
  sorcerer: { ko: "소서러", en: "Sorcerer" },
  paladin: { ko: "성기사", en: "Paladin" },
  druid: { ko: "드루이드", en: "Druid" },
};

const classRoles: Record<HeroClass, Pair> = {
  warrior: { ko: "근접 탱커", en: "Melee Tank" },
  archer: { ko: "덫/원거리 추적", en: "Trap / Ranged Hunt" },
  mage: { ko: "광역 포격", en: "Area Burst" },
  priest: { ko: "힐러/버퍼", en: "Healer / Buffer" },
  rogue: { ko: "처형/근접 암살", en: "Execute / Melee Assassin" },
  knight: { ko: "방패 전열", en: "Shield Frontline" },
  ranger: { ko: "기동 원거리", en: "Mobile Ranged" },
  sorcerer: { ko: "원소 폭격", en: "Elemental Artillery" },
  paladin: { ko: "보호/성역", en: "Guard / Sanctuary" },
  druid: { ko: "자연 회복/속박", en: "Nature Heal / Bind" },
};

const slotNames: Record<EquipmentSlot, Pair> = {
  weapon: { ko: "무기", en: "Weapon" },
  armor: { ko: "방어구", en: "Armor" },
  accessory: { ko: "장신구", en: "Accessory" },
};

const statNames: Record<ItemStatKey, Pair> = {
  power: { ko: "공격", en: "Power" },
  maxHp: { ko: "생명", en: "HP" },
  defense: { ko: "방어", en: "Defense" },
  attackSpeed: { ko: "공속", en: "Atk Speed" },
  critChance: { ko: "치확", en: "Crit" },
  critDamage: { ko: "치피", en: "Crit Dmg" },
  magicFind: { ko: "탐색", en: "Find" },
  lifeSteal: { ko: "흡혈", en: "Life Steal" },
  penetration: { ko: "관통", en: "Pierce" },
  elementalDamage: { ko: "원소", en: "Element" },
  cooldownReduction: { ko: "재감", en: "Cooldown" },
  moveSpeed: { ko: "이속", en: "Move" },
  thorns: { ko: "반사", en: "Thorns" },
};

const skillNames: Record<string, Pair> = {
  warrior_slam: { ko: "강타", en: "Slam" },
  warrior_spin: { ko: "회전베기", en: "Whirl Slash" },
  warrior_rend: { ko: "찢기", en: "Rend" },
  warrior_iron: { ko: "강철피부", en: "Iron Skin" },
  archer_multishot: { ko: "사냥덫", en: "Hunting Trap" },
  archer_pierce: { ko: "표식 관통", en: "Marked Pierce" },
  archer_poison: { ko: "맹독화살", en: "Venom Arrow" },
  archer_focus: { ko: "사냥본능", en: "Hunter Instinct" },
  mage_fire_blast: { ko: "화염폭발", en: "Fire Blast" },
  mage_freeze: { ko: "빙결", en: "Freeze" },
  mage_meteor: { ko: "메테오", en: "Meteor" },
  mage_intellect: { ko: "지혜", en: "Wisdom" },
  priest_smite: { ko: "응징", en: "Smite" },
  priest_heal: { ko: "치유", en: "Heal" },
  priest_bless: { ko: "축복", en: "Blessing" },
  priest_faith: { ko: "신앙", en: "Faith" },
  rogue_backstab: { ko: "처형", en: "Execute" },
  rogue_fan: { ko: "살육 회전", en: "Slayer Spin" },
  rogue_venom: { ko: "피의 표식", en: "Blood Mark" },
  rogue_haste: { ko: "살육본능", en: "Killer Instinct" },
  knight_bash: { ko: "방패 강타", en: "Shield Bash" },
  knight_guard: { ko: "수호 진형", en: "Guard Formation" },
  knight_linebreak: { ko: "전열 돌파", en: "Line Break" },
  knight_shield: { ko: "방패 숙련", en: "Shield Mastery" },
  ranger_quickshot: { ko: "속사", en: "Quickshot" },
  ranger_volley: { ko: "일제 사격", en: "Volley" },
  ranger_snare: { ko: "족쇄 화살", en: "Snare Arrow" },
  ranger_eagle: { ko: "매의 눈", en: "Eagle Eye" },
  sorcerer_chain: { ko: "연쇄 번개", en: "Chain Lightning" },
  sorcerer_orb: { ko: "비전 구체", en: "Arcane Orb" },
  sorcerer_field: { ko: "서리 장막", en: "Frost Field" },
  sorcerer_amp: { ko: "마력 증폭", en: "Arcane Amplifier" },
  paladin_strike: { ko: "성역 타격", en: "Sanctuary Strike" },
  paladin_heal: { ko: "빛의 회복", en: "Light Mend" },
  paladin_aegis: { ko: "신성 방벽", en: "Sacred Aegis" },
  paladin_oath: { ko: "기사 맹세", en: "Knight Oath" },
  druid_thorns: { ko: "가시 덩굴", en: "Thorn Vines" },
  druid_roots: { ko: "뿌리 속박", en: "Root Bind" },
  druid_bloom: { ko: "야생 개화", en: "Wild Bloom" },
  druid_grove: { ko: "숲의 맹약", en: "Grove Pact" },
};

const misc: Record<string, Pair> = {
  empty: { ko: "비어 있음", en: "Empty" },
  noGear: { ko: "장비 없음", en: "No gear" },
  baseStats: { ko: "기본 능력", en: "Base stats" },
  noAffixes: { ko: "어픽스 없음", en: "No affixes" },
  passive: { ko: "지속", en: "Passive" },
  complete: { ko: "완료", en: "Complete" },
  locked: { ko: "잠김", en: "Locked" },
  second: { ko: "초", en: "s" },
  nonSynth: { ko: "비합성", en: "No synthesis" },
  awakened: { ko: "각성", en: "Awakened" },
  supporterPack: { ko: "지원자 팩", en: "Supporter Pack" },
  swordPet: { ko: "검 펫", en: "Sword Pet" },
  butterflyPet: { ko: "나비 펫", en: "Butterfly Pet" },
  dragonPet: { ko: "드래곤 펫", en: "Dragon Pet" },
  commonChest: { ko: "일반 상자", en: "Common Chest" },
  gold: { ko: "골드", en: "Gold" },
  bossPity: { ko: "보스 보정", en: "Boss pity" },
};

const skillKinds: Record<string, Pair> = {
  damage: { ko: "damage", en: "Damage" },
  aoe: { ko: "aoe", en: "AoE" },
  slow: { ko: "slow", en: "Slow" },
  dot: { ko: "dot", en: "DoT" },
  heal: { ko: "heal", en: "Heal" },
  buff: { ko: "buff", en: "Buff" },
};

const typeNames: Record<ItemType, Pair> = {
  sword: { ko: "검", en: "Sword" },
  axe: { ko: "도끼", en: "Axe" },
  bow: { ko: "활", en: "Bow" },
  staff: { ko: "지팡이", en: "Staff" },
  dagger: { ko: "단검", en: "Dagger" },
  helmet: { ko: "투구", en: "Helmet" },
  body: { ko: "갑옷", en: "Armor" },
  gloves: { ko: "장갑", en: "Gloves" },
  boots: { ko: "신발", en: "Boots" },
  ring: { ko: "반지", en: "Ring" },
  amulet: { ko: "목걸이", en: "Amulet" },
};

const themeNames: Record<string, Pair> = {
  iron: { ko: "철제", en: "Iron" },
  ember: { ko: "불씨", en: "Ember" },
  frost: { ko: "서리", en: "Frost" },
  storm: { ko: "폭풍", en: "Storm" },
  shadow: { ko: "그림자", en: "Shadow" },
  star: { ko: "별빛", en: "Starlight" },
};

const affixNames: Record<string, Pair> = {
  power: { ko: "맹공", en: "Assault" },
  maxHp: { ko: "생명", en: "Vitality" },
  defense: { ko: "수호", en: "Guard" },
  attackSpeed: { ko: "신속", en: "Swift" },
  critChance: { ko: "치명", en: "Critical" },
  magicFind: { ko: "행운", en: "Fortune" },
  force: { ko: "완력", en: "Force" },
  guard: { ko: "철벽", en: "Bulwark" },
  critDamage: { ko: "파괴", en: "Ruin" },
  lifeSteal: { ko: "흡혈", en: "Life Steal" },
  penetration: { ko: "관통", en: "Pierce" },
  elementalDamage: { ko: "원소", en: "Elemental" },
  cooldownReduction: { ko: "재빠름", en: "Quick" },
  moveSpeed: { ko: "질주", en: "Dash" },
  thorns: { ko: "가시", en: "Thorns" },
  vitality: { ko: "활력", en: "Vigor" },
  swift: { ko: "쾌속", en: "Haste" },
  fortune: { ko: "대운", en: "Great Luck" },
};

const setNames: Record<string, Pair> = {
  vanguard: { ko: "선봉", en: "Vanguard" },
  storm: { ko: "폭풍", en: "Storm" },
  oracle: { ko: "예언", en: "Oracle" },
};

const rarityNames: Record<string, Pair> = {
  Common: { ko: "Common", en: "Common" },
  Uncommon: { ko: "Uncommon", en: "Uncommon" },
  Rare: { ko: "Rare", en: "Rare" },
  Legendary: { ko: "Legendary", en: "Legendary" },
  Immortal: { ko: "Immortal", en: "Immortal" },
  Arcana: { ko: "Arcana", en: "Arcana" },
  Beyond: { ko: "Beyond", en: "Beyond" },
  Celestial: { ko: "Celestial", en: "Celestial" },
  Divine: { ko: "Divine", en: "Divine" },
  Cosmic: { ko: "Cosmic", en: "Cosmic" },
  일반: { ko: "일반", en: "Common" },
  고급: { ko: "고급", en: "Uncommon" },
  마법: { ko: "마법", en: "Rare" },
  희귀: { ko: "희귀", en: "Legendary" },
  영웅: { ko: "영웅", en: "Immortal" },
  전설: { ko: "전설", en: "Arcana" },
  신화: { ko: "신화", en: "Beyond" },
  태초: { ko: "태초", en: "Celestial" },
};

const rewardTitles: Record<string, Pair> = {
  "일반 상자": { ko: "일반 상자", en: "Normal Chest" },
  "보스 상자": { ko: "보스 상자", en: "Boss Chest" },
  "Act 보스 상자": { ko: "Act 보스 상자", en: "Act Boss Chest" },
  "우편 도착": { ko: "우편 도착", en: "Mail Arrived" },
  "우편 수령": { ko: "우편 수령", en: "Mail Claimed" },
  "상자 우편 수령": {
    ko: "상자 우편 수령",
    en: "Chest Mail Claimed",
    fr: "Courrier de coffres reçu",
    de: "Truhenpost abgeholt",
    es: "Correo de cofres reclamado",
    ru: "Почта с сундуками получена",
    uk: "Пошту зі скринями отримано",
    ja: "チェストメール受取",
    "zh-CN": "宝箱邮件已领取",
    "zh-TW": "寶箱郵件已領取",
    tr: "Sandık postası alındı",
    "pt-BR": "Correio de baús resgatado",
    pl: "Odebrano pocztę skrzyń",
    id: "Surat peti diklaim",
    th: "รับจดหมายหีบแล้ว",
    vi: "Đã nhận thư rương",
  },
  "거래소 구매": { ko: "거래소 구매", en: "Market Purchase" },
  "즉시 판매": { ko: "즉시 판매", en: "Instant Sale" },
  "선적 등록": { ko: "선적 등록", en: "Shipment Listed" },
  "선적 수금": { ko: "선적 수금", en: "Shipment Collected" },
  "선적 정산": { ko: "선적 정산", en: "Shipment Settled" },
  "선적 반송": { ko: "선적 반송", en: "Shipment Returned" },
};

const tokenPairs = [
  ...Object.values(classRoles),
  ...Object.values(classNames),
  ...Object.values(skillNames),
  ...Object.values(themeNames),
  ...Object.values(typeNames),
  ...Object.values(affixNames),
  ...Object.values(setNames),
  ...Object.values(rewardTitles),
  { ko: "드랍", en: "Drop" },
  { ko: "파밍 목표", en: "Farming target" },
  { ko: "파쇄 무기", en: "Crusher Weapons" },
  { ko: "결투 무기", en: "Duelist Weapons" },
  { ko: "철벽 방어구", en: "Bulwark Armor" },
  { ko: "저격 활", en: "Sniper Bow" },
  { ko: "돌격 방어구", en: "Rusher Armor" },
  { ko: "주술 장신구", en: "Hexer Accessories" },
  { ko: "약탈 무기", en: "Reaver Weapons" },
  { ko: "수호 장신구", en: "Warden Accessories" },
  { ko: "소환 장신구", en: "Summoner Accessories" },
  { ko: "폭격 무기", en: "Bombardier Weapons" },
  { ko: "결속 방어구", en: "Binding Armor" },
  { ko: "처형 무기", en: "Executioner Weapons" },
  { ko: "탐험 지역", en: "Region Route" },
  { ko: "새벽 폐허", en: "Dawn Ruins" },
  { ko: "달빛 지하묘지", en: "Moonlit Crypt" },
  { ko: "에메랄드 수풀", en: "Emerald Forest" },
  { ko: "화산 용광로", en: "Volcanic Forge" },
  { ko: "설원 고개", en: "Frozen Pass" },
  { ko: "사막 시장", en: "Desert Bazaar" },
  { ko: "마도 서고", en: "Arcane Library" },
  { ko: "폭풍 해안", en: "Storm Coast" },
  { ko: "수정 동굴", en: "Crystal Cavern" },
  { ko: "상아 성채", en: "Ivory Citadel" },
  { ko: "박쥐 펫", en: "Bat Pet" },
  { ko: "점액 펫", en: "Slime Pet" },
  { ko: "망령 펫", en: "Ghost Pet" },
  { ko: "거미 펫", en: "Spider Pet" },
  { ko: "데몬 펫", en: "Demon Pet" },
  { ko: "빌드 프리셋", en: "Build Presets" },
  { ko: "장비 전략", en: "Gear Strategy" },
  { ko: "추천 일괄장착", en: "Equip Set" },
  { ko: "업그레이드", en: "Upgrades" },
  { ko: "저장", en: "Save" },
  { ko: "불러오기", en: "Load" },
  { ko: "출처", en: "Origin" },
  { ko: "거래소", en: "Market" },
  { ko: "몬스터", en: "Monster" },
  { ko: "큐브", en: "Cube" },
  { ko: "펫", en: "Pet" },
  { ko: "파쇄 충격", en: "Crushing Impact" },
  { ko: "결투 베기", en: "Duel Slash" },
  { ko: "철벽 재생", en: "Bulwark Regen" },
  { ko: "저격", en: "Snipe" },
  { ko: "돌격", en: "Charge" },
  { ko: "저주", en: "Curse" },
  { ko: "흡혈", en: "Drain" },
  { ko: "문지기 파동", en: "Warden Pulse" },
  { ko: "우선", en: "Priority" },
  {
    ko: "보유 상자 이전",
    en: "Held Chests Migrated",
    fr: "Coffres détenus migrés",
    de: "Gehaltene Truhen migriert",
    es: "Cofres guardados migrados",
    ru: "Сундуки перенесены",
    uk: "Наявні скрині перенесено",
    ja: "所持チェストを移行",
    "zh-CN": "已持有宝箱已迁移",
    "zh-TW": "已持有寶箱已遷移",
    tr: "Tutulan sandıklar taşındı",
    "pt-BR": "Baús guardados migrados",
    pl: "Przeniesiono posiadane skrzynie",
    id: "Peti tersimpan dimigrasikan",
    th: "ย้ายหีบที่ถืออยู่แล้ว",
    vi: "Rương đang giữ đã chuyển",
  },
  { ko: "파쇄자", en: "Crusher" },
  { ko: "결투자", en: "Duelist" },
  { ko: "철벽", en: "Bulwark" },
  { ko: "저격수", en: "Sniper" },
  { ko: "돌격대장", en: "Rusher" },
  { ko: "주술사", en: "Hexer" },
  { ko: "약탈자", en: "Reaver" },
  { ko: "문지기", en: "Warden" },
  { ko: "소환사", en: "Summoner" },
  { ko: "폭격수", en: "Bombardier" },
  { ko: "서리결속자", en: "Frostbinder" },
  { ko: "처형자", en: "Executioner" },
  { ko: "새벽", en: "Dawn" },
  { ko: "묘지", en: "Graveyard" },
  { ko: "수풀", en: "Grove" },
  { ko: "화산", en: "Volcano" },
  { ko: "설원", en: "Snowfield" },
  { ko: "사막", en: "Desert" },
  { ko: "서고", en: "Archive" },
  { ko: "해안", en: "Coast" },
  { ko: "수정", en: "Crystal" },
  { ko: "성채", en: "Citadel" },
  { ko: "폐허", en: "Ruins" },
  { ko: "지하", en: "Underground" },
  { ko: "덩굴", en: "Vines" },
  { ko: "용광", en: "Forge" },
  { ko: "빙벽", en: "Icewall" },
  { ko: "모래", en: "Sands" },
  { ko: "마도", en: "Arcane" },
  { ko: "동굴", en: "Cavern" },
  { ko: "첨탑", en: "Spire" },
  { ko: "왕좌", en: "Throne" },
  { ko: "심연", en: "Abyss" },
  { ko: "야수", en: "Beast" },
  { ko: "잿불", en: "Ember" },
  { ko: "서리", en: "Frost" },
  { ko: "태양", en: "Sun" },
  { ko: "금서", en: "Grimoire" },
  { ko: "해일", en: "Tide" },
  { ko: "결정", en: "Crystal" },
  { ko: "최후", en: "Final" },
  { ko: "시장", en: "Market" },
  { ko: "인기", en: "Hot" },
  { ko: "전환", en: "Rotates" },
  { ko: "수요 선적", en: "Demand Shipping" },
  { ko: "수요 일괄선적", en: "Ship Demand Batch" },
  { ko: "자동선적", en: "Auto Ship" },
  { ko: "거래소 구매품", en: "Market Purchase Item" },
  { ko: "어픽스", en: "Affix" },
  { ko: "상자", en: "Chest" },
  { ko: "획득", en: "obtained" },
  { ko: "처치 기반 영구 보너스", en: "Permanent bonus from kills" },
  { ko: "보관 장비 없음", en: "No stashed gear" },
  { ko: "분해할 장비 없음", en: "No gear to salvage" },
  { ko: "누적 통계", en: "Lifetime Stats" },
  { ko: "성장/전투/경제/시스템 기록", en: "Growth / combat / economy / system records" },
  { ko: "룬 포인트", en: "Rune Points" },
  { ko: "공격 룬", en: "Power Rune" },
  { ko: "생명 룬", en: "HP Rune" },
  { ko: "방어 룬", en: "Defense Rune" },
  { ko: "속공 룬", en: "Attack Speed Rune" },
  { ko: "황금맥", en: "Gold Vein" },
  { ko: "현자의 길", en: "Sage Path" },
  { ko: "검술 교본", en: "Sword Manual" },
  { ko: "철의 맹세", en: "Iron Oath" },
  { ko: "파티 헌장", en: "Party Charter" },
  { ko: "스킬 교본", en: "Skill Manual" },
  { ko: "상자 감지", en: "Chest Sense" },
  { ko: "전리품 지도", en: "Loot Map" },
  { ko: "별빛 도감", en: "Starlight Codex" },
  { ko: "보스 계약", en: "Boss Contract" },
  { ko: "일반 상자 자동개봉", en: "Common Chest Auto-open" },
  { ko: "보스 상자 자동개봉", en: "Boss Chest Auto-open" },
  { ko: "일반 자동", en: "Common Auto" },
  { ko: "보스 자동", en: "Boss Auto" },
  { ko: "자동", en: "Auto" },
  { ko: "켜짐", en: "On" },
  { ko: "꺼짐", en: "Off" },
  { ko: "오프라인 장부", en: "Offline Ledger" },
  { ko: "재료", en: "Materials" },
  { ko: "연금", en: "Alchemy" },
  { ko: "강타", en: "Slam" },
  { ko: "슬롯", en: "Slots" },
  {
    ko: "정리 안내",
    en: "Cleanup Notice",
    fr: "Avis de nettoyage",
    de: "Bereinigungshinweis",
    es: "Aviso de limpieza",
    ru: "Уведомление об очистке",
    uk: "Сповіщення про очищення",
    ja: "クリーンアップ通知",
    "zh-CN": "清理通知",
    "zh-TW": "清理通知",
    tr: "Temizlik bildirimi",
    "pt-BR": "Aviso de limpeza",
    pl: "Powiadomienie o czyszczeniu",
    id: "Pemberitahuan pembersihan",
    th: "แจ้งเตือนการล้าง",
    vi: "Thông báo dọn dẹp",
  },
  { ko: "무효 장비", en: "Invalid gear" },
  { ko: "개 정리", en: "cleaned" },
  { ko: "장비", en: "Gear" },
  { ko: "조합 효과", en: "Party Synergy" },
  { ko: "세트 효과", en: "Set Bonus" },
  { ko: "용병 선택", en: "Mercenary Select" },
  { ko: "장비 추천", en: "Gear Fit" },
  { ko: "해금 목표", en: "Unlock Goal" },
  { ko: "추천", en: "Recommended" },
  { ko: "추천 행동", en: "Suggested Action" },
  { ko: "장착", en: "Equip" },
  { ko: "보관 유지", en: "Keep" },
  { ko: "적합", en: "Fit" },
  { ko: "부족", en: "Needs" },
  { ko: "고용", en: "Hire" },
  { ko: "고용 완료", en: "Hired" },
  { ko: "편성", en: "Assign" },
  { ko: "현재", en: "Current" },
  { ko: "교체", en: "Replace" },
  { ko: "비교", en: "Compare" },
  { ko: "이전", en: "Previous" },
  { ko: "최근 수요", en: "Recent Demand" },
  { ko: "골드 부족", en: "Need gold" },
  { ko: "지역 부족", en: "Need stage" },
  { ko: "조건 미충족", en: "Not ready" },
  { ko: "준비됨", en: "Ready" },
  { ko: "진행 중", en: "In progress" },
  { ko: "동행", en: "Companion" },
  { ko: "선택", en: "Select" },
  { ko: "선택됨", en: "Selected" },
  { ko: "우편", en: "Mail" },
  { ko: "거래", en: "Trade" },
  { ko: "보관", en: "Stash" },
  { ko: "폐기", en: "Discard" },
  { ko: "이동", en: "Travel" },
  { ko: "수신", en: "Receive" },
  { ko: "대기", en: "Wait" },
  { ko: "환생", en: "Prestige" },
  { ko: "강화", en: "Enhance" },
  { ko: "합성", en: "Fuse" },
  { ko: "보관합성", en: "Stash Synthesis" },
  { ko: "각성 룬", en: "Rune of Awakening" },
  { ko: "각성", en: "Awaken" },
  { ko: "제거", en: "Remove" },
  { ko: "완료", en: "Complete" },
  { ko: "없음", en: "None" },
  { ko: "성장", en: "Growth" },
  { ko: "전투", en: "Combat" },
  { ko: "재화", en: "Wealth" },
  { ko: "큐브", en: "Cube" },
  { ko: "보상", en: "Rewards" },
  { ko: "시스템", en: "Systems" },
  { ko: "보스", en: "Boss" },
  { ko: "스테이지", en: "Stage" },
  { ko: "누적", en: "Lifetime" },
  { ko: "획득 등급", en: "rarities obtained" },
  { ko: "옵션", en: "Options" },
  { ko: "상자골드", en: "ChestGold" },
  { ko: "즉시 가능", en: "Ready now" },
  { ko: "즉시판매", en: "Instant sell" },
  { ko: "추천장착", en: "Auto equip" },
  { ko: "도착한 우편 없음", en: "No mail" },
  { ko: "거래소 갱신 필요", en: "Refresh the market" },
  { ko: "선적 대기 없음", en: "No pending shipments" },
  {
    ko: "다음 보스",
    en: "Next Boss",
    fr: "Prochain boss",
    de: "Nächster Boss",
    es: "Próximo jefe",
    ru: "Следующий босс",
    uk: "Наступний бос",
    ja: "次のボス",
    "zh-CN": "下个首领",
    "zh-TW": "下個首領",
    tr: "Sonraki Boss",
    "pt-BR": "Próximo chefe",
    pl: "Następny boss",
    id: "Bos berikutnya",
    th: "บอสถัดไป",
    vi: "Trùm tiếp theo",
  },
  { ko: "보스 진행", en: "Boss Progress" },
  { ko: "다음 장비", en: "Next Gear" },
  { ko: "전리품", en: "Loot" },
  { ko: "희귀도", en: "Rarity" },
  { ko: "오프라인", en: "Offline" },
  { ko: "파티", en: "Party" },
  { ko: "스킬", en: "Skills" },
  { ko: "골드룬", en: "Gold rune" },
  { ko: "골드", en: "Gold" },
  { ko: "처치", en: "Kills" },
  { ko: "수령", en: "Claimed" },
  { ko: "확인", en: "Checked" },
  { ko: "다음", en: "Next" },
  { ko: "받기", en: "Claim" },
  { ko: "구매", en: "Buy" },
  { ko: "판매", en: "Sell" },
  { ko: "선적", en: "Ship" },
  { ko: "수금", en: "Collect" },
  { ko: "성공률", en: "Success" },
  { ko: "반송", en: "Returned" },
  { ko: "갱신", en: "Refresh" },
  { ko: "가능", en: "Ready" },
  { ko: "도착", en: "Arrived" },
  { ko: "분해", en: "Salvage" },
  { ko: "제작", en: "Craft" },
  { ko: "봉헌", en: "Offer" },
  { ko: "각인", en: "Engrave" },
  { ko: "장식", en: "Decorate" },
  { ko: "명문", en: "Inscribe" },
  { ko: "업적", en: "Achievements" },
];

const achievementText: Record<string, Pair> = {
  "same-item-inscription-100": { ko: "같은 아이템에 명문 100회", en: "Inscribe the same item 100 times." },
  "the-perfectionist": { ko: "착용 장비 전체 2/2/2 옵션 완성", en: "Complete 2/2/2 options on every equipped item." },
  "no-hit-nightmare": { ko: "Nightmare 3-10 act boss 노히트 클리어", en: "Clear Nightmare 3-10 act boss without taking a hit." },
  "fast-stage-10s": { ko: "10초 이내 스테이지 클리어", en: "Clear a stage within 10 seconds." },
  "duo-torment": { ko: "Torment 3-10을 2명 이하 생존으로 클리어", en: "Clear Torment 3-10 with two or fewer survivors." },
};

const gameplayCoreByLocale: Partial<Record<Locale, Record<string, string>>> = {
  fr: { "다음 보스": "Prochain boss", "보스 진행": "Progression des boss", "다음 장비": "Prochain équipement", "획득": "obtenu", "보유 상자 이전": "Coffres détenus migrés", "상자 우편 수령": "Courrier de coffres reçu", "정리 안내": "Avis de nettoyage", "상자": "Coffre", "수령": "Reçus", "확인": "Vérifiés", "즉시 가능": "Prêt", "수신": "Recevoir", "받기": "Réclamer", "무효 장비": "Équipement invalide", "개 정리": "nettoyés", "장비": "Équipement", "우편": "Courrier", "거래": "Échange", "보관": "Réserve" },
  de: { "다음 보스": "Nächster Boss", "보스 진행": "Boss-Fortschritt", "다음 장비": "Nächste Ausrüstung", "획득": "erhalten", "보유 상자 이전": "Gehaltene Truhen migriert", "상자 우편 수령": "Truhenpost abgeholt", "정리 안내": "Bereinigungshinweis", "상자": "Truhe", "수령": "Abgeholt", "확인": "Geprüft", "즉시 가능": "Bereit", "수신": "Empfangen", "받기": "Abholen", "무효 장비": "Ungültige Ausrüstung", "개 정리": "bereinigt", "장비": "Ausrüstung", "우편": "Post", "거래": "Handel", "보관": "Lager" },
  es: { "다음 보스": "Próximo jefe", "보스 진행": "Progreso de jefes", "다음 장비": "Próximo equipo", "획득": "obtenido", "보유 상자 이전": "Cofres guardados migrados", "상자 우편 수령": "Correo de cofres reclamado", "정리 안내": "Aviso de limpieza", "상자": "Cofre", "수령": "Reclamado", "확인": "Revisado", "즉시 가능": "Listo", "수신": "Recibir", "받기": "Reclamar", "무효 장비": "Equipo inválido", "개 정리": "limpiados", "장비": "Equipo", "우편": "Correo", "거래": "Comercio", "보관": "Almacén" },
  ru: { "다음 보스": "Следующий босс", "보스 진행": "Прогресс боссов", "다음 장비": "Следующее снаряжение", "획득": "получено", "보유 상자 이전": "Сундуки перенесены", "상자 우편 수령": "Почта с сундуками получена", "정리 안내": "Уведомление об очистке", "상자": "Сундук", "수령": "Получено", "확인": "Проверено", "즉시 가능": "Готово", "수신": "Получить", "받기": "Получить", "무효 장비": "Недопустимое снаряжение", "개 정리": "очищено", "장비": "Снаряжение", "우편": "Почта", "거래": "Торговля", "보관": "Склад" },
  uk: { "다음 보스": "Наступний бос", "보스 진행": "Прогрес босів", "다음 장비": "Наступне спорядження", "획득": "отримано", "보유 상자 이전": "Наявні скрині перенесено", "상자 우편 수령": "Пошту зі скринями отримано", "정리 안내": "Сповіщення про очищення", "상자": "Скриня", "수령": "Отримано", "확인": "Перевірено", "즉시 가능": "Готово", "수신": "Отримати", "받기": "Забрати", "무효 장비": "Недійсне спорядження", "개 정리": "очищено", "장비": "Спорядження", "우편": "Пошта", "거래": "Торгівля", "보관": "Сховище" },
  ja: { "다음 보스": "次のボス", "보스 진행": "ボス進行", "다음 장비": "次の装備", "획득": "獲得", "보유 상자 이전": "所持チェストを移行", "상자 우편 수령": "チェストメール受取", "정리 안내": "クリーンアップ通知", "상자": "チェスト", "수령": "受取済み", "확인": "確認済み", "즉시 가능": "準備完了", "수신": "受信", "받기": "受取", "무효 장비": "無効な装備", "개 정리": "整理済み", "장비": "装備", "우편": "メール", "거래": "取引", "보관": "倉庫" },
  "zh-CN": { "다음 보스": "下个首领", "보스 진행": "首领进度", "다음 장비": "下一件装备", "획득": "已获得", "보유 상자 이전": "已持有宝箱已迁移", "상자 우편 수령": "宝箱邮件已领取", "정리 안내": "清理通知", "상자": "宝箱", "수령": "已领取", "확인": "已检查", "즉시 가능": "可立即", "수신": "接收", "받기": "领取", "무효 장비": "无效装备", "개 정리": "已清理", "장비": "装备", "우편": "邮件", "거래": "交易", "보관": "仓库" },
  "zh-TW": { "다음 보스": "下個首領", "보스 진행": "首領進度", "다음 장비": "下一件裝備", "획득": "已獲得", "보유 상자 이전": "已持有寶箱已遷移", "상자 우편 수령": "寶箱郵件已領取", "정리 안내": "清理通知", "상자": "寶箱", "수령": "已領取", "확인": "已檢查", "즉시 가능": "可立即", "수신": "接收", "받기": "領取", "무효 장비": "無效裝備", "개 정리": "已清理", "장비": "裝備", "우편": "郵件", "거래": "交易", "보관": "倉庫" },
  tr: { "다음 보스": "Sonraki Boss", "보스 진행": "Boss İlerlemesi", "다음 장비": "Sonraki Ekipman", "획득": "alındı", "보유 상자 이전": "Tutulan sandıklar taşındı", "상자 우편 수령": "Sandık postası alındı", "정리 안내": "Temizlik bildirimi", "상자": "Sandık", "수령": "Alındı", "확인": "Kontrol edildi", "즉시 가능": "Hazır", "수신": "Al", "받기": "Al", "무효 장비": "Geçersiz ekipman", "개 정리": "temizlendi", "장비": "Ekipman", "우편": "Posta", "거래": "Ticaret", "보관": "Depo" },
  "pt-BR": { "다음 보스": "Próximo chefe", "보스 진행": "Progresso de chefes", "다음 장비": "Próximo equipamento", "획득": "obtido", "보유 상자 이전": "Baús guardados migrados", "상자 우편 수령": "Correio de baús resgatado", "정리 안내": "Aviso de limpeza", "상자": "Baú", "수령": "Resgatado", "확인": "Verificado", "즉시 가능": "Pronto", "수신": "Receber", "받기": "Resgatar", "무효 장비": "Equipamento inválido", "개 정리": "limpos", "장비": "Equipamento", "우편": "Correio", "거래": "Troca", "보관": "Armazém" },
  pl: { "다음 보스": "Następny boss", "보스 진행": "Postęp bossów", "다음 장비": "Następny ekwipunek", "획득": "zdobyto", "보유 상자 이전": "Przeniesiono posiadane skrzynie", "상자 우편 수령": "Odebrano pocztę skrzyń", "정리 안내": "Powiadomienie o czyszczeniu", "상자": "Skrzynia", "수령": "Odebrane", "확인": "Sprawdzone", "즉시 가능": "Gotowe", "수신": "Odbierz", "받기": "Odbierz", "무효 장비": "Nieprawidłowy ekwipunek", "개 정리": "wyczyszczono", "장비": "Ekwipunek", "우편": "Poczta", "거래": "Handel", "보관": "Skrytka" },
  id: { "다음 보스": "Bos berikutnya", "보스 진행": "Progres bos", "다음 장비": "Perlengkapan berikutnya", "획득": "diperoleh", "보유 상자 이전": "Peti tersimpan dimigrasikan", "상자 우편 수령": "Surat peti diklaim", "정리 안내": "Pemberitahuan pembersihan", "상자": "Peti", "수령": "Diklaim", "확인": "Diperiksa", "즉시 가능": "Siap", "수신": "Terima", "받기": "Klaim", "무효 장비": "Perlengkapan tidak valid", "개 정리": "dibersihkan", "장비": "Perlengkapan", "우편": "Surat", "거래": "Dagang", "보관": "Simpanan" },
  th: { "다음 보스": "บอสถัดไป", "보스 진행": "ความคืบหน้าบอส", "다음 장비": "อุปกรณ์ถัดไป", "획득": "ได้รับแล้ว", "보유 상자 이전": "ย้ายหีบที่ถืออยู่แล้ว", "상자 우편 수령": "รับจดหมายหีบแล้ว", "정리 안내": "แจ้งเตือนการล้าง", "상자": "หีบ", "수령": "รับแล้ว", "확인": "ตรวจแล้ว", "즉시 가능": "พร้อมแล้ว", "수신": "รับ", "받기": "รับ", "무효 장비": "อุปกรณ์ไม่ถูกต้อง", "개 정리": "ล้างแล้ว", "장비": "อุปกรณ์", "우편": "จดหมาย", "거래": "การค้า", "보관": "คลัง" },
  vi: { "다음 보스": "Trùm tiếp theo", "보스 진행": "Tiến độ trùm", "다음 장비": "Trang bị tiếp theo", "획득": "đã nhận", "보유 상자 이전": "Rương đang giữ đã chuyển", "상자 우편 수령": "Đã nhận thư rương", "정리 안내": "Thông báo dọn dẹp", "상자": "Rương", "수령": "Đã nhận", "확인": "Đã kiểm tra", "즉시 가능": "Sẵn sàng", "수신": "Nhận", "받기": "Nhận", "무효 장비": "Trang bị không hợp lệ", "개 정리": "đã dọn", "장비": "Trang bị", "우편": "Thư", "거래": "Giao dịch", "보관": "Kho" },
};

const gameplayDetailByLocale: Partial<Record<Locale, Record<string, string>>> = {
  fr: { "헌터": "Chasseur", "무기": "Arme", "공격": "Puissance", "화염폭발": "Explosion de feu", "지속": "Passif", "공격 룬": "Rune de puissance", "상자 감지": "Détection de coffres", "선적 대기 없음": "Aucune expédition en attente", "거래소 갱신 필요": "Actualiser le marché", "즉시판매": "Vente immédiate", "구매": "Acheter" },
  de: { "헌터": "Jäger", "무기": "Waffe", "공격": "Kraft", "화염폭발": "Feuerstoß", "지속": "Passiv", "공격 룬": "Kraftrune", "상자 감지": "Truhensinn", "선적 대기 없음": "Keine ausstehenden Lieferungen", "거래소 갱신 필요": "Markt aktualisieren", "즉시판매": "Sofortverkauf", "구매": "Kaufen" },
  es: { "헌터": "Cazador", "무기": "Arma", "공격": "Poder", "화염폭발": "Explosión de fuego", "지속": "Pasiva", "공격 룬": "Runa de poder", "상자 감지": "Detección de cofres", "선적 대기 없음": "Sin envíos pendientes", "거래소 갱신 필요": "Actualizar mercado", "즉시판매": "Venta instantánea", "구매": "Comprar" },
  ru: { "헌터": "Охотник", "무기": "Оружие", "공격": "Сила", "화염폭발": "Огненный взрыв", "지속": "Пассив", "공격 룬": "Руна силы", "상자 감지": "Чутье сундуков", "선적 대기 없음": "Нет ожидающих отправок", "거래소 갱신 필요": "Обновить рынок", "즉시판매": "Мгновенная продажа", "구매": "Купить" },
  uk: { "헌터": "Мисливець", "무기": "Зброя", "공격": "Сила", "화염폭발": "Вогняний вибух", "지속": "Пасив", "공격 룬": "Руна сили", "상자 감지": "Чуття скринь", "선적 대기 없음": "Немає очікуваних відправлень", "거래소 갱신 필요": "Оновити ринок", "즉시판매": "Миттєвий продаж", "구매": "Купити" },
  ja: { "헌터": "ハンター", "무기": "武器", "공격": "攻撃力", "화염폭발": "ファイアブラスト", "지속": "パッシブ", "공격 룬": "攻撃ルーン", "상자 감지": "チェスト感知", "선적 대기 없음": "保留中の出荷なし", "거래소 갱신 필요": "市場を更新", "즉시판매": "即時売却", "구매": "購入" },
  "zh-CN": { "헌터": "猎人", "무기": "武器", "공격": "攻击", "화염폭발": "火焰爆发", "지속": "被动", "공격 룬": "攻击符文", "상자 감지": "宝箱感知", "선적 대기 없음": "没有待处理出货", "거래소 갱신 필요": "刷新市场", "즉시판매": "立即出售", "구매": "购买" },
  "zh-TW": { "헌터": "獵人", "무기": "武器", "공격": "攻擊", "화염폭발": "火焰爆發", "지속": "被動", "공격 룬": "攻擊符文", "상자 감지": "寶箱感知", "선적 대기 없음": "沒有待處理出貨", "거래소 갱신 필요": "刷新市場", "즉시판매": "立即出售", "구매": "購買" },
  tr: { "헌터": "Avcı", "무기": "Silah", "공격": "Güç", "화염폭발": "Ateş Patlaması", "지속": "Pasif", "공격 룬": "Güç Rünü", "상자 감지": "Sandık Algısı", "선적 대기 없음": "Bekleyen sevkiyat yok", "거래소 갱신 필요": "Pazarı yenile", "즉시판매": "Anında sat", "구매": "Satın al" },
  "pt-BR": { "헌터": "Caçador", "무기": "Arma", "공격": "Poder", "화염폭발": "Explosão de fogo", "지속": "Passivo", "공격 룬": "Runa de poder", "상자 감지": "Sentido de baús", "선적 대기 없음": "Sem remessas pendentes", "거래소 갱신 필요": "Atualizar mercado", "즉시판매": "Venda instantânea", "구매": "Comprar" },
  pl: { "헌터": "Łowca", "무기": "Broń", "공격": "Moc", "화염폭발": "Ognisty wybuch", "지속": "Pasywne", "공격 룬": "Runa mocy", "상자 감지": "Wyczucie skrzyń", "선적 대기 없음": "Brak oczekujących wysyłek", "거래소 갱신 필요": "Odśwież rynek", "즉시판매": "Sprzedaj natychmiast", "구매": "Kup" },
  id: { "헌터": "Pemburu", "무기": "Senjata", "공격": "Kekuatan", "화염폭발": "Ledakan Api", "지속": "Pasif", "공격 룬": "Rune kekuatan", "상자 감지": "Deteksi peti", "선적 대기 없음": "Tidak ada pengiriman tertunda", "거래소 갱신 필요": "Segarkan pasar", "즉시판매": "Jual instan", "구매": "Beli" },
  th: { "헌터": "นักล่า", "무기": "อาวุธ", "공격": "พลัง", "화염폭발": "ระเบิดไฟ", "지속": "ติดตัว", "공격 룬": "รูนพลัง", "상자 감지": "สัมผัสหีบ", "선적 대기 없음": "ไม่มีการส่งของที่รออยู่", "거래소 갱신 필요": "รีเฟรชตลาด", "즉시판매": "ขายทันที", "구매": "ซื้อ" },
  vi: { "헌터": "Thợ săn", "무기": "Vũ khí", "공격": "Sức mạnh", "화염폭발": "Bùng nổ lửa", "지속": "Nội tại", "공격 룬": "Rune sức mạnh", "상자 감지": "Cảm nhận rương", "선적 대기 없음": "Không có chuyến hàng chờ", "거래소 갱신 필요": "Làm mới chợ", "즉시판매": "Bán ngay", "구매": "Mua" },
};

const expandedClassByLocale: Partial<Record<Locale, Record<string, string>>> = {
  fr: { "기사": "Chevalier", "레인저": "Rôdeur", "소서러": "Sorcier", "성기사": "Paladin", "드루이드": "Druide", "방패 전열": "Front de bouclier", "기동 원거리": "Tir mobile", "원소 폭격": "Artillerie élémentaire", "보호/성역": "Garde / sanctuaire", "자연 회복/속박": "Soin naturel / entrave", "방패 강타": "Coup de bouclier", "수호 진형": "Formation de garde", "전열 돌파": "Percée de ligne", "방패 숙련": "Maîtrise du bouclier", "속사": "Tir rapide", "일제 사격": "Salve", "족쇄 화살": "Flèche entravante", "매의 눈": "Œil de faucon", "연쇄 번개": "Éclair en chaîne", "비전 구체": "Orbe arcanique", "서리 장막": "Champ de givre", "마력 증폭": "Amplificateur arcanique", "성역 타격": "Frappe sanctuaire", "빛의 회복": "Soin de lumière", "신성 방벽": "Égide sacrée", "기사 맹세": "Serment de chevalier", "가시 덩굴": "Ronces", "뿌리 속박": "Entrave de racines", "야생 개화": "Floraison sauvage", "숲의 맹약": "Pacte du bosquet" },
  de: { "기사": "Ritter", "레인저": "Waldläufer", "소서러": "Zauberer", "성기사": "Paladin", "드루이드": "Druide", "방패 전열": "Schildfront", "기동 원거리": "Mobiler Fernkampf", "원소 폭격": "Elementarartillerie", "보호/성역": "Schutz / Sanktuarium", "자연 회복/속박": "Naturheilung / Wurzeln", "방패 강타": "Schildschlag", "수호 진형": "Wachformation", "전열 돌파": "Frontdurchbruch", "방패 숙련": "Schildmeisterschaft", "속사": "Schnellschuss", "일제 사격": "Pfeilhagel", "족쇄 화살": "Fesselpfeil", "매의 눈": "Falkenauge", "연쇄 번개": "Kettenblitz", "비전 구체": "Arkaner Orb", "서리 장막": "Frostfeld", "마력 증폭": "Arkane Verstärkung", "성역 타격": "Sanktumschlag", "빛의 회복": "Lichtheilung", "신성 방벽": "Heilige Aegis", "기사 맹세": "Rittereid", "가시 덩굴": "Dornenranken", "뿌리 속박": "Wurzelbindung", "야생 개화": "Wilde Blüte", "숲의 맹약": "Hainpakt" },
  es: { "기사": "Caballero", "레인저": "Explorador", "소서러": "Hechicero", "성기사": "Paladín", "드루이드": "Druida", "방패 전열": "Vanguardia con escudo", "기동 원거리": "Alcance móvil", "원소 폭격": "Artillería elemental", "보호/성역": "Guardia / santuario", "자연 회복/속박": "Curación natural / atadura", "방패 강타": "Golpe de escudo", "수호 진형": "Formación de guardia", "전열 돌파": "Ruptura de línea", "방패 숙련": "Maestría con escudo", "속사": "Disparo rápido", "일제 사격": "Andanada", "족쇄 화살": "Flecha traba", "매의 눈": "Ojo de halcón", "연쇄 번개": "Relámpago en cadena", "비전 구체": "Orbe arcano", "서리 장막": "Campo de escarcha", "마력 증폭": "Amplificador arcano", "성역 타격": "Golpe de santuario", "빛의 회복": "Remiendo de luz", "신성 방벽": "Égida sagrada", "기사 맹세": "Juramento de caballero", "가시 덩굴": "Enredaderas espinosas", "뿌리 속박": "Atadura de raíces", "야생 개화": "Floración salvaje", "숲의 맹약": "Pacto del bosque" },
  ru: { "기사": "Рыцарь", "레인저": "Следопыт", "소서러": "Чародей", "성기사": "Паладин", "드루이드": "Друид", "방패 전열": "Щитовой авангард", "기동 원거리": "Мобильный дальний бой", "원소 폭격": "Стихийная артиллерия", "보호/성역": "Защита / святилище", "자연 회복/속박": "Природное лечение / оковы", "방패 강타": "Удар щитом", "수호 진형": "Защитный строй", "전열 돌파": "Прорыв линии", "방패 숙련": "Мастерство щита", "속사": "Быстрый выстрел", "일제 사격": "Залп", "족쇄 화살": "Сковывающая стрела", "매의 눈": "Глаз сокола", "연쇄 번개": "Цепная молния", "비전 구체": "Чародейская сфера", "서리 장막": "Морозное поле", "마력 증폭": "Усилитель магии", "성역 타격": "Удар святилища", "빛의 회복": "Лечение светом", "신성 방벽": "Священная эгида", "기사 맹세": "Рыцарская клятва", "가시 덩굴": "Шипастые лозы", "뿌리 속박": "Оковы корней", "야생 개화": "Дикое цветение", "숲의 맹약": "Пакт рощи" },
  uk: { "기사": "Лицар", "레인저": "Рейнджер", "소서러": "Чаклун", "성기사": "Паладин", "드루이드": "Друїд", "방패 전열": "Щитовий авангард", "기동 원거리": "Мобільний дальній бій", "원소 폭격": "Стихійна артилерія", "보호/성역": "Захист / святиня", "자연 회복/속박": "Природне зцілення / пута", "방패 강타": "Удар щитом", "수호 진형": "Захисний стрій", "전열 돌파": "Прорив лінії", "방패 숙련": "Майстерність щита", "속사": "Швидкий постріл", "일제 사격": "Залп", "족쇄 화살": "Стріла-пута", "매의 눈": "Око яструба", "연쇄 번개": "Ланцюгова блискавка", "비전 구체": "Арканна сфера", "서리 장막": "Морозне поле", "마력 증폭": "Підсилення магії", "성역 타격": "Удар святині", "빛의 회복": "Зцілення світлом", "신성 방벽": "Священна егіда", "기사 맹세": "Лицарська обітниця", "가시 덩굴": "Колючі лози", "뿌리 속박": "Кореневі пута", "야생 개화": "Дике цвітіння", "숲의 맹약": "Обітниця гаю" },
  ja: { "기사": "ナイト", "레인저": "レンジャー", "소서러": "ソーサラー", "성기사": "パラディン", "드루이드": "ドルイド", "방패 전열": "盾の前衛", "기동 원거리": "機動遠距離", "원소 폭격": "属性砲撃", "보호/성역": "守護 / 聖域", "자연 회복/속박": "自然回復 / 拘束", "방패 강타": "シールドバッシュ", "수호 진형": "ガード陣形", "전열 돌파": "前線突破", "방패 숙련": "盾熟練", "속사": "速射", "일제 사격": "一斉射撃", "족쇄 화살": "拘束矢", "매의 눈": "鷹の目", "연쇄 번개": "チェインライトニング", "비전 구체": "アーケインオーブ", "서리 장막": "霜の結界", "마력 증폭": "魔力増幅", "성역 타격": "聖域打撃", "빛의 회복": "光の癒し", "신성 방벽": "聖なる盾", "기사 맹세": "騎士の誓い", "가시 덩굴": "茨の蔓", "뿌리 속박": "根の拘束", "야생 개화": "野生の開花", "숲의 맹약": "森の盟約" },
  "zh-CN": { "기사": "骑士", "레인저": "游侠", "소서러": "术士", "성기사": "圣骑士", "드루이드": "德鲁伊", "방패 전열": "盾牌前线", "기동 원거리": "机动远程", "원소 폭격": "元素炮击", "보호/성역": "守护 / 圣域", "자연 회복/속박": "自然治疗 / 缠绕", "방패 강타": "盾击", "수호 진형": "守护阵形", "전열 돌파": "突破前线", "방패 숙련": "盾牌精通", "속사": "速射", "일제 사격": "齐射", "족쇄 화살": "束缚箭", "매의 눈": "鹰眼", "연쇄 번개": "连锁闪电", "비전 구체": "奥术法球", "서리 장막": "霜冻领域", "마력 증폭": "魔力增幅", "성역 타격": "圣域打击", "빛의 회복": "光明治疗", "신성 방벽": "神圣屏障", "기사 맹세": "骑士誓言", "가시 덩굴": "荆棘藤蔓", "뿌리 속박": "根须束缚", "야생 개화": "野性绽放", "숲의 맹약": "林地誓约" },
  "zh-TW": { "기사": "騎士", "레인저": "遊俠", "소서러": "術士", "성기사": "聖騎士", "드루이드": "德魯伊", "방패 전열": "盾牌前線", "기동 원거리": "機動遠程", "원소 폭격": "元素砲擊", "보호/성역": "守護 / 聖域", "자연 회복/속박": "自然治療 / 綁縛", "방패 강타": "盾擊", "수호 진형": "守護陣形", "전열 돌파": "突破前線", "방패 숙련": "盾牌精通", "속사": "速射", "일제 사격": "齊射", "족쇄 화살": "束縛箭", "매의 눈": "鷹眼", "연쇄 번개": "連鎖閃電", "비전 구체": "奧術法球", "서리 장막": "霜凍領域", "마력 증폭": "魔力增幅", "성역 타격": "聖域打擊", "빛의 회복": "光明治療", "신성 방벽": "神聖屏障", "기사 맹세": "騎士誓言", "가시 덩굴": "荊棘藤蔓", "뿌리 속박": "根鬚束縛", "야생 개화": "野性綻放", "숲의 맹약": "林地誓約" },
  tr: { "기사": "Şövalye", "레인저": "Korucu", "소서러": "Büyücü", "성기사": "Paladin", "드루이드": "Druid", "방패 전열": "Kalkan ön hattı", "기동 원거리": "Hareketli menzil", "원소 폭격": "Element topçusu", "보호/성역": "Koruma / sığınak", "자연 회복/속박": "Doğa şifası / bağlama", "방패 강타": "Kalkan Darbesi", "수호 진형": "Muhafız Dizilişi", "전열 돌파": "Hat Yarması", "방패 숙련": "Kalkan Ustalığı", "속사": "Hızlı Atış", "일제 사격": "Yaylım", "족쇄 화살": "Tuzak Oku", "매의 눈": "Şahin Gözü", "연쇄 번개": "Zincir Şimşek", "비전 구체": "Arkana Küre", "서리 장막": "Buz Alanı", "마력 증폭": "Arkana Güçlendirici", "성역 타격": "Sığınak Darbesi", "빛의 회복": "Işık İyileştirmesi", "신성 방벽": "Kutsal Kalkan", "기사 맹세": "Şövalye Yemini", "가시 덩굴": "Dikenli Sarmaşık", "뿌리 속박": "Kök Bağı", "야생 개화": "Yabani Çiçeklenme", "숲의 맹약": "Koru Paktı" },
  "pt-BR": { "기사": "Cavaleiro", "레인저": "Patrulheiro", "소서러": "Feiticeiro", "성기사": "Paladino", "드루이드": "Druida", "방패 전열": "Linha de escudo", "기동 원거리": "Alcance móvel", "원소 폭격": "Artilharia elemental", "보호/성역": "Guarda / santuário", "자연 회복/속박": "Cura natural / enraizar", "방패 강타": "Golpe de escudo", "수호 진형": "Formação de guarda", "전열 돌파": "Quebra de linha", "방패 숙련": "Maestria de escudo", "속사": "Tiro rápido", "일제 사격": "Saraivada", "족쇄 화살": "Flecha de laço", "매의 눈": "Olho de falcão", "연쇄 번개": "Relâmpago em cadeia", "비전 구체": "Orbe arcano", "서리 장막": "Campo de gelo", "마력 증폭": "Amplificador arcano", "성역 타격": "Golpe de santuário", "빛의 회복": "Cura de luz", "신성 방벽": "Égide sagrada", "기사 맹세": "Juramento de cavaleiro", "가시 덩굴": "Vinhas espinhosas", "뿌리 속박": "Enraizar", "야생 개화": "Floração selvagem", "숲의 맹약": "Pacto do bosque" },
  pl: { "기사": "Rycerz", "레인저": "Strażnik", "소서러": "Czarownik", "성기사": "Paladyn", "드루이드": "Druid", "방패 전열": "Tarcza frontowa", "기동 원거리": "Mobilny dystans", "원소 폭격": "Artyleria żywiołów", "보호/성역": "Ochrona / sanktuarium", "자연 회복/속박": "Leczenie natury / spętanie", "방패 강타": "Cios tarczą", "수호 진형": "Formacja straży", "전열 돌파": "Przełamanie linii", "방패 숙련": "Mistrzostwo tarczy", "속사": "Szybki strzał", "일제 사격": "Salwa", "족쇄 화살": "Strzała więżąca", "매의 눈": "Sokole oko", "연쇄 번개": "Błyskawica łańcuchowa", "비전 구체": "Arkana kula", "서리 장막": "Pole mrozu", "마력 증폭": "Wzmocnienie arkanów", "성역 타격": "Cios sanktuarium", "빛의 회복": "Leczenie światłem", "신성 방벽": "Święta egida", "기사 맹세": "Przysięga rycerza", "가시 덩굴": "Cierniste pnącza", "뿌리 속박": "Spętanie korzeni", "야생 개화": "Dziki rozkwit", "숲의 맹약": "Pakt gaju" },
  id: { "기사": "Ksatria", "레인저": "Penjelajah", "소서러": "Penyihir Agung", "성기사": "Paladin", "드루이드": "Druid", "방패 전열": "Garis depan perisai", "기동 원거리": "Jarak jauh lincah", "원소 폭격": "Artileri elemen", "보호/성역": "Lindung / suaka", "자연 회복/속박": "Pulih alam / ikat", "방패 강타": "Hantam Perisai", "수호 진형": "Formasi Jaga", "전열 돌파": "Terobos Garis", "방패 숙련": "Kemahiran Perisai", "속사": "Tembak Cepat", "일제 사격": "Tembakan Serempak", "족쇄 화살": "Panah Jerat", "매의 눈": "Mata Elang", "연쇄 번개": "Petir Berantai", "비전 구체": "Orb Arkana", "서리 장막": "Medan Es", "마력 증폭": "Penguat Arkana", "성역 타격": "Serangan Suaka", "빛의 회복": "Pulih Cahaya", "신성 방벽": "Aegis Suci", "기사 맹세": "Sumpah Ksatria", "가시 덩굴": "Sulur Berduri", "뿌리 속박": "Ikatan Akar", "야생 개화": "Mekar Liar", "숲의 맹약": "Pakta Rimba" },
  th: { "기사": "อัศวิน", "레인저": "เรนเจอร์", "소서러": "จอมเวท", "성기사": "พาลาดิน", "드루이드": "ดรูอิด", "방패 전열": "แนวหน้าถือโล่", "기동 원거리": "ระยะไกลคล่องตัว", "원소 폭격": "ปืนใหญ่องค์ประกอบ", "보호/성역": "ป้องกัน / เขตศักดิ์สิทธิ์", "자연 회복/속박": "ฟื้นฟูธรรมชาติ / พันธนาการ", "방패 강타": "โล่กระแทก", "수호 진형": "รูปขบวนคุ้มกัน", "전열 돌파": "ทะลวงแนว", "방패 숙련": "เชี่ยวชาญโล่", "속사": "ยิงเร็ว", "일제 사격": "ระดมยิง", "족쇄 화살": "ลูกศรพันธนาการ", "매의 눈": "ตาเหยี่ยว", "연쇄 번개": "สายฟ้าลูกโซ่", "비전 구체": "ลูกแก้วอาร์เคน", "서리 장막": "พื้นที่น้ำแข็ง", "마력 증폭": "เพิ่มพลังเวท", "성역 타격": "โจมตีเขตศักดิ์สิทธิ์", "빛의 회복": "แสงเยียวยา", "신성 방벽": "โล่ศักดิ์สิทธิ์", "기사 맹세": "คำสาบานอัศวิน", "가시 덩굴": "เถาวัลย์หนาม", "뿌리 속박": "พันธนาการราก", "야생 개화": "ดอกไม้ป่าเบ่งบาน", "숲의 맹약": "พันธสัญญาป่า" },
  vi: { "기사": "Hiệp sĩ", "레인저": "Tuần thủ", "소서러": "Thuật sĩ", "성기사": "Thánh kỵ sĩ", "드루이드": "Druid", "방패 전열": "Tuyến khiên", "기동 원거리": "Tầm xa cơ động", "원소 폭격": "Pháo kích nguyên tố", "보호/성역": "Bảo hộ / thánh địa", "자연 회복/속박": "Hồi phục tự nhiên / trói", "방패 강타": "Khiên kích", "수호 진형": "Đội hình hộ vệ", "전열 돌파": "Phá tuyến", "방패 숙련": "Thuần thục khiên", "속사": "Bắn nhanh", "일제 사격": "Loạt bắn", "족쇄 화살": "Mũi tên trói", "매의 눈": "Mắt diều hâu", "연쇄 번개": "Sét dây chuyền", "비전 구체": "Cầu arcane", "서리 장막": "Màn sương giá", "마력 증폭": "Khuếch đại ma lực", "성역 타격": "Đòn thánh địa", "빛의 회복": "Ánh sáng hồi phục", "신성 방벽": "Khiên thánh", "기사 맹세": "Lời thề hiệp sĩ", "가시 덩굴": "Dây gai", "뿌리 속박": "Rễ trói", "야생 개화": "Hoa dại nở", "숲의 맹약": "Khế ước rừng" },
};

const gameplayExtendedByLocale: Partial<Record<Locale, Record<string, string>>> = {
  fr: { "마법사": "Magicien", "전사": "Guerrier", "광역 포격": "Explosion de zone", "근접 탱커": "Tank de mêlée", "덫/원거리 추적": "Pièges / tir à distance", "강타": "Heurt", "강철피부": "Peau de fer", "지혜": "Sagesse", "사냥덫": "Piège de chasse", "사냥본능": "Instinct de chasse", "생명 룬": "Rune de vitalité", "방어 룬": "Rune de défense", "속공 룬": "Rune de vitesse", "황금맥": "Veine d'or", "현자의 길": "Voie du sage", "검술 교본": "Manuel d'épée", "철의 맹세": "Serment de fer", "파티 헌장": "Charte du groupe", "스킬 교본": "Manuel de compétence", "전리품 지도": "Carte de butin", "별빛 도감": "Codex stellaire", "보스 계약": "Contrat de boss", "오프라인 장부": "Registre hors ligne", "룬 포인트": "Points de rune", "환생": "Prestige", "골드룬": "Rune d'or", "파티": "Groupe", "스킬": "Compétences", "슬롯": "Emplacements", "전리품": "Butin", "희귀도": "Rareté", "오프라인": "Hors ligne", "골드": "Or", "생명": "PV", "방어": "Défense", "공속": "Vitesse d'attaque", "치확": "Critique", "탐색": "Butin", "재감": "Recharge", "이속": "Déplacement", "방어구": "Armure", "장신구": "Accessoire", "어픽스 없음": "Aucun affixe", "판매": "Vendre", "선적": "Expédier", "수금": "Encaisser", "갱신": "Actualiser", "다음": "Suivant", "가능": "Disponible", Common: "Commun", "폭풍": "Tempête", "그림자": "Ombre", "반지": "Anneau", "목걸이": "Amulette", "신발": "Bottes", "행운": "Chance", "신속": "Rapide" },
  de: { "마법사": "Magier", "전사": "Krieger", "광역 포격": "Flächenschlag", "근접 탱커": "Nahkampf-Tank", "덫/원거리 추적": "Fallen / Fernjagd", "강타": "Schmettern", "강철피부": "Eisenhaut", "지혜": "Weisheit", "사냥덫": "Jagdfalle", "사냥본능": "Jagdinstinkt", "생명 룬": "LP-Rune", "방어 룬": "Verteidigungsrune", "속공 룬": "Angriffstempo-Rune", "황금맥": "Goldader", "현자의 길": "Pfad des Weisen", "검술 교본": "Schwertlehre", "철의 맹세": "Eid aus Eisen", "파티 헌장": "Gruppenurkunde", "스킬 교본": "Fähigkeitenhandbuch", "전리품 지도": "Beutekarte", "별빛 도감": "Sternen-Codex", "보스 계약": "Bossvertrag", "오프라인 장부": "Offline-Ledger", "룬 포인트": "Runenpunkte", "환생": "Prestige", "골드룬": "Goldrune", "파티": "Gruppe", "스킬": "Fähigkeiten", "슬롯": "Plätze", "전리품": "Beute", "희귀도": "Seltenheit", "오프라인": "Offline", "골드": "Münzen", "생명": "LP", "방어": "Verteidigung", "공속": "Angriffstempo", "치확": "Kritisch", "탐색": "Fund", "재감": "Abklingzeit", "이속": "Tempo", "방어구": "Rüstung", "장신구": "Accessoire", "어픽스 없음": "Keine Affixe", "판매": "Verkaufen", "선적": "Verschiffen", "수금": "Einziehen", "갱신": "Aktualisieren", "다음": "Weiter", "가능": "Bereit", Common: "Gewöhnlich", "폭풍": "Sturm", "그림자": "Schatten", "반지": "Ring", "목걸이": "Amulett", "신발": "Stiefel", "행운": "Glück", "신속": "Schnell" },
  es: { "마법사": "Mago", "전사": "Guerrero", "광역 포격": "Estallido de área", "근접 탱커": "Tanque cuerpo a cuerpo", "덫/원거리 추적": "Trampas / caza a distancia", "강타": "Golpe", "강철피부": "Piel de hierro", "지혜": "Sabiduría", "사냥덫": "Trampa de caza", "사냥본능": "Instinto de caza", "생명 룬": "Runa de vida", "방어 룬": "Runa de defensa", "속공 룬": "Runa de velocidad", "황금맥": "Veta de oro", "현자의 길": "Camino del sabio", "검술 교본": "Manual de espada", "철의 맹세": "Juramento de hierro", "파티 헌장": "Carta de grupo", "스킬 교본": "Manual de habilidad", "전리품 지도": "Mapa de botín", "별빛 도감": "Códice estelar", "보스 계약": "Contrato de jefe", "오프라인 장부": "Libro offline", "룬 포인트": "Puntos de runa", "환생": "Prestigio", "골드룬": "Runa de oro", "파티": "Grupo", "스킬": "Habilidades", "슬롯": "Ranuras", "전리품": "Botín", "희귀도": "Rareza", "오프라인": "Sin conexión", "골드": "Oro", "생명": "Vida", "방어": "Defensa", "공속": "Vel. ataque", "치확": "Crítico", "탐색": "Hallazgo", "재감": "Recarga", "이속": "Movimiento", "방어구": "Armadura", "장신구": "Accesorio", "어픽스 없음": "Sin afijos", "판매": "Vender", "선적": "Enviar", "수금": "Cobrar", "갱신": "Actualizar", "다음": "Siguiente", "가능": "Listo", Common: "Común", "폭풍": "Tormenta", "그림자": "Sombra", "반지": "Anillo", "목걸이": "Amuleto", "신발": "Botas", "행운": "Fortuna", "신속": "Veloz" },
  ru: { "마법사": "Маг", "전사": "Воин", "광역 포격": "Урон по области", "근접 탱커": "Ближний танк", "덫/원거리 추적": "Ловушки / дальняя охота", "강타": "Удар", "강철피부": "Железная кожа", "지혜": "Мудрость", "사냥덫": "Охотничья ловушка", "사냥본능": "Инстинкт охотника", "생명 룬": "Руна здоровья", "방어 룬": "Руна защиты", "속공 룬": "Руна скорости атаки", "황금맥": "Золотая жила", "현자의 길": "Путь мудреца", "검술 교본": "Учебник меча", "철의 맹세": "Железная клятва", "파티 헌장": "Хартия отряда", "스킬 교본": "Учебник навыков", "전리품 지도": "Карта добычи", "별빛 도감": "Звездный кодекс", "보스 계약": "Контракт босса", "오프라인 장부": "Офлайн-журнал", "룬 포인트": "Очки рун", "환생": "Престиж", "골드룬": "Золотая руна", "파티": "Отряд", "스킬": "Навыки", "슬롯": "Слоты", "전리품": "Добыча", "희귀도": "Редкость", "오프라인": "Офлайн", "골드": "Золото", "생명": "Здоровье", "방어": "Защита", "공속": "Скор. атаки", "치확": "Крит", "탐색": "Поиск", "재감": "Откат", "이속": "Движение", "방어구": "Броня", "장신구": "Аксессуар", "어픽스 없음": "Нет аффиксов", "판매": "Продать", "선적": "Отправить", "수금": "Собрать", "갱신": "Обновить", "다음": "Далее", "가능": "Готово", Common: "Обычный", "폭풍": "Шторм", "그림자": "Тень", "반지": "Кольцо", "목걸이": "Амулет", "신발": "Ботинки", "행운": "Удача", "신속": "Быстрый" },
  uk: { "마법사": "Маг", "전사": "Воїн", "광역 포격": "Удар по площі", "근접 탱커": "Ближній танк", "덫/원거리 추적": "Пастки / дальнє полювання", "강타": "Удар", "강철피부": "Залізна шкіра", "지혜": "Мудрість", "사냥덫": "Мисливська пастка", "사냥본능": "Мисливський інстинкт", "생명 룬": "Руна здоров'я", "방어 룬": "Руна захисту", "속공 룬": "Руна швидкості атаки", "황금맥": "Золота жила", "현자의 길": "Шлях мудреця", "검술 교본": "Підручник меча", "철의 맹세": "Залізна клятва", "파티 헌장": "Хартія загону", "스킬 교본": "Підручник навичок", "전리품 지도": "Карта здобичі", "별빛 도감": "Зоряний кодекс", "보스 계약": "Контракт боса", "오프라인 장부": "Офлайн-журнал", "룬 포인트": "Очки рун", "환생": "Престиж", "골드룬": "Золота руна", "파티": "Загін", "스킬": "Навички", "슬롯": "Слоти", "전리품": "Здобич", "희귀도": "Рідкість", "오프라인": "Офлайн", "골드": "Золото", "생명": "Здоров'я", "방어": "Захист", "공속": "Швидк. атаки", "치확": "Крит", "탐색": "Пошук", "재감": "Відкат", "이속": "Рух", "방어구": "Броня", "장신구": "Аксесуар", "어픽스 없음": "Немає афіксів", "판매": "Продати", "선적": "Відправити", "수금": "Зібрати", "갱신": "Оновити", "다음": "Далі", "가능": "Готово", Common: "Звичайний", "폭풍": "Буря", "그림자": "Тінь", "반지": "Перстень", "목걸이": "Амулет", "신발": "Черевики", "행운": "Удача", "신속": "Швидкий" },
  ja: { "마법사": "魔法使い", "전사": "戦士", "광역 포격": "範囲攻撃", "근접 탱커": "近接タンク", "덫/원거리 추적": "罠 / 遠距離追跡", "강타": "強打", "강철피부": "鋼の皮膚", "지혜": "知恵", "사냥덫": "狩猟罠", "사냥본능": "狩猟本能", "생명 룬": "生命ルーン", "방어 룬": "防御ルーン", "속공 룬": "攻撃速度ルーン", "황금맥": "金脈", "현자의 길": "賢者の道", "검술 교본": "剣術教本", "철의 맹세": "鉄の誓い", "파티 헌장": "パーティ憲章", "스킬 교본": "スキル教本", "전리품 지도": "戦利品地図", "별빛 도감": "星光図鑑", "보스 계약": "ボス契約", "오프라인 장부": "オフライン台帳", "룬 포인트": "ルーンポイント", "환생": "プレステージ", "골드룬": "ゴールドルーン", "파티": "パーティ", "스킬": "スキル", "슬롯": "スロット", "전리품": "戦利品", "희귀도": "レア度", "오프라인": "オフライン", "골드": "ゴールド", "생명": "生命", "방어": "防御", "공속": "攻撃速度", "치확": "会心", "탐색": "発見", "재감": "再使用短縮", "이속": "移動", "방어구": "防具", "장신구": "装飾品", "어픽스 없음": "付与効果なし", "판매": "売却", "선적": "出荷", "수금": "回収", "갱신": "更新", "다음": "次", "가능": "可能", Common: "一般", "폭풍": "嵐", "그림자": "影", "반지": "指輪", "목걸이": "アミュレット", "신발": "ブーツ", "행운": "幸運", "신속": "迅速" },
  "zh-CN": { "마법사": "法师", "전사": "战士", "광역 포격": "范围爆发", "근접 탱커": "近战坦克", "덫/원거리 추적": "陷阱 / 远程追猎", "강타": "重击", "강철피부": "钢铁皮肤", "지혜": "智慧", "사냥덫": "狩猎陷阱", "사냥본능": "狩猎本能", "생명 룬": "生命符文", "방어 룬": "防御符文", "속공 룬": "攻速符文", "황금맥": "金脉", "현자의 길": "贤者之路", "검술 교본": "剑术手册", "철의 맹세": "钢铁誓约", "파티 헌장": "队伍宪章", "스킬 교본": "技能手册", "전리품 지도": "战利品地图", "별빛 도감": "星光图鉴", "보스 계약": "首领契约", "오프라인 장부": "离线账本", "룬 포인트": "符文点", "환생": "威望", "골드룬": "金币符文", "파티": "队伍", "스킬": "技能", "슬롯": "槽位", "전리품": "战利品", "희귀도": "稀有度", "오프라인": "离线", "골드": "金币", "생명": "生命", "방어": "防御", "공속": "攻速", "치확": "暴击", "탐색": "寻宝", "재감": "冷却", "이속": "移动", "방어구": "护甲", "장신구": "饰品", "어픽스 없음": "无词缀", "판매": "出售", "선적": "出货", "수금": "收款", "갱신": "刷新", "다음": "下一个", "가능": "可用", Common: "普通", "폭풍": "风暴", "그림자": "暗影", "반지": "戒指", "목걸이": "护符", "신발": "靴子", "행운": "幸运", "신속": "迅捷" },
  "zh-TW": { "마법사": "法師", "전사": "戰士", "광역 포격": "範圍爆發", "근접 탱커": "近戰坦克", "덫/원거리 추적": "陷阱 / 遠程追獵", "강타": "重擊", "강철피부": "鋼鐵皮膚", "지혜": "智慧", "사냥덫": "狩獵陷阱", "사냥본능": "狩獵本能", "생명 룬": "生命符文", "방어 룬": "防禦符文", "속공 룬": "攻速符文", "황금맥": "金脈", "현자의 길": "賢者之路", "검술 교본": "劍術手冊", "철의 맹세": "鋼鐵誓約", "파티 헌장": "隊伍憲章", "스킬 교본": "技能手冊", "전리품 지도": "戰利品地圖", "별빛 도감": "星光圖鑑", "보스 계약": "首領契約", "오프라인 장부": "離線帳本", "룬 포인트": "符文點", "환생": "威望", "골드룬": "金幣符文", "파티": "隊伍", "스킬": "技能", "슬롯": "槽位", "전리품": "戰利品", "희귀도": "稀有度", "오프라인": "離線", "골드": "金幣", "생명": "生命", "방어": "防禦", "공속": "攻速", "치확": "暴擊", "탐색": "尋寶", "재감": "冷卻", "이속": "移動", "방어구": "護甲", "장신구": "飾品", "어픽스 없음": "無詞綴", "판매": "出售", "선적": "出貨", "수금": "收款", "갱신": "刷新", "다음": "下一個", "가능": "可用", Common: "普通", "폭풍": "風暴", "그림자": "暗影", "반지": "戒指", "목걸이": "護符", "신발": "靴子", "행운": "幸運", "신속": "迅捷" },
  tr: { "마법사": "Büyücü", "전사": "Savaşçı", "광역 포격": "Alan patlaması", "근접 탱커": "Yakın dövüş tankı", "덫/원거리 추적": "Tuzak / menzilli av", "강타": "Çarp", "강철피부": "Demir Deri", "지혜": "Bilgelik", "사냥덫": "Av Tuzağı", "사냥본능": "Av İçgüdüsü", "생명 룬": "Can Rünü", "방어 룬": "Savunma Rünü", "속공 룬": "Saldırı Hızı Rünü", "황금맥": "Altın Damarı", "현자의 길": "Bilgenin Yolu", "검술 교본": "Kılıç Kılavuzu", "철의 맹세": "Demir Yemin", "파티 헌장": "Takım Sözleşmesi", "스킬 교본": "Yetenek Kılavuzu", "전리품 지도": "Ganimet Haritası", "별빛 도감": "Yıldız Kodeksi", "보스 계약": "Boss Sözleşmesi", "오프라인 장부": "Çevrimdışı Defter", "룬 포인트": "Rün Puanı", "환생": "Prestij", "골드룬": "Altın rünü", "파티": "Takım", "스킬": "Yetenekler", "슬롯": "Yuvalar", "전리품": "Ganimet", "희귀도": "Nadirlik", "오프라인": "Çevrimdışı", "골드": "Altın", "생명": "Can", "방어": "Savunma", "공속": "Saldırı hızı", "치확": "Kritik", "탐색": "Bulma", "재감": "Bekleme", "이속": "Hareket", "방어구": "Zırh", "장신구": "Aksesuar", "어픽스 없음": "Ek yok", "판매": "Sat", "선적": "Sevkiyat", "수금": "Tahsil et", "갱신": "Yenile", "다음": "Sonraki", "가능": "Hazır", Common: "Yaygın", "폭풍": "Fırtına", "그림자": "Gölge", "반지": "Yüzük", "목걸이": "Muska", "신발": "Çizme", "행운": "Şans", "신속": "Hızlı" },
  "pt-BR": { "마법사": "Mago", "전사": "Guerreiro", "광역 포격": "Explosão em área", "근접 탱커": "Tanque corpo a corpo", "덫/원거리 추적": "Armadilha / caça à distância", "강타": "Impacto", "강철피부": "Pele de ferro", "지혜": "Sabedoria", "사냥덫": "Armadilha de caça", "사냥본능": "Instinto de caça", "생명 룬": "Runa de vida", "방어 룬": "Runa de defesa", "속공 룬": "Runa de velocidade", "황금맥": "Veio de ouro", "현자의 길": "Caminho do sábio", "검술 교본": "Manual de espada", "철의 맹세": "Juramento de ferro", "파티 헌장": "Carta do grupo", "스킬 교본": "Manual de habilidade", "전리품 지도": "Mapa de saque", "별빛 도감": "Códice estelar", "보스 계약": "Contrato de chefe", "오프라인 장부": "Livro offline", "룬 포인트": "Pontos de runa", "환생": "Prestígio", "골드룬": "Runa de ouro", "파티": "Grupo", "스킬": "Habilidades", "슬롯": "Espaços", "전리품": "Saque", "희귀도": "Raridade", "오프라인": "Offline", "골드": "Ouro", "생명": "Vida", "방어": "Defesa", "공속": "Vel. ataque", "치확": "Crítico", "탐색": "Achado", "재감": "Recarga", "이속": "Movimento", "방어구": "Armadura", "장신구": "Acessório", "어픽스 없음": "Sem afixos", "판매": "Vender", "선적": "Enviar", "수금": "Coletar", "갱신": "Atualizar", "다음": "Próximo", "가능": "Pronto", Common: "Comum", "폭풍": "Tempestade", "그림자": "Sombra", "반지": "Anel", "목걸이": "Amuleto", "신발": "Botas", "행운": "Fortuna", "신속": "Rápido" },
  pl: { "마법사": "Mag", "전사": "Wojownik", "광역 포격": "Atak obszarowy", "근접 탱커": "Tank wręcz", "덫/원거리 추적": "Pułapki / łowy dystansowe", "강타": "Uderzenie", "강철피부": "Żelazna skóra", "지혜": "Mądrość", "사냥덫": "Pułapka łowiecka", "사냥본능": "Instynkt łowcy", "생명 룬": "Runa życia", "방어 룬": "Runa obrony", "속공 룬": "Runa szybkości", "황금맥": "Żyła złota", "현자의 길": "Ścieżka mędrca", "검술 교본": "Podręcznik miecza", "철의 맹세": "Żelazna przysięga", "파티 헌장": "Karta drużyny", "스킬 교본": "Podręcznik umiejętności", "전리품 지도": "Mapa łupów", "별빛 도감": "Kodeks gwiazd", "보스 계약": "Kontrakt bossa", "오프라인 장부": "Rejestr offline", "룬 포인트": "Punkty run", "환생": "Prestiż", "골드룬": "Złota runa", "파티": "Drużyna", "스킬": "Umiejętności", "슬롯": "Gniazda", "전리품": "Łup", "희귀도": "Rzadkość", "오프라인": "Offline", "골드": "Złoto", "생명": "Życie", "방어": "Obrona", "공속": "Szybkość ataku", "치확": "Kryt", "탐색": "Znajdź", "재감": "Odnowienie", "이속": "Ruch", "방어구": "Zbroja", "장신구": "Akcesorium", "어픽스 없음": "Brak afiksów", "판매": "Sprzedaj", "선적": "Wyślij", "수금": "Odbierz", "갱신": "Odśwież", "다음": "Następny", "가능": "Gotowe", Common: "Zwykły", "폭풍": "Burza", "그림자": "Cień", "반지": "Pierścień", "목걸이": "Amulet", "신발": "Buty", "행운": "Fortuna", "신속": "Szybki" },
  id: { "마법사": "Penyihir", "전사": "Prajurit", "광역 포격": "Ledakan area", "근접 탱커": "Tank jarak dekat", "덫/원거리 추적": "Jebakan / buru jarak jauh", "강타": "Hantam", "강철피부": "Kulit Besi", "지혜": "Kebijaksanaan", "사냥덫": "Jebakan Berburu", "사냥본능": "Insting Berburu", "생명 룬": "Rune nyawa", "방어 룬": "Rune pertahanan", "속공 룬": "Rune kecepatan serang", "황금맥": "Urat emas", "현자의 길": "Jalan resi", "검술 교본": "Manual pedang", "철의 맹세": "Sumpah besi", "파티 헌장": "Piagam tim", "스킬 교본": "Manual keahlian", "전리품 지도": "Peta jarahan", "별빛 도감": "Kodeks bintang", "보스 계약": "Kontrak bos", "오프라인 장부": "Buku luring", "룬 포인트": "Poin rune", "환생": "Prestise", "골드룬": "Rune emas", "파티": "Tim", "스킬": "Keahlian", "슬롯": "Ruang", "전리품": "Jarahan", "희귀도": "Kelangkaan", "오프라인": "Luring", "골드": "Emas", "생명": "Nyawa", "방어": "Pertahanan", "공속": "Kecepatan serang", "치확": "Kritis", "탐색": "Temuan", "재감": "Waktu tunggu", "이속": "Gerak", "방어구": "Zirah", "장신구": "Aksesori", "어픽스 없음": "Tanpa afiks", "판매": "Jual", "선적": "Kirim", "수금": "Tagih", "갱신": "Segarkan", "다음": "Berikutnya", "가능": "Siap", Common: "Biasa", "폭풍": "Badai", "그림자": "Bayangan", "반지": "Cincin", "목걸이": "Jimat", "신발": "Sepatu bot", "행운": "Keberuntungan", "신속": "Cepat" },
  th: { "마법사": "นักเวท", "전사": "นักรบ", "광역 포격": "ระเบิดเป็นวง", "근접 탱커": "แทงก์ประชิด", "덫/원거리 추적": "กับดัก / ล่าระยะไกล", "강타": "ทุบหนัก", "강철피부": "ผิวเหล็ก", "지혜": "ปัญญา", "사냥덫": "กับดักล่า", "사냥본능": "สัญชาตญาณล่า", "생명 룬": "รูนชีวิต", "방어 룬": "รูนป้องกัน", "속공 룬": "รูนความเร็วโจมตี", "황금맥": "สายแร่ทอง", "현자의 길": "ทางแห่งปราชญ์", "검술 교본": "คู่มือดาบ", "철의 맹세": "คำสาบานเหล็ก", "파티 헌장": "กฎบัตรปาร์ตี้", "스킬 교본": "คู่มือสกิล", "전리품 지도": "แผนที่ของรางวัล", "별빛 도감": "คัมภีร์แสงดาว", "보스 계약": "สัญญาบอส", "오프라인 장부": "บัญชีออฟไลน์", "룬 포인트": "แต้มรูน", "환생": "เพรสทีจ", "골드룬": "รูนทอง", "파티": "ปาร์ตี้", "스킬": "สกิล", "슬롯": "ช่อง", "전리품": "ของรางวัล", "희귀도": "ความหายาก", "오프라인": "ออฟไลน์", "골드": "ทอง", "생명": "ชีวิต", "방어": "ป้องกัน", "공속": "ความเร็วโจมตี", "치확": "คริติคอล", "탐색": "ค้นหา", "재감": "คูลดาวน์", "이속": "เคลื่อนที่", "방어구": "เกราะ", "장신구": "เครื่องประดับ", "어픽스 없음": "ไม่มีแอฟฟิกซ์", "판매": "ขาย", "선적": "ส่งของ", "수금": "เก็บเงิน", "갱신": "รีเฟรช", "다음": "ถัดไป", "가능": "พร้อม", Common: "ทั่วไป", "폭풍": "พายุ", "그림자": "เงา", "반지": "แหวน", "목걸이": "เครื่องราง", "신발": "รองเท้าบูต", "행운": "โชค", "신속": "รวดเร็ว" },
  vi: { "마법사": "Pháp sư", "전사": "Chiến binh", "광역 포격": "Bùng nổ diện rộng", "근접 탱커": "Đỡ đòn cận chiến", "덫/원거리 추적": "Bẫy / săn tầm xa", "강타": "Đập mạnh", "강철피부": "Da sắt", "지혜": "Trí tuệ", "사냥덫": "Bẫy săn", "사냥본능": "Bản năng săn", "생명 룬": "Rune sinh lực", "방어 룬": "Rune phòng thủ", "속공 룬": "Rune tốc đánh", "황금맥": "Mạch vàng", "현자의 길": "Đường hiền giả", "검술 교본": "Sổ tay kiếm thuật", "철의 맹세": "Lời thề sắt", "파티 헌장": "Điều lệ tổ đội", "스킬 교본": "Sổ tay kỹ năng", "전리품 지도": "Bản đồ chiến lợi phẩm", "별빛 도감": "Cổ thư ánh sao", "보스 계약": "Khế ước trùm", "오프라인 장부": "Sổ ngoại tuyến", "룬 포인트": "Điểm rune", "환생": "Uy danh", "골드룬": "Rune vàng", "파티": "Tổ đội", "스킬": "Kỹ năng", "슬롯": "Ô", "전리품": "Chiến lợi phẩm", "희귀도": "Độ hiếm", "오프라인": "Ngoại tuyến", "골드": "Vàng", "생명": "Sinh lực", "방어": "Phòng thủ", "공속": "Tốc đánh", "치확": "Chí mạng", "탐색": "Tìm đồ", "재감": "Hồi chiêu", "이속": "Di chuyển", "방어구": "Giáp", "장신구": "Phụ kiện", "어픽스 없음": "Không có phụ tố", "판매": "Bán", "선적": "Gửi hàng", "수금": "Thu tiền", "갱신": "Làm mới", "다음": "Tiếp theo", "가능": "Sẵn sàng", Common: "Thường", "폭풍": "Bão tố", "그림자": "Bóng tối", "반지": "Nhẫn", "목걸이": "Bùa hộ mệnh", "신발": "Ủng", "행운": "May mắn", "신속": "Nhanh nhẹn" },
};

export function classLabel(cls: HeroClass, locale: Locale): string {
  return pick(classNames[cls], locale);
}

export function classRole(cls: HeroClass, locale: Locale): string {
  return pick(classRoles[cls], locale);
}

export function slotLabel(slot: EquipmentSlot, locale: Locale): string {
  return pick(slotNames[slot], locale);
}

export function statLabel(stat: ItemStatKey, locale: Locale): string {
  return pick(statNames[stat], locale);
}

export function itemTypeLabel(type: ItemType, locale: Locale): string {
  return pick(typeNames[type], locale);
}

export function skillLabel(skill: Skill, locale: Locale): string {
  return pick(skillNames[skill.id] ?? { ko: skill.name, en: skill.name }, locale);
}

export function skillKindLabel(skill: Skill, locale: Locale): string {
  if (skill.passive) return pick(misc.passive, locale);
  return pick(skillKinds[skill.kind] ?? { ko: skill.kind, en: skill.kind }, locale);
}

export function textLabel(key: keyof typeof misc, locale: Locale): string {
  return pick(misc[key], locale);
}

export function rarityLabel(rarity: ItemRarity, locale: Locale): string {
  return pick(rarityNames[rarity] ?? { ko: rarity, en: rarity }, locale);
}

export function itemLabel(item: Item, locale: Locale): string {
  if (gameLocale(locale) === "ko") return item.name;
  return itemNameFromData(item, locale) ?? replaceTokens(item.name, locale);
}

export function affixLabel(id: string, fallback: string, locale: Locale): string {
  return pick(affixNames[id] ?? { ko: fallback, en: fallback }, locale);
}

export function setLabel(id: string, locale: Locale): string {
  return pick(setNames[id] ?? { ko: id, en: id }, locale);
}

export function achievementTitle(def: AchievementDef, locale: Locale): string {
  return gameLocale(locale) === "ko" ? def.title : replaceTokens(def.title, locale);
}

export function achievementBody(def: AchievementDef, locale: Locale): string {
  const override = achievementText[def.id];
  return override ? pick(override, locale) : replaceTokens(def.text, locale);
}

export function rewardTitle(title: string, locale: Locale): string {
  return pick(rewardTitles[title] ?? { ko: title, en: replaceTokens(title, locale) }, locale);
}

export function rewardDetail(entry: RewardEntry, locale: Locale): string {
  const origin = itemOriginText(entry);
  const suffix = origin ? ` · ${replaceTokens(origin, locale)}` : "";
  if (entry.itemName && entry.rarity) return `${rarityLabel(entry.rarity, locale)} · ${replaceTokens(entry.itemName, locale)}${suffix}`;
  if (gameLocale(locale) === "ko") return entry.detail;
  const detail = entry.detail.replace(/(\d+)건/g, "$1 shipments").replace(/상자 (\d+)개/g, (_, count) => `${chestCountLabel(locale, Number(count))} ${count}`);
  return replaceTokens(detail, locale);
}

function chestCountLabel(locale: Locale, count: number): string {
  if (locale === "en" && count !== 1) return "Chests";
  return phrase("상자", locale);
}

export function goalText(value: string, locale: Locale): string {
  return replaceTokens(value, locale);
}

export function phrase(value: string, locale: Locale): string {
  return replaceTokens(value, locale);
}

function itemNameFromData(item: Item, locale: Locale): string | undefined {
  const [, theme, type] = item.templateId?.split("-") ?? [];
  if (!theme || !type) return undefined;
  if (!themeNames[theme] || !typeNames[type as ItemType]) return undefined;
  const prefix = item.affixes[0] ? affixLabel(item.affixes[0].id, item.affixes[0].name, locale) : rarityLabel(item.rarity, locale);
  const set = item.setId ? `${setLabel(item.setId, locale)} ` : "";
  return `${set}${prefix} ${pick(themeNames[theme], locale)} ${pick(typeNames[type as ItemType], locale)}`;
}

function replaceTokens(value: string, locale: Locale): string {
  if (gameLocale(locale) === "ko") return value;
  return sortedTokens().reduce((text, token) => text.split(token.ko).join(pick(token, locale)), value);
}

function sortedTokens(): Pair[] {
  return [...tokenPairs, ...Object.values(misc), ...Object.values(rarityNames)].sort((a, b) => b.ko.length - a.ko.length);
}

function pick(pair: Pair, locale: Locale): string {
  if (gameLocale(locale) === "ko") return pair.ko;
  const expanded = expandedClassByLocale[locale]?.[pair.ko];
  if (expanded) return expanded;
  const detail = gameplayDetailByLocale[locale]?.[pair.ko];
  if (detail) return detail;
  const extended = gameplayExtendedByLocale[locale]?.[pair.ko];
  if (extended) return extended;
  const core = gameplayCoreByLocale[locale]?.[pair.ko];
  if (core) return core;
  return pair[locale] ?? pair.en;
}

function gameLocale(locale: Locale): "ko" | "en" {
  return locale === "ko" ? "ko" : "en";
}
