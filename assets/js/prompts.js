/* سازندهٔ پرامپت برای Hark و Manus — بدون راز، بدون ادعای دسترسی تأییدنشده */
(function (global) {
  "use strict";
  const CCC = (global.CCC = global.CCC || {});
  const E = CCC.engine;

  const MODES = {
    research: { fa: "فقط تحقیق", rule: "RESEARCH ONLY — هیچ تغییری در هیچ حساب یا فایلی اعمال نکن. فقط یافته و منبع بده." },
    recommend: { fa: "آماده‌سازی و پیشنهاد", rule: "PREPARE AND RECOMMEND — فایل پیشنهاد و برنامه بساز، اما هیچ اکشن بیرونی (انتشار/ارسال/ویرایش) انجام نده." },
    execute: { fa: "اجرا با تأیید", rule: "EXECUTE WITH APPROVAL — قبل از هر اکشن برگشت‌ناپذیر، لیست دقیق اقدام و تأیید صریح انسانی بگیر. بدون تأیید هیچ اقدامی نکن." },
  };

  const TASKS = {
    competitor_research: { fa: "تحقیق کانال‌های رقیب", out: "فهرست ۱۰ کانال با اندازه، فرمت، فرمت‌های موفق و شاهد عمومی؛ نه حدس دربارهٔ CTR یا درآمد آن‌ها" },
    niche_opportunities: { fa: "کشف فرصت‌های نوظهور در نیچ", out: "۵ فرصت با شاهد، شکاف محتوایی و ریسک" },
    monthly_strategy: { fa: "ساخت استراتژی محتوای ماهانه", out: "برنامهٔ ۴ هفته‌ای با فرمت، هدف هر ویدیو، KPI قابل سنجش" },
    scripts: { fa: "نوشتن اسکریپت ویدیو", out: "اسکریپت صحنه‌به‌صحنه با قلاب ۱۵ ثانیه و CTA" },
    seo: { fa: "بهبود سئوی ویدیو", out: "۳ تیتر جایگزین، توضیح، تگ‌های مرتبط و دلیل هر انتخاب" },
    performance: { fa: "تحلیل عملکرد اخیر", out: "تحلیل داده‌های ارائه‌شده + فرضیه‌های قابل آزمون" },
    thumbnails: { fa: "ایدهٔ تامبنیل", out: "۳ مفهوم بصری با توضیح کنتراست، متن و ریسک کلیک‌فریب" },
    calendar: { fa: "ساخت تقویم انتشار", out: "تقویم واقع‌بینانه بر پایهٔ ظرفیت اعلام‌شده" },
    collab: { fa: "یافتن هدف همکاری", out: "فهرست کاندید با دلیل تناسب و پیش‌نویس پیام شخصی" },
    underperformers: { fa: "بهبود ویدیوهای ضعیف", out: "تحلیل ۳ ویدیو و اقدام مشخص برای هرکدام" },
    report: { fa: "گزارش کانال", out: "گزارش مدیریتی یک‌صفحه‌ای با اعداد و منبع هر عدد" },
    monetization: { fa: "استراتژی درآمد", out: "مسیرهای قانونی درآمد با پیش‌نیاز، ریسک و گام بعدی" },
  };

  function channelBrief(ch, state) {
    const mo = E.monetization(ch, state.profile);
    return [
      "- برند: " + ch.brand,
      "- لینک: " + ch.url,
      "- شناسهٔ کانال: " + (ch.channelId || "نامشخص"),
      "- نیچ: " + ch.niche,
      "- زبان/مخاطب: " + ch.lang,
      "- هدف: " + ch.goal,
      "- وضعیت قفل: " + (ch.locked ? "قفل — فقط خواندن و پیشنهاد متنی" : "آزاد (اما هیچ اکشن بدون تأیید)"),
      "- سابسکرایبر: " + E.fmt(ch.metrics.subs) + " | بازدید ۲۸ روز: " + E.fmt(ch.metrics.views28) + " | ساعت ۳۶۵ روز: " + E.fmt(ch.metrics.hours365) + " | شورتس ۹۰ روز: " + E.fmt(ch.metrics.shorts90),
      "- آستانهٔ مالی: early=" + (mo.early.eligible ? "رسیده" : "نرسیده") + " / full=" + (mo.full.eligible ? "رسیده" : "نرسیده") + " / کشور در فهرست YPP: " + (mo.country.yppListed === false ? "خیر" : mo.country.yppListed === true ? "بله" : "نامشخص"),
      "- منبع داده: " + (state.mode === "demo" ? "نمایشی (عدد ساختگی) — برای تصمیم واقعی استفاده نکن" : "متصل/واردشده"),
    ].join("\n");
  }

  function build(opts) {
    const { state, channelId, taskKey, modeKey, tool, extra } = opts;
    const ch = state.channels.find((c) => c.id === channelId) || state.channels[0];
    const task = TASKS[taskKey] || TASKS.report;
    const mode = MODES[modeKey] || MODES.research;
    const locked = !!ch.locked;
    const effMode = locked && modeKey === "execute" ? "research" : modeKey;
    const effRule = MODES[effMode].rule;
    const today = new Date().toISOString().slice(0, 10);
    const header =
      "### ROLE\n" +
      "You are a YouTube growth analyst and content operator working for a single creator. " +
      "You never invent analytics, never claim access to private data you do not have, and never claim platform capabilities that are not verified.\n\n" +
      "### OBJECTIVE\n" +
      task.fa + " برای کانال «" + ch.brand + "» با خروجی: " + task.out + ".\n\n" +
      "### CHANNEL CONTEXT\n" + channelBrief(ch, state) + "\n\n" +
      "### MODE\n" + effRule + "\n" +
      "اگر ابزار یا دسترسی لازم را نداری، صریح بگو و کار جایگزین قابل انجام با داده‌های موجود را انجام بده.\n";

    const hark =
      header +
      "\n### HARK EXECUTION PLAN\n" +
      "1. ورودی‌ها را فهرست کن (لینک کانال، بازهٔ زمانی، زبان). هر ورودی غایب را «ناموجود» علامت بزن.\n" +
      "2. فقط از صفحات عمومی و منابع قابل استناد استفاده کن؛ برای هر ادعا URL و تاریخ بده.\n" +
      "3. کار را به گام‌های کوچک بشکن و بعد از هر گام یک بررسی صحت انجام بده (آیا عدد با منبعش می‌خواند؟).\n" +
      "4. هیچ داده‌ای دربارهٔ CTR، ریتنشن، درآمد یا مخاطب کانال‌های دیگر نساز؛ این‌ها عمومی نیستند.\n" +
      "5. خروجی نهایی را در سه بخش بده: یافته‌ها، توصیه‌ها (با اولویت/اطمینان/شاهد)، قدم بعدی.\n" +
      "6. در پایان یک checklist بده که هر آیتم آن قابل تأیید باشد.\n" +
      "\n### CONSTRAINTS\n" +
      "- هیچ رمز، توکن یا کلید API در خروجی نگذار.\n- هیچ اقدام انتشار/حذف/تغییر متادیتا انجام نده.\n" +
      (locked ? "- این کانال قفل است: حتی پیشنهاد اجرایی هم نباید به «اعمال تغییر» منتهی شود.\n" : "") +
      "\n### OUTPUT FORMAT\nMarkdown، جدول‌های کوتاه، هر عدد با منبع و تاریخ.\n" +
      (extra ? "\n### EXTRA INSTRUCTION\n" + extra + "\n" : "");

    const manus =
      header +
      "\n### MANUS PROJECT BRIEF\n" +
      "هدف: " + task.fa + " برای «" + ch.brand + "».\n" +
      "بازهٔ کاری: " + today + " به بعد.\n" +
      "ورودی‌های موجود: فایل‌های پروژهٔ Creator Command Center (داده‌های صادرشده) + لینک‌های عمومی کانال.\n" +
      "\n### WORKFLOW\n" +
      "1. یک پوشهٔ کاری به نام `research/" + ch.id + "` بساز.\n" +
      "2. `sources.md` بساز: هر منبع با URL، تاریخ انتشار، تاریخ دسترسی، و اینکه چه چیزی را پشتیبانی می‌کند.\n" +
      "3. `findings.md` بساز: فقط یافته‌های قابل استناد؛ فرضیه‌ها با برچسب HYPOTHESIS جدا شوند.\n" +
      "4. `recommendations.md` بساز: هر توصیه شامل اقدام دقیق، شاهد، اثر انتظاری، سختی، معیار سنجش، تاریخ بازبینی.\n" +
      "5. `next-actions.md` بساز: حداکثر ۵ اقدام، هر کدام با مالک و مهلت.\n" +
      (locked ? "6. `LOCKED_CHANNEL.md` بساز و در آن بنویس هیچ عملیات نوشتنی روی این کانال مجاز نیست.\n" : "") +
      "\n### VALIDATION\n- هر عدد در findings باید در sources.md منبع داشته باشد؛ عدد بی‌منبع را حذف کن.\n" +
      "- هیچ آمار خصوصی کانال دیگران را ادعا نکن.\n- اگر داده کافی نیست، «داده ناکافی» بنویس و پیش‌بینی نساز.\n" +
      "\n### FINAL DELIVERABLES\nفایل‌های بالا + خلاصهٔ ۱۰ خطی برای انسان.\n" +
      (extra ? "\n### EXTRA INSTRUCTION\n" + extra + "\n" : "");

    return {
      text: tool === "manus" ? manus : hark,
      tool, locked, mode: effMode, modeDowngraded: locked && modeKey === "execute",
      channel: ch.brand, task: task.fa,
    };
  }

  CCC.prompts = { MODES, TASKS, build, channelBrief };
})(window);
