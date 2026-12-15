import { createClient } from "npm:@supabase/supabase-js@2";

const env = (key: string) => Deno.env.get(key);
const GM_EMAILS = new Set([
  "mddudin@mail.ru",
  "mddudin@yandex.ru",
  "alexanderpin4eg@mail.ru",
]);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

let buttonsReady = false;
Deno.serve(async (req: Request) => {
  const token = env("RAVEN_BOT_TOKEN");
  const secret = env("RAVEN_WEBHOOK_SECRET");
  const url = env("SUPABASE_URL");
  const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
  const reply = (status: number) => new Response(null, { status });

  if (req.method !== "POST") return reply(405);
  if (!token || !secret || !url || !serviceKey || !/^[-_a-zA-Z0-9]{32,128}$/.test(secret)) {
    return reply(503);
  }

  async function telegram(method: string, body: Record<string, unknown>) {
    const response = await fetch("https://api.telegram.org/bot" + token + "/" + method, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await response.json();
    if (!json.ok) throw new Error("Telegram API request failed: " + method);
    return json.result;
  }

  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  async function send(chatId: number, text: string, keyboard?: unknown[][]) {
    await telegram("sendMessage", {
      chat_id: chatId,
      text: text.slice(0, 3900),
      ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
    });
  }

  async function answerCallback(id: string, text = "") {
    await telegram("answerCallbackQuery", { callback_query_id: id, ...(text ? { text } : {}) });
  }

  async function getLinkedAccount(tgId: number) {
    const { data, error } = await db.from("raven_accounts")
      .select("owner_id").eq("telegram_id", tgId).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const { data: userData, error: userError } = await db.auth.admin.getUserById(data.owner_id);
    if (userError || !userData?.user) return null;
    const email = String(userData.user.email || "").toLowerCase();
    return { ownerId: data.owner_id as string, isGm: GM_EMAILS.has(email) };
  }

  async function getCharacters(account: { ownerId: string; isGm: boolean }) {
    let query = db.from("player_characters")
      .select("id,char_name,player_name,data,updated_at")
      .order("char_name").limit(80);
    if (!account.isGm) query = query.eq("user_id", account.ownerId);
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  async function getCharacter(id: string, account: { ownerId: string; isGm: boolean }) {
    if (!UUID_RE.test(id)) return null;
    let query = db.from("player_characters")
      .select("id,char_name,player_name,data,updated_at").eq("id", id);
    if (!account.isGm) query = query.eq("user_id", account.ownerId);
    const { data, error } = await query.maybeSingle();
    if (error) throw error;
    return data;
  }

  const mainKeyboard = (isGm: boolean) => [
    [{ text: isGm ? "👥 Все персонажи" : "⚔️ Мои персонажи", callback_data: "menu:chars" }],
    [{ text: "🔄 Обновить меню", callback_data: "menu:home" }],
  ];

  const esc = (value: unknown) => String(value ?? "").replace(/[<>]/g, "");
  const shortList = (value: unknown, limit = 8): string => {
    if (Array.isArray(value)) {
      return value.slice(0, limit).map((item) => {
        if (typeof item === "string") return "• " + esc(item);
        if (item && typeof item === "object") {
          const obj = item as Record<string, unknown>;
          const name = obj.name || obj.title || obj.label || "Предмет";
          const qty = obj.qty ?? obj.quantity;
          return "• " + esc(name) + (qty != null ? " ×" + esc(qty) : "");
        }
        return "• " + esc(item);
      }).join("\n") || "—";
    }
    return typeof value === "string" && value.trim() ? value.slice(0, 1200) : "—";
  };

  function heroSummary(hero: any) {
    const d = hero.data || {};
    const abilities = d.abilities || {};
    const abilityNames: Record<string, string> = { str: "СИЛ", dex: "ЛОВ", con: "ТЕЛ", int: "ИНТ", wis: "МДР", cha: "ХАР" };
    const stats = Object.entries(abilityNames)
      .map(([key, label]) => label + " " + (abilities as any)[key])
      .filter((line) => !line.endsWith("undefined")).join(" · ");
    return [
      "⚔️ " + esc(hero.char_name),
      (d.subtitle ? esc(d.subtitle) : "Боец Авангарда") + (d.level ? " · Уровень " + esc(d.level) : ""),
      "❤️ ХП: " + esc(d.hpCurrent ?? "—") + " / " + esc(d.hpMax ?? "—") +
        (d.tempHp ? " (врем. " + esc(d.tempHp) + ")" : ""),
      "🛡 КД: " + esc(d.ac ?? "—") + " · Скорость: " + esc(d.speed ?? "—"),
      "✨ ОС: " + esc(d.osWallet ?? 0) + " · Безумие: " + esc(d.madness ?? 0),
      stats ? "📊 " + stats : "",
      d.approvalStatus && d.approvalStatus !== "approved" ? "⏳ Статус: ожидает согласования Мастера" : "",
    ].filter(Boolean).join("\n");
  }

  function heroKeyboard(id: string) {
    return [
      [{ text: "📊 Характеристики", callback_data: "view:" + id + ":stats" }],
      [{ text: "🎒 Инвентарь и снаряжение", callback_data: "view:" + id + ":gear" }],
      [{ text: "🔮 Заклинания и умения", callback_data: "view:" + id + ":magic" }],
      [{ text: "📖 Заметки", callback_data: "view:" + id + ":notes" }],
      [{ text: "↩️ К списку персонажей", callback_data: "menu:chars" }],
      [{ text: "🏠 Главное меню", callback_data: "menu:home" }],
    ];
  }

  async function showCharacters(chatId: number, account: { ownerId: string; isGm: boolean }) {
    const heroes = await getCharacters(account);
    if (!heroes.length) {
      await send(chatId, account.isGm ? "В базе пока нет персонажей." : "У тебя пока нет персонажей в личном кабинете.", mainKeyboard(account.isGm));
      return;
    }
    const rows = heroes.map((hero: any) => [{
      text: (hero.data?.approvalStatus && hero.data.approvalStatus !== "approved" ? "⏳ " : "⚔️ ") + String(hero.char_name).slice(0, 55) +
        (account.isGm && hero.player_name ? " · " + String(hero.player_name).slice(0, 22) : ""),
      callback_data: "hero:" + hero.id,
    }]);
    rows.push([{ text: "🏠 Главное меню", callback_data: "menu:home" }]);
    await send(chatId, account.isGm ? "👥 Персонажи Авангарда. Выбери героя:" : "⚔️ Твои персонажи. Выбери героя:", rows);
  }

  async function showHero(chatId: number, id: string, account: { ownerId: string; isGm: boolean }) {
    const hero = await getCharacter(id, account);
    if (!hero) {
      await send(chatId, "Не нашёл этого персонажа или у тебя нет доступа к нему.", mainKeyboard(account.isGm));
      return;
    }
    await send(chatId, heroSummary(hero), heroKeyboard(hero.id));
  }

  async function showSection(chatId: number, id: string, section: string, account: { ownerId: string; isGm: boolean }) {
    const hero = await getCharacter(id, account);
    if (!hero) {
      await send(chatId, "Персонаж недоступен.", mainKeyboard(account.isGm));
      return;
    }
    const d = hero.data || {};
    let title = "";
    let body = "";
    if (section === "stats") {
      const ab = d.abilities || {};
      title = "📊 Характеристики · " + hero.char_name;
      body = [
        "Уровень: " + esc(d.level ?? "—") + " · Опыт: " + esc(d.xp ?? "—"),
        "СИЛ " + esc(ab.str ?? "—") + " · ЛОВ " + esc(ab.dex ?? "—") + " · ТЕЛ " + esc(ab.con ?? "—"),
        "ИНТ " + esc(ab.int ?? "—") + " · МДР " + esc(ab.wis ?? "—") + " · ХАР " + esc(ab.cha ?? "—"),
        "КД: " + esc(d.ac ?? "—") + " · Скорость: " + esc(d.speed ?? "—"),
        "ХП: " + esc(d.hpCurrent ?? "—") + "/" + esc(d.hpMax ?? "—") + " · Временные ХП: " + esc(d.tempHp ?? 0),
        "Спасброски: " + shortList(d.savesProf),
        "Навыки: " + shortList(d.skillsProf),
        "Состояния: " + shortList(d.conditions),
        "Истощение: " + esc(d.exhaustion ?? 0) + " · Безумие: " + esc(d.madness ?? 0),
        "Травмы: " + shortList(d.traumas),
        "Кошелёк: " + esc(d.osWallet ?? 0) + " ОС",
      ].join("\n");
    } else if (section === "gear") {
      title = "🎒 Инвентарь · " + hero.char_name;
      body = "Снаряжение:\n" + shortList(d.gearItems) + "\n\nИнвентарь:\n" + shortList(d.inventory, 18) +
        "\n\nЭкипировка:\n" + shortList(d.equipment);
    } else if (section === "magic") {
      title = "🔮 Магия и умения · " + hero.char_name;
      body = "Заклинания:\n" + shortList(d.spells, 14) + "\n\nОсобенности:\n" + shortList(d.features, 14) +
        "\n\nСпособности:\n" + shortList(d.customFeatures, 10);
    } else if (section === "notes") {
      title = "📖 Записи · " + hero.char_name;
      body = shortList(d.notes, 1) + "\n\n" + shortList(d.notesData, 10);
    } else {
      await showHero(chatId, id, account);
      return;
    }
    await send(chatId, title + "\n\n" + body, [
      [{ text: "↩️ К карточке героя", callback_data: "hero:" + id }],
      [{ text: "👥 К списку", callback_data: "menu:chars" }],
    ]);
  }

  try {
    if (req.headers.get("x-raven-setup") === secret) {
      const bot = await telegram("getMe", {}) as any;
      if (String(bot.username).toLowerCase() !== "avangardravenbot") return reply(409);
      await telegram("setWebhook", {
        url: url + "/functions/v1/avangard-raven",
        secret_token: secret,
        allowed_updates: ["message", "callback_query"],
      });
      return Response.json({ configured: true });
    }
    if (req.headers.get("x-telegram-bot-api-secret-token") !== secret) return reply(403);

    const update = await req.json();
    const callback = update.callback_query;
    const message = update.message || callback?.message;
    const from = callback?.from || update.message?.from;
    if (!message || message.chat?.type !== "private" || !from?.id || message.chat.id !== from.id) return reply(200);
    const tgId = Number(from.id);
    const chatId = Number(message.chat.id);

    if (!callback && !buttonsReady) {
      const info = await telegram("getWebhookInfo", {});
      const endpoint = url + "/functions/v1/avangard-raven";
      if (info.url === endpoint) {
        if (info.allowed_updates?.length && !info.allowed_updates.includes("callback_query")) {
          await telegram("setWebhook", {
            url: endpoint, secret_token: secret,
            allowed_updates: [...info.allowed_updates, "callback_query"],
          });
        }
        buttonsReady = true;
      }
    }
    if (callback) {
      await answerCallback(callback.id);
      const account = await getLinkedAccount(tgId);
      if (!account) {
        await send(chatId, "Сначала привяжи Telegram в личном кабинете Авангарда.", [[{ text: "🔗 Открыть сайт", url: "https://втораяэкспедиция.рф/" }]]);
        return reply(200);
      }
      const action = String(callback.data || "");
      if (action === "menu:home") {
        await send(chatId, account.isGm ? "🐦‍⬛ Ворон Авангарда · мастерский доступ" : "🐦‍⬛ Ворон Авангарда · личный кабинет", mainKeyboard(account.isGm));
      } else if (action === "menu:chars") {
        await showCharacters(chatId, account);
      } else if (action.startsWith("hero:")) {
        await showHero(chatId, action.slice(5), account);
      } else if (action.startsWith("view:")) {
        const [, id, section] = action.split(":");
        await showSection(chatId, id, section, account);
      } else {
        await send(chatId, "Неизвестная команда. Открой главное меню.", mainKeyboard(account.isGm));
      }
      return reply(200);
    }

    const text = String(update.message?.text || "").trim();
    const [command, startToken] = text.split(/\s+/);
    if (command === "/start" && startToken) {
      if (!UUID_RE.test(startToken)) {
        await send(chatId, "Ссылка привязки некорректна.");
        return reply(200);
      }
      const { data, error } = await db.rpc("raven_claim", { t: startToken, tg: tgId });
      if (error) throw error;
      if (!data) {
        await send(chatId, "Ссылка истекла, уже использована или аккаунт уже связан. Создай новую ссылку в кабинете.");
        return reply(200);
      }
    }

    const account = await getLinkedAccount(tgId);
    if (!account) {
      await send(chatId, "Ворон Авангарда на связи. Для доступа привяжи Telegram в личном кабинете сайта.", [
        [{ text: "🔗 Открыть Авангард", url: "https://втораяэкспедиция.рф/" }],
      ]);
      return reply(200);
    }
    if (command === "/start" || command === "/menu" || text === "Меню") {
      await send(chatId, account.isGm ? "🐦‍⬛ Ворон Авангарда · мастерский доступ" : "🐦‍⬛ Ворон Авангарда · личный кабинет", mainKeyboard(account.isGm));
    } else if (text === "Мои персонажи" || text === "Все персонажи") {
      await showCharacters(chatId, account);
    } else {
      await send(chatId, "Выбери действие в меню Ворона.", mainKeyboard(account.isGm));
    }
    return reply(200);
  } catch (error) {
    console.error("avangard-raven update failed");
    return reply(500);
  }
});
