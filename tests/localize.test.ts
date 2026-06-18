import { describe, expect, it } from "vitest";
import {
  achievementBody,
  classLabel,
  classRole,
  goalText,
  itemLabel,
  phrase,
  rewardDetail,
  rewardTitle,
  skillKindLabel,
  skillLabel,
  slotLabel,
  statLabel,
  textLabel,
} from "../src/render/localize";
import type { Locale } from "../src/render/i18n";
import type { AchievementDef } from "../src/sim/achievements";
import type { Item } from "../src/sim/types";

type CoreGameplay = {
  boss: string; bossProgress: string; nextGear: string; obtained: string; heldMail: string; chestMail: string; cleanup: string;
  chest: string; claimed: string; checked: string; ready: string; receive: string; claim: string;
  invalidGear: string; cleaned: string; gear: string; mail: string; trade: string; stash: string;
};

const coreGameplayLocales: Record<string, CoreGameplay> = {
  fr: { boss: "Prochain boss", bossProgress: "Progression des boss", nextGear: "Prochain équipement", obtained: "obtenu", heldMail: "Coffres détenus migrés", chestMail: "Courrier de coffres reçu", cleanup: "Avis de nettoyage", chest: "Coffre", claimed: "Reçus", checked: "Vérifiés", ready: "Prêt", receive: "Recevoir", claim: "Réclamer", invalidGear: "Équipement invalide", cleaned: "nettoyés", gear: "Équipement", mail: "Courrier", trade: "Échange", stash: "Réserve" },
  de: { boss: "Nächster Boss", bossProgress: "Boss-Fortschritt", nextGear: "Nächste Ausrüstung", obtained: "erhalten", heldMail: "Gehaltene Truhen migriert", chestMail: "Truhenpost abgeholt", cleanup: "Bereinigungshinweis", chest: "Truhe", claimed: "Abgeholt", checked: "Geprüft", ready: "Bereit", receive: "Empfangen", claim: "Abholen", invalidGear: "Ungültige Ausrüstung", cleaned: "bereinigt", gear: "Ausrüstung", mail: "Post", trade: "Handel", stash: "Lager" },
  es: { boss: "Próximo jefe", bossProgress: "Progreso de jefes", nextGear: "Próximo equipo", obtained: "obtenido", heldMail: "Cofres guardados migrados", chestMail: "Correo de cofres reclamado", cleanup: "Aviso de limpieza", chest: "Cofre", claimed: "Reclamado", checked: "Revisado", ready: "Listo", receive: "Recibir", claim: "Reclamar", invalidGear: "Equipo inválido", cleaned: "limpiados", gear: "Equipo", mail: "Correo", trade: "Comercio", stash: "Almacén" },
  ru: { boss: "Следующий босс", bossProgress: "Прогресс боссов", nextGear: "Следующее снаряжение", obtained: "получено", heldMail: "Сундуки перенесены", chestMail: "Почта с сундуками получена", cleanup: "Уведомление об очистке", chest: "Сундук", claimed: "Получено", checked: "Проверено", ready: "Готово", receive: "Получить", claim: "Получить", invalidGear: "Недопустимое снаряжение", cleaned: "очищено", gear: "Снаряжение", mail: "Почта", trade: "Торговля", stash: "Склад" },
  uk: { boss: "Наступний бос", bossProgress: "Прогрес босів", nextGear: "Наступне спорядження", obtained: "отримано", heldMail: "Наявні скрині перенесено", chestMail: "Пошту зі скринями отримано", cleanup: "Сповіщення про очищення", chest: "Скриня", claimed: "Отримано", checked: "Перевірено", ready: "Готово", receive: "Отримати", claim: "Забрати", invalidGear: "Недійсне спорядження", cleaned: "очищено", gear: "Спорядження", mail: "Пошта", trade: "Торгівля", stash: "Сховище" },
  ja: { boss: "次のボス", bossProgress: "ボス進行", nextGear: "次の装備", obtained: "獲得", heldMail: "所持チェストを移行", chestMail: "チェストメール受取", cleanup: "クリーンアップ通知", chest: "チェスト", claimed: "受取済み", checked: "確認済み", ready: "準備完了", receive: "受信", claim: "受取", invalidGear: "無効な装備", cleaned: "整理済み", gear: "装備", mail: "メール", trade: "取引", stash: "倉庫" },
  "zh-CN": { boss: "下个首领", bossProgress: "首领进度", nextGear: "下一件装备", obtained: "已获得", heldMail: "已持有宝箱已迁移", chestMail: "宝箱邮件已领取", cleanup: "清理通知", chest: "宝箱", claimed: "已领取", checked: "已检查", ready: "可立即", receive: "接收", claim: "领取", invalidGear: "无效装备", cleaned: "已清理", gear: "装备", mail: "邮件", trade: "交易", stash: "仓库" },
  "zh-TW": { boss: "下個首領", bossProgress: "首領進度", nextGear: "下一件裝備", obtained: "已獲得", heldMail: "已持有寶箱已遷移", chestMail: "寶箱郵件已領取", cleanup: "清理通知", chest: "寶箱", claimed: "已領取", checked: "已檢查", ready: "可立即", receive: "接收", claim: "領取", invalidGear: "無效裝備", cleaned: "已清理", gear: "裝備", mail: "郵件", trade: "交易", stash: "倉庫" },
  tr: { boss: "Sonraki Boss", bossProgress: "Boss İlerlemesi", nextGear: "Sonraki Ekipman", obtained: "alındı", heldMail: "Tutulan sandıklar taşındı", chestMail: "Sandık postası alındı", cleanup: "Temizlik bildirimi", chest: "Sandık", claimed: "Alındı", checked: "Kontrol edildi", ready: "Hazır", receive: "Al", claim: "Al", invalidGear: "Geçersiz ekipman", cleaned: "temizlendi", gear: "Ekipman", mail: "Posta", trade: "Ticaret", stash: "Depo" },
  "pt-BR": { boss: "Próximo chefe", bossProgress: "Progresso de chefes", nextGear: "Próximo equipamento", obtained: "obtido", heldMail: "Baús guardados migrados", chestMail: "Correio de baús resgatado", cleanup: "Aviso de limpeza", chest: "Baú", claimed: "Resgatado", checked: "Verificado", ready: "Pronto", receive: "Receber", claim: "Resgatar", invalidGear: "Equipamento inválido", cleaned: "limpos", gear: "Equipamento", mail: "Correio", trade: "Troca", stash: "Armazém" },
  pl: { boss: "Następny boss", bossProgress: "Postęp bossów", nextGear: "Następny ekwipunek", obtained: "zdobyto", heldMail: "Przeniesiono posiadane skrzynie", chestMail: "Odebrano pocztę skrzyń", cleanup: "Powiadomienie o czyszczeniu", chest: "Skrzynia", claimed: "Odebrane", checked: "Sprawdzone", ready: "Gotowe", receive: "Odbierz", claim: "Odbierz", invalidGear: "Nieprawidłowy ekwipunek", cleaned: "wyczyszczono", gear: "Ekwipunek", mail: "Poczta", trade: "Handel", stash: "Skrytka" },
  id: { boss: "Bos berikutnya", bossProgress: "Progres bos", nextGear: "Perlengkapan berikutnya", obtained: "diperoleh", heldMail: "Peti tersimpan dimigrasikan", chestMail: "Surat peti diklaim", cleanup: "Pemberitahuan pembersihan", chest: "Peti", claimed: "Diklaim", checked: "Diperiksa", ready: "Siap", receive: "Terima", claim: "Klaim", invalidGear: "Perlengkapan tidak valid", cleaned: "dibersihkan", gear: "Perlengkapan", mail: "Surat", trade: "Dagang", stash: "Simpanan" },
  th: { boss: "บอสถัดไป", bossProgress: "ความคืบหน้าบอส", nextGear: "อุปกรณ์ถัดไป", obtained: "ได้รับแล้ว", heldMail: "ย้ายหีบที่ถืออยู่แล้ว", chestMail: "รับจดหมายหีบแล้ว", cleanup: "แจ้งเตือนการล้าง", chest: "หีบ", claimed: "รับแล้ว", checked: "ตรวจแล้ว", ready: "พร้อมแล้ว", receive: "รับ", claim: "รับ", invalidGear: "อุปกรณ์ไม่ถูกต้อง", cleaned: "ล้างแล้ว", gear: "อุปกรณ์", mail: "จดหมาย", trade: "การค้า", stash: "คลัง" },
  vi: { boss: "Trùm tiếp theo", bossProgress: "Tiến độ trùm", nextGear: "Trang bị tiếp theo", obtained: "đã nhận", heldMail: "Rương đang giữ đã chuyển", chestMail: "Đã nhận thư rương", cleanup: "Thông báo dọn dẹp", chest: "Rương", claimed: "Đã nhận", checked: "Đã kiểm tra", ready: "Sẵn sàng", receive: "Nhận", claim: "Nhận", invalidGear: "Trang bị không hợp lệ", cleaned: "đã dọn", gear: "Trang bị", mail: "Thư", trade: "Giao dịch", stash: "Kho" },
};

type DetailGameplay = {
  hunter: string; weapon: string; power: string; fireBlast: string; passive: string;
  powerRune: string; chestSense: string; noShip: string; refreshMarket: string; instantSell: string; buy: string;
};

type ExpandedClassGameplay = {
  knight: string; ranger: string; sorcererRole: string;
  paladinHeal: string; druidGrove: string; chainLightning: string;
};

const detailGameplayLocales: Record<string, DetailGameplay> = {
  fr: { hunter: "Chasseur", weapon: "Arme", power: "Puissance", fireBlast: "Explosion de feu", passive: "Passif", powerRune: "Rune de puissance", chestSense: "Détection de coffres", noShip: "Aucune expédition en attente", refreshMarket: "Actualiser le marché", instantSell: "Vente immédiate", buy: "Acheter" },
  de: { hunter: "Jäger", weapon: "Waffe", power: "Kraft", fireBlast: "Feuerstoß", passive: "Passiv", powerRune: "Kraftrune", chestSense: "Truhensinn", noShip: "Keine ausstehenden Lieferungen", refreshMarket: "Markt aktualisieren", instantSell: "Sofortverkauf", buy: "Kaufen" },
  es: { hunter: "Cazador", weapon: "Arma", power: "Poder", fireBlast: "Explosión de fuego", passive: "Pasiva", powerRune: "Runa de poder", chestSense: "Detección de cofres", noShip: "Sin envíos pendientes", refreshMarket: "Actualizar mercado", instantSell: "Venta instantánea", buy: "Comprar" },
  ru: { hunter: "Охотник", weapon: "Оружие", power: "Сила", fireBlast: "Огненный взрыв", passive: "Пассив", powerRune: "Руна силы", chestSense: "Чутье сундуков", noShip: "Нет ожидающих отправок", refreshMarket: "Обновить рынок", instantSell: "Мгновенная продажа", buy: "Купить" },
  uk: { hunter: "Мисливець", weapon: "Зброя", power: "Сила", fireBlast: "Вогняний вибух", passive: "Пасив", powerRune: "Руна сили", chestSense: "Чуття скринь", noShip: "Немає очікуваних відправлень", refreshMarket: "Оновити ринок", instantSell: "Миттєвий продаж", buy: "Купити" },
  ja: { hunter: "ハンター", weapon: "武器", power: "攻撃力", fireBlast: "ファイアブラスト", passive: "パッシブ", powerRune: "攻撃ルーン", chestSense: "チェスト感知", noShip: "保留中の出荷なし", refreshMarket: "市場を更新", instantSell: "即時売却", buy: "購入" },
  "zh-CN": { hunter: "猎人", weapon: "武器", power: "攻击", fireBlast: "火焰爆发", passive: "被动", powerRune: "攻击符文", chestSense: "宝箱感知", noShip: "没有待处理出货", refreshMarket: "刷新市场", instantSell: "立即出售", buy: "购买" },
  "zh-TW": { hunter: "獵人", weapon: "武器", power: "攻擊", fireBlast: "火焰爆發", passive: "被動", powerRune: "攻擊符文", chestSense: "寶箱感知", noShip: "沒有待處理出貨", refreshMarket: "刷新市場", instantSell: "立即出售", buy: "購買" },
  tr: { hunter: "Avcı", weapon: "Silah", power: "Güç", fireBlast: "Ateş Patlaması", passive: "Pasif", powerRune: "Güç Rünü", chestSense: "Sandık Algısı", noShip: "Bekleyen sevkiyat yok", refreshMarket: "Pazarı yenile", instantSell: "Anında sat", buy: "Satın al" },
  "pt-BR": { hunter: "Caçador", weapon: "Arma", power: "Poder", fireBlast: "Explosão de fogo", passive: "Passivo", powerRune: "Runa de poder", chestSense: "Sentido de baús", noShip: "Sem remessas pendentes", refreshMarket: "Atualizar mercado", instantSell: "Venda instantânea", buy: "Comprar" },
  pl: { hunter: "Łowca", weapon: "Broń", power: "Moc", fireBlast: "Ognisty wybuch", passive: "Pasywne", powerRune: "Runa mocy", chestSense: "Wyczucie skrzyń", noShip: "Brak oczekujących wysyłek", refreshMarket: "Odśwież rynek", instantSell: "Sprzedaj natychmiast", buy: "Kup" },
  id: { hunter: "Pemburu", weapon: "Senjata", power: "Kekuatan", fireBlast: "Ledakan Api", passive: "Pasif", powerRune: "Rune kekuatan", chestSense: "Deteksi peti", noShip: "Tidak ada pengiriman tertunda", refreshMarket: "Segarkan pasar", instantSell: "Jual instan", buy: "Beli" },
  th: { hunter: "นักล่า", weapon: "อาวุธ", power: "พลัง", fireBlast: "ระเบิดไฟ", passive: "ติดตัว", powerRune: "รูนพลัง", chestSense: "สัมผัสหีบ", noShip: "ไม่มีการส่งของที่รออยู่", refreshMarket: "รีเฟรชตลาด", instantSell: "ขายทันที", buy: "ซื้อ" },
  vi: { hunter: "Thợ săn", weapon: "Vũ khí", power: "Sức mạnh", fireBlast: "Bùng nổ lửa", passive: "Nội tại", powerRune: "Rune sức mạnh", chestSense: "Cảm nhận rương", noShip: "Không có chuyến hàng chờ", refreshMarket: "Làm mới chợ", instantSell: "Bán ngay", buy: "Mua" },
};

const expandedClassGameplayLocales: Record<string, ExpandedClassGameplay> = {
  fr: { knight: "Chevalier", ranger: "Rôdeur", sorcererRole: "Artillerie élémentaire", paladinHeal: "Soin de lumière", druidGrove: "Pacte du bosquet", chainLightning: "Éclair en chaîne" },
  de: { knight: "Ritter", ranger: "Waldläufer", sorcererRole: "Elementarartillerie", paladinHeal: "Lichtheilung", druidGrove: "Hainpakt", chainLightning: "Kettenblitz" },
  es: { knight: "Caballero", ranger: "Explorador", sorcererRole: "Artillería elemental", paladinHeal: "Remiendo de luz", druidGrove: "Pacto del bosque", chainLightning: "Relámpago en cadena" },
  ru: { knight: "Рыцарь", ranger: "Следопыт", sorcererRole: "Стихийная артиллерия", paladinHeal: "Лечение светом", druidGrove: "Пакт рощи", chainLightning: "Цепная молния" },
  uk: { knight: "Лицар", ranger: "Рейнджер", sorcererRole: "Стихійна артилерія", paladinHeal: "Зцілення світлом", druidGrove: "Обітниця гаю", chainLightning: "Ланцюгова блискавка" },
  ja: { knight: "ナイト", ranger: "レンジャー", sorcererRole: "属性砲撃", paladinHeal: "光の癒し", druidGrove: "森の盟約", chainLightning: "チェインライトニング" },
  "zh-CN": { knight: "骑士", ranger: "游侠", sorcererRole: "元素炮击", paladinHeal: "光明治疗", druidGrove: "林地誓约", chainLightning: "连锁闪电" },
  "zh-TW": { knight: "騎士", ranger: "遊俠", sorcererRole: "元素砲擊", paladinHeal: "光明治療", druidGrove: "林地誓約", chainLightning: "連鎖閃電" },
  tr: { knight: "Şövalye", ranger: "Korucu", sorcererRole: "Element topçusu", paladinHeal: "Işık İyileştirmesi", druidGrove: "Koru Paktı", chainLightning: "Zincir Şimşek" },
  "pt-BR": { knight: "Cavaleiro", ranger: "Patrulheiro", sorcererRole: "Artilharia elemental", paladinHeal: "Cura de luz", druidGrove: "Pacto do bosque", chainLightning: "Relâmpago em cadeia" },
  pl: { knight: "Rycerz", ranger: "Strażnik", sorcererRole: "Artyleria żywiołów", paladinHeal: "Leczenie światłem", druidGrove: "Pakt gaju", chainLightning: "Błyskawica łańcuchowa" },
  id: { knight: "Ksatria", ranger: "Penjelajah", sorcererRole: "Artileri elemen", paladinHeal: "Pulih Cahaya", druidGrove: "Pakta Rimba", chainLightning: "Petir Berantai" },
  th: { knight: "อัศวิน", ranger: "เรนเจอร์", sorcererRole: "ปืนใหญ่องค์ประกอบ", paladinHeal: "แสงเยียวยา", druidGrove: "พันธสัญญาป่า", chainLightning: "สายฟ้าลูกโซ่" },
  vi: { knight: "Hiệp sĩ", ranger: "Tuần thủ", sorcererRole: "Pháo kích nguyên tố", paladinHeal: "Ánh sáng hồi phục", druidGrove: "Khế ước rừng", chainLightning: "Sét dây chuyền" },
};

describe("gameplay localization", () => {
  it("renders core combat nouns in English without changing ids", () => {
    expect(classLabel("archer", "en")).toBe("Hunter");
    expect(classLabel("druid", "en")).toBe("Druid");
    expect(classRole("paladin", "en")).toBe("Guard / Sanctuary");
    expect(slotLabel("weapon", "en")).toBe("Weapon");
    expect(statLabel("critChance", "en")).toBe("Crit");
    expect(skillLabel({ id: "rogue_backstab", name: "처형", cls: "rogue", cooldownMs: 1, power: 1, aoe: 0, kind: "damage" }, "en")).toBe("Execute");
    expect(skillLabel({ id: "sorcerer_chain", name: "연쇄 번개", cls: "sorcerer", cooldownMs: 1, power: 1, aoe: 1, kind: "aoe" }, "en")).toBe("Chain Lightning");
  });

  it("renders generated item names from template data", () => {
    const item = baseItem({
      templateId: "Rare-frost-sword",
      name: "맹공 서리 검",
      affixes: [{ id: "power", name: "맹공", stat: "power", value: 4 }],
    });
    expect(itemLabel(item, "en")).toBe("Assault Frost Sword");
    expect(itemLabel(item, "ko")).toBe("맹공 서리 검");
  });

  it("falls back by translating known saved tokens", () => {
    const item = baseItem({ templateId: undefined, name: "시장 어픽스 검" });
    expect(itemLabel(item, "en")).toBe("Market Affix Sword");
  });

  it("localizes reward feed title and item detail", () => {
    const entry = { title: "보스 상자", detail: "Rare · 맹공 서리 검", itemName: "맹공 서리 검", rarity: "Rare" as const };
    expect(rewardTitle(entry.title, "en")).toBe("Boss Chest");
    expect(rewardDetail(entry, "en")).toBe("Rare · Assault Frost Sword");
  });

  it("overrides mixed-language achievement bodies", () => {
    const def = { id: "fast-stage-10s", title: "In the Blink of an Eye", text: "10초 이내 스테이지 클리어", check: () => true } satisfies AchievementDef;
    expect(achievementBody(def, "en")).toBe("Clear a stage within 10 seconds.");
  });

  it("localizes deep panel operation labels", () => {
    expect(phrase("룬 포인트", "en")).toBe("Rune Points");
    expect(phrase("재료", "en")).toBe("Materials");
    expect(phrase("연금", "en")).toBe("Alchemy");
    expect(phrase("선적 대기 없음", "en")).toBe("No pending shipments");
    expect(phrase("누적 통계", "en")).toBe("Lifetime Stats");
    expect(phrase("무효 장비", "en")).toBe("Invalid gear");
    expect(phrase("공격 룬", "en")).toBe("Power Rune");
    expect(phrase("각성", "en")).toBe("Awaken");
    expect(phrase("성장", "en")).toBe("Growth");
    expect(phrase("획득 등급", "en")).toBe("rarities obtained");
    expect(phrase("수요 선적", "en")).toBe("Demand Shipping");
    expect(phrase("수요 일괄선적", "en")).toBe("Ship Demand Batch");
    expect(phrase("자동선적", "en")).toBe("Auto Ship");
  });

  it("localizes pet, boss, combat, and migration strings", () => {
    expect(phrase("박쥐 펫", "en")).toBe("Bat Pet");
    expect(phrase("검 펫 · 지원자 팩", "en")).toBe("Sword Pet · Supporter Pack");
    expect(phrase("T1 A1-1 새벽 파쇄자", "en")).toBe("T1 A1-1 Dawn Crusher");
    expect(phrase("화염폭발!", "en")).toBe("Fire Blast!");
    expect(phrase("파쇄 충격!", "en")).toBe("Crushing Impact!");
    expect(phrase("보유 상자 이전", "en")).toBe("Held Chests Migrated");
    expect(goalText("드랍 파쇄 무기", "en")).toBe("Drop Crusher Weapons");
    expect(goalText("새벽 폐허 · T1 A1-1 6/10 · 드랍 파쇄 무기", "en")).toBe("Dawn Ruins · T1 A1-1 6/10 · Drop Crusher Weapons");
    expect(goalText("보스 보정 5/6", "en")).toBe("Boss pity 5/6");
  });

  it("localizes mailbox titles without Korean suffix leftovers", () => {
    expect(goalText("거래소 구매품", "en")).toBe("Market Purchase Item");
  });

  it("localizes item origin lines without Korean leftovers", () => {
    const text = goalText("출처 · 거래소 · 에메랄드 수풀 · T1 A1-3 · 폭격 무기", "en");

    expect(text).toBe("Origin · Market · Emerald Forest · T1 A1-3 · Bombardier Weapons");
    expect(/[가-힣]/.test(text)).toBe(false);
  });

  it("localizes core gameplay labels beyond English fallback", () => {
    for (const [locale, expected] of Object.entries(coreGameplayLocales)) {
      expect(goalText("다음 보스", locale as Locale)).toBe(expected.boss);
      expect(goalText("보스 진행", locale as Locale)).toBe(expected.bossProgress);
      expect(goalText("다음 장비", locale as Locale)).toBe(expected.nextGear);
      expect(goalText("획득", locale as Locale)).toBe(expected.obtained);
      expect(goalText("보유 상자 이전", locale as Locale)).toBe(expected.heldMail);
      expect(goalText("상자", locale as Locale)).toBe(expected.chest);
      expect(goalText("수령", locale as Locale)).toBe(expected.claimed);
      expect(goalText("확인", locale as Locale)).toBe(expected.checked);
      expect(goalText("즉시 가능", locale as Locale)).toBe(expected.ready);
      expect(goalText("수신", locale as Locale)).toBe(expected.receive);
      expect(goalText("받기", locale as Locale)).toBe(expected.claim);
      expect(rewardTitle("상자 우편 수령", locale as Locale)).toBe(expected.chestMail);
      expect(rewardDetail({ title: "상자 우편 수령", detail: "상자 4개 · N2/B1/A1" }, locale as Locale)).toBe(`${expected.chest} 4 · N2/B1/A1`);
      expect(phrase("정리 안내", locale as Locale)).toBe(expected.cleanup);
      expect(phrase("무효 장비", locale as Locale)).toBe(expected.invalidGear);
      expect(phrase("개 정리", locale as Locale)).toBe(expected.cleaned);
      expect(phrase("장비", locale as Locale)).toBe(expected.gear);
      expect(phrase("우편", locale as Locale)).toBe(expected.mail);
      expect(phrase("거래", locale as Locale)).toBe(expected.trade);
      expect(phrase("보관", locale as Locale)).toBe(expected.stash);
    }
  });

  it("localizes detailed skill, rune, item, and market labels beyond English fallback", () => {
    const skill = { id: "mage_fire_blast", name: "화염폭발", cls: "mage", cooldownMs: 1, power: 1, aoe: 1, kind: "aoe" } as const;
    for (const [locale, expected] of Object.entries(detailGameplayLocales)) {
      expect(classLabel("archer", locale as Locale)).toBe(expected.hunter);
      expect(slotLabel("weapon", locale as Locale)).toBe(expected.weapon);
      expect(statLabel("power", locale as Locale)).toBe(expected.power);
      expect(skillLabel(skill, locale as Locale)).toBe(expected.fireBlast);
      expect(textLabel("passive", locale as Locale)).toBe(expected.passive);
      expect(phrase("공격 룬", locale as Locale)).toBe(expected.powerRune);
      expect(phrase("상자 감지", locale as Locale)).toBe(expected.chestSense);
      expect(phrase("선적 대기 없음", locale as Locale)).toBe(expected.noShip);
      expect(phrase("거래소 갱신 필요", locale as Locale)).toBe(expected.refreshMarket);
      expect(goalText("즉시판매", locale as Locale)).toBe(expected.instantSell);
      expect(goalText("구매", locale as Locale)).toBe(expected.buy);
    }
  });

  it("localizes expanded combat roles and new class skills", () => {
    const paladinHeal = { id: "paladin_heal", name: "빛의 회복", cls: "paladin", cooldownMs: 1, power: 1, aoe: 1, kind: "heal" } as const;
    const druidGrove = { id: "druid_grove", name: "숲의 맹약", cls: "druid", cooldownMs: 0, power: 0, aoe: 0, kind: "buff", passive: true } as const;
    const chain = { id: "sorcerer_chain", name: "연쇄 번개", cls: "sorcerer", cooldownMs: 1, power: 1, aoe: 1, kind: "aoe" } as const;
    for (const [locale, expected] of Object.entries(expandedClassGameplayLocales)) {
      expect(classLabel("knight", locale as Locale)).toBe(expected.knight);
      expect(classLabel("ranger", locale as Locale)).toBe(expected.ranger);
      expect(classRole("sorcerer", locale as Locale)).toBe(expected.sorcererRole);
      expect(skillLabel(paladinHeal, locale as Locale)).toBe(expected.paladinHeal);
      expect(skillLabel(druidGrove, locale as Locale)).toBe(expected.druidGrove);
      expect(skillLabel(chain, locale as Locale)).toBe(expected.chainLightning);
    }
  });

  it("localizes French first-run panel lexicon instead of English fallback", () => {
    const passive = { id: "mage_intellect", name: "지혜", cls: "mage", cooldownMs: 0, power: 0, aoe: 0, kind: "buff", passive: true } as const;
    expect(classLabel("mage", "fr")).toBe("Magicien");
    expect(classLabel("warrior", "fr")).toBe("Guerrier");
    expect(classRole("mage", "fr")).toBe("Explosion de zone");
    expect(skillLabel({ ...passive, id: "warrior_slam", name: "강타", cls: "warrior", passive: false, kind: "damage" }, "fr")).toBe("Heurt");
    expect(skillLabel(passive, "fr")).toBe("Sagesse");
    expect(skillKindLabel(passive, "fr")).toBe("Passif");
    expect(phrase("생명 룬", "fr")).toBe("Rune de vitalité");
    expect(statLabel("attackSpeed", "fr")).toBe("Vitesse d'attaque");
    expect(slotLabel("accessory", "fr")).toBe("Accessoire");
    expect(textLabel("noAffixes", "fr")).toBe("Aucun affixe");
    expect(goalText("판매", "fr")).toBe("Vendre");
    expect(goalText("갱신", "fr")).toBe("Actualiser");
  });
});

function baseItem(overrides: Partial<Item> = {}): Item {
  return {
    id: "item-localize",
    templateId: "Common-iron-sword",
    name: "Common 철제 검",
    slot: "weapon",
    type: "sword",
    rarity: "Common",
    level: 1,
    power: 1,
    stats: { power: 1 },
    affixes: [],
    ...overrides,
  };
}
