/* اتصال رابط به وضعیت، مسیریابی و کنش‌ها */
(function (global) {
  "use strict";
  const CCC = global.CCC, E = CCC.engine, D = CCC.data;

  let state = D.load();
  state.profile = state.profile || {}; state.api = state.api || {}; state.api.niche = state.api.niche || {};
  if (!state.profile.theme) state.profile.theme = "simple";
  const ui = { sch: "pianova", period: 28, metric: "views", vtype: "all", compCat: "all", ideaCh: "pianova", growthCh: "pianova", prompt: { tool: "hark", taskKey: "competitor_research", modeKey: "research", channelId: "pianova" } };
  const view = document.getElementById("view");

  const toast = (msg) => {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), 2600);
  };

  function route() {
    const r = (location.hash || "#overview").slice(1);
    if (state.profile.theme !== "pro") return ["growth", "competitors", "settings", "viral", "monthly", "trend"].includes(r) ? r : "overview";
    return ["overview", "channels", "analytics", "competitors", "content-lab", "growth", "monetization", "network", "calendar", "ai-studio", "reports", "settings", "viral", "monthly", "trend"].includes(r) ? r : "overview";
  }
  function paint() {
    const r = route();
    document.querySelectorAll(".sidenav a").forEach((a) => a.classList.toggle("on", a.dataset.nav === r));
    view.innerHTML = CCC.ui.render(state, r, ui);
    const simple = state.profile.theme !== "pro";
    document.body.classList.toggle("t-simple", simple);
    const nReal = state.channels.filter((c) => c.reliability && c.reliability.public === "api").length;
    document.getElementById("modeBadge").className = "badge " + (nReal ? "badge-live" : "badge-demo");
    document.getElementById("modeBadge").textContent = nReal ? "داده واقعی: " + nReal + " از " + state.channels.length : "داده نمایشی";
    const tb = document.getElementById("themeBtn"); if (tb) tb.textContent = simple ? "تم پیشرفته" : "تم ساده";
    document.getElementById("updatedAt").textContent = "آخرین به‌روزرسانی: " + E.dateFa(state.api.lastSync || state.createdAt);
    window.scrollTo({ top: 0, behavior: "auto" });
  }
  function commit(msg) {
    D.save(state);
    paint();
    if (msg) toast(msg);
  }
  function go(hash) { location.hash = hash; }
  function isLocked(id) { const c = state.channels.find((x) => x.id === id); return !!(c && c.locked); }

  function copyText(text, okMsg) {
    const done = () => toast(okMsg || "کپی شد");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallback());
    } else fallback();
    function fallback() {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast("کپی نشد؛ متن را دستی انتخاب کن"); }
      ta.remove();
    }
  }
  function download(name, text, type) {
    const blob = new Blob([text], { type: type || "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  function setStatus(msg) {
    state.api.lastStatus = msg;
    D.save(state);
    const el = document.getElementById("apiStatus");
    if (el) el.textContent = msg;
  }
  let busy = false;
  async function runApi(kind) {
    if (busy) return;
    busy = true;
    try {
      if (kind === "test-key") {
        setStatus("در حال آزمایش کلید…");
        const r = await CCC.api.testKey(state.api.dataApiKey, { state });
        setStatus(r.found ? "کلید معتبر است و YouTube Data API پاسخ داد." : "کلید معتبر است، اما کانال آزمایشی پیدا نشد.");
      } else if (kind === "sync-all") {
        const out = [];
        for (const ch of state.channels) {
          setStatus("در حال خواندن " + ch.brand + "…");
          try { const r = await CCC.api.syncChannel(state, ch); out.push(ch.brand + ": " + (r.subs == null ? "مشترک پنهان" : r.subs) + " مشترک، " + r.videos + " ویدیو"); }
          catch (e) { out.push(ch.brand + ": ✗ " + e.message); if (e.code === "invalid_key" || e.code === "quota" || e.code === "no_key" || e.code === "api_disabled") break; }
        }
        CCC.hist.snap(state);
        try { const w = await CCC.hist.workerSync(state); if (w.merged) out.push("تاریخچهٔ Worker: " + w.merged + " نقطه"); CCC.hist.snap(state); } catch (e) {}
        setStatus(out.join(" | "));
        commit("همگام‌سازی تمام شد");
      } else if (kind === "discover") {
        const ch = state.channels.find((c) => c.id === ui.sch) || state.channels[0];
        const q = (document.getElementById("nicheQ") || {}).value || CCC.simple.niceQuery(state, ch);
        if (!confirm("جست‌وجوی رقبا (شامل رقبای نوظهور) حدود ۲۱۰ واحد از سهمیهٔ روزانه (۱۰٬۰۰۰) مصرف می‌کند. ادامه؟")) { busy = false; return; }
        setStatus("در حال جست‌وجو و سنجش کانال‌ها…");
        const r = await CCC.api.discoverCompetitors(state, ch, q);
        setStatus(r.picked.length ? r.found + " کانال پیدا شد؛ " + r.picked.length + " مورد برتر انتخاب شد." : "کانال مناسبی پیدا نشد؛ عبارت دیگری امتحان کن.");
        commit();
      } else if (kind === "viral-run" || kind === "plan-research") {
        const ch = state.channels.find((c) => c.id === ui.sch) || state.channels[0];
        const q = (document.getElementById("viralQ") || {}).value || CCC.simple.niceQuery(state, ch);
        setStatus("در حال خواندن ترندهای ۱۴ روز اخیر…");
        state.trends[ch.id] = await CCC.api.trendingForNiche(state, ch, q);
        let extra = "";
        try { const n = await CCC.api.refreshPending(state); if (n) extra = " · " + n + " رقیب دستی تکمیل شد"; } catch (e) {}
        setStatus(state.trends[ch.id].items.length ? state.trends[ch.id].items.length + " ویدیوی ترند پیدا شد" + extra : "ترندی پیدا نشد؛ عبارت دیگری امتحان کن.");
        commit();
      } else if (kind === "viral-ai" || kind === "plan-ai") {
        const ch = state.channels.find((c) => c.id === ui.sch) || state.channels[0];
        setStatus("در حال پرسیدن از Gemini…");
        if (kind === "viral-ai") {
          const r = await CCC.ai.ask(state, CCC.ai.viralPrompt(state, ch), { json: true });
          state.trends[ch.id].ai = { ideas: (r.ideas || []).slice(0, 5), at: new Date().toISOString() };
        } else {
          const pl = CCC.plan.monthly(state, ch, CCC.simple.goalOf(state, ch));
          state.plans[ch.id] = { text: await CCC.ai.ask(state, CCC.ai.monthlyPrompt(state, ch, pl)), at: new Date().toISOString() };
        }
        setStatus("پاسخ Gemini دریافت شد.");
        commit();
      } else if (kind === "connect-google") {
        setStatus("در حال باز کردن ورود Google…");
        const t = await CCC.api.requestToken(state.api.clientId);
        state.api.oauth = { token: t.token, exp: t.exp }; D.setSecret("oauth", state.api.oauth);
        const r = await CCC.api.ownerSync(state, t.token);
        setStatus("آمار خصوصی «" + r.channel + "» خوانده شد: بازدید ۲۸ روز " + r.views28 + (r.hours365 != null ? "، ساعت ۳۶۵ روز " + r.hours365 : ""));
        commit();
      } else if (kind === "test-worker") {
        const r = await CCC.api.workerFetch(state, "/api/session");
        setStatus("Worker پاسخ داد؛ کلید/Client ثبت‌شده: " + (r.configured.ytKey ? "کلید YouTube بله" : "کلید YouTube خیر") + "، " + (r.configured.client ? "Client بله" : "Client خیر") + "؛ Google " + (r.connected ? "وصل است (تمدید دائمی فعال)." : "هنوز وصل نیست."));
      } else if (kind === "worker-token") {
        setStatus("در حال گرفتن توکن تازه از Worker…");
        const t = await CCC.api.workerToken(state);
        state.api.oauth = { token: t.token, exp: t.exp }; D.setSecret("oauth", state.api.oauth);
        const r = await CCC.api.ownerSync(state, t.token);
        setStatus("آمار خصوصی «" + r.channel + "» از طریق Worker خوانده شد: بازدید ۲۸ روز " + r.views28);
        commit();
      }
    } catch (e) {
      setStatus("✗ " + (e.message || "خطا"));
    } finally { busy = false; D.save(state); }
  }

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-action]");
    if (!el) return;
    const a = el.dataset.action, v = el.dataset.val;

    if (a === "go-channel") {
      ui.ch = v; location.hash = "#analytics"; if (route() === "analytics") paint();
    } else if (a === "go-analytics") { ui.ch = v; go("analytics"); }
    else if (a === "go-content") { ui.ideaCh = v; go("content-lab"); }
    else if (a === "set-period") { ui.period = Number(v); paint(); }
    else if (a === "set-metric") { ui.metric = v; paint(); }
    else if (a === "set-vtype") { ui.vtype = v; paint(); }
    else if (a === "set-compcat") { ui.compCat = v; paint(); }
    else if (a === "set-trend-metric") { ui.trendMetric = v; paint(); }
    else if (a === "remove-channel") {
      const c = state.channels.find((x) => x.id === v);
      if (c && confirm("کانال «" + c.brand + "» از فهرست حذف شود؟ (فقط از این برنامه؛ کانال یوتیوب دست نمی‌خورد)")) { if (CCC.api.removeChannel(state, v)) { if (ui.sch === v) ui.sch = "pianova"; if (ui.trendCh === v) ui.trendCh = "pianova"; commit("کانال حذف شد"); } else toast("این کانال قابل حذف نیست"); }
    }
    else if (a === "open-settings") { go("settings"); }
    else if (a === "simple-ch") { ui.sch = v; paint(); }
    else if (a === "toggle-theme") { state.profile.theme = state.profile.theme === "pro" ? "simple" : "pro"; commit(state.profile.theme === "pro" ? "تم پیشرفته" : "تم ساده"); }
    else if (a === "viral-run" || a === "plan-research" || a === "viral-ai" || a === "plan-ai") { ui.sch = v || ui.sch; runApi(a); }
    else if (a === "viral-prompt" || a === "plan-prompt") {
      const ch = state.channels.find((c) => c.id === v) || state.channels[0];
      copyText(a === "viral-prompt" ? CCC.ai.viralPrompt(state, ch) : CCC.ai.monthlyPrompt(state, ch, CCC.plan.monthly(state, ch, CCC.simple.goalOf(state, ch))), "پرامپت کپی شد؛ در هر هوش مصنوعی بچسبان");
    }
    else if (a === "plan-copy") { const ch = state.channels.find((c) => c.id === v) || state.channels[0]; copyText(CCC.simple.planMd(CCC.plan.monthly(state, ch, CCC.simple.goalOf(state, ch)), ch), "برنامه کپی شد"); }
    else if (a === "plan-tasks") {
      const ch = state.channels.find((c) => c.id === v) || state.channels[0];
      const n = CCC.plan.toTasks(state, ch, CCC.plan.monthly(state, ch, CCC.simple.goalOf(state, ch)));
      state.audit.push({ at: new Date().toISOString(), action: "plan-to-tasks", channel: ch.id, n }); commit(n + " ایده به تقویم اضافه شد");
    }
    else if (a === "viral-task") {
      const [cid, i] = v.split(":"); const ch = state.channels.find((c) => c.id === cid), it = ((state.trends[cid] || {}).items || [])[Number(i)];
      if (!ch || !it) return toast("ایده پیدا نشد");
      const x = CCC.plan.personalize(state, ch, it);
      state.tasks.push({ id: "t" + Date.now(), channelId: cid, title: x.draftTitle, status: "IDEA", due: new Date(Date.now() + 864e5).toISOString().slice(0, 10), format: x.format });
      commit("به تقویم اضافه شد");
    }
    else if (a === "discover" || a === "connect-google" || a === "clear-keys") {
      if (a === "worker-connect") { const w = (state.api.workerUrl || "").replace(/\/+$/, ""); if (w && state.api.appToken) window.open(w + "/auth/start?t=" + encodeURIComponent(state.api.appToken), "_blank", "noopener"); else toast("ابتدا آدرس Worker و APP_TOKEN را وارد کن"); }
      else if (a === "worker-setup") { const w = (state.api.workerUrl || "").replace(/\/+$/, ""); if (w) window.open(w + "/setup", "_blank", "noopener"); }
      else if (a === "clear-keys") { state.api.appToken = ""; D.clearSecrets(); state.api.dataApiKey = ""; state.api.oauth = null; state.api.aiKey = ""; state.api.clientId = ""; commit("کلید و توکن پاک شد"); }
      else runApi(a);
    }
    else if (a === "make-package") {
      const idea = state.ideas.find((i) => i.id === v);
      const ch = state.channels.find((c) => c.id === (idea && idea.channelId));
      if (!idea || !ch) return toast("ایده پیدا نشد");
      ui.pkgText = CCC.ui.packageFor(idea, ch);
      ui.pkgId = idea.id;
      paint();
      toast("پکیج ساخته شد (پایین همان ایده)");
    } else if (a === "idea-to-task") {
      const idea = state.ideas.find((i) => i.id === v);
      if (!idea) return;
      const gate = E.assertWritable(state, idea.channelId);
      if (!gate.ok && !idea.locked) return toast(gate.reason);
      state.tasks.push({ id: "t" + Date.now(), channelId: idea.channelId, title: idea.topic.slice(0, 90), status: "IDEA", due: new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10), format: idea.format });
      state.audit.push({ at: new Date().toISOString(), action: "idea-to-task", idea: idea.id, locked: !!idea.locked });
      commit(idea.locked ? "کار فقط به‌صورت پیشنهاد ثبت شد (کانال قفل)" : "به تقویم اضافه شد");
    } else if (a === "del-goal") {
      const [cid, gid] = String(v).split("|");
      const ch = state.channels.find((c) => c.id === cid);
      if (!ch) return;
      ch.goals = (ch.goals || []).filter((g) => g.id !== gid);
      commit("هدف حذف شد");
    } else if (a === "gen-prompt") {
      const out = CCC.prompts.build({ state, channelId: ui.prompt.channelId, taskKey: ui.prompt.taskKey, modeKey: ui.prompt.modeKey, tool: ui.prompt.tool });
      ui.promptOut = out.text;
      ui.promptMeta = out;
      paint();
      toast(out.modeDowngraded ? "کانال قفل است: حالت اجرا به تحقیق تنزل شد" : "پرامپت ساخته شد");
    } else if (a === "copy-el") {
      const t = document.querySelector(v);
      if (!t) return;
      copyText(t.value != null ? t.value : t.textContent, "کپی شد");
    } else if (a === "copy-text") {
      copyText(el.dataset.text || "", "پیام کپی شد — قبل از ارسال شخصی‌سازی کن");
    } else if (a === "copy-pkg") {
      copyText(ui.pkgText || "", "پکیج کپی شد");
    } else if (a === "download-pkg") {
      download("content-package.md", ui.pkgText || "");
    } else if (a === "download-report") {
      download("creator-command-center-report.md", CCC.ui.buildReport(state));
    } else if (a === "download-csv") {
      const rows = [["channel", "title", "type", "publishedAt", "views", "likes", "comments", "watchHours", "avgViewPct", "ctr"]];
      state.channels.forEach((ch) => (ch.videos || []).forEach((vid) => rows.push([ch.brand, '"' + vid.title.replace(/"/g, '""') + '"', vid.type, vid.publishedAt, vid.views, vid.likes, vid.comments, vid.watchHours, vid.avgViewPct, vid.ctr == null ? "" : vid.ctr])));
      download("videos.csv", rows.map((r) => r.join(",")).join("\n"), "text/csv;charset=utf-8");
    } else if (a === "test-key" || a === "sync-all" || a === "test-worker" || a === "worker-token") {
      runApi(a);
    } else if (a === "export-json") {
      const safe = JSON.parse(JSON.stringify(state));
      if (safe.api) { safe.api.dataApiKey = ""; safe.api.oauth = null; safe.api.appToken = ""; safe.api.aiKey = ""; }
      download("ccc-state.json", JSON.stringify(safe, null, 2), "application/json");
      toast("خروجی گرفته شد");
    } else if (a === "reset-data") {
      if (!confirm("همهٔ تغییرات محلی پاک و دادهٔ نمایشی بازگردانی شود؟")) return;
      state = D.reset();
      paint(); toast("بازگشت به دادهٔ نمایشی");
    } else if (a === "comp-help") {
      toast("برای رقیب واقعی: Worker را مستقر کن و از مسیر /api/public/channel استفاده کن؛ عدد حدسی ممنوع.");
    }
  });

  document.addEventListener("change", (ev) => {
    const t = ev.target;
    if (t.dataset.change === "ch") { ui.ch = t.value; paint(); }
    else if (t.dataset.change === "ideaCh") { ui.ideaCh = t.value; paint(); }
    else if (t.dataset.change === "trendCh") { ui.trendCh = t.value; paint(); }
    else if (t.dataset.change === "growthCh") { ui.growthCh = t.value; paint(); }
    else if (t.dataset.change === "set-country") { state.profile.country = t.value; commit("کشور ذخیره شد"); }
    else if (t.dataset.change === "set-capacity") { state.profile.capacityPerWeek = Math.max(0, Math.min(21, Number(t.value) || 0)); commit(); }
    else if (t.dataset.change === "set-key") { state.api.dataApiKey = t.value.trim(); D.setSecret("dataApiKey", state.api.dataApiKey); D.save(state); toast("کلید ذخیره شد (فقط در این مرورگر)"); }
    else if (t.dataset.change === "set-clientid") { state.api.clientId = t.value.trim(); D.setSecret("clientId", state.api.clientId); D.save(state); toast("Client ID ذخیره شد"); }
    else if (t.dataset.change === "set-aikey") { state.api.aiKey = t.value.trim(); D.setSecret("aiKey", state.api.aiKey); D.save(state); toast("کلید Gemini ذخیره شد (فقط در این مرورگر)"); }
    else if (t.dataset.change === "set-aimodel") { state.api.aiModel = t.value.trim(); D.setSecret("aiModel", state.api.aiModel); D.save(state); }
    else if (t.dataset.change === "plan-subs" || t.dataset.change === "plan-views") {
      state.api.planGoal = state.api.planGoal || {}; const g = state.api.planGoal[t.dataset.ch] = state.api.planGoal[t.dataset.ch] || {};
      const n = Math.max(0, Number(t.value) || 0); if (t.dataset.change === "plan-subs") g.subs = Math.max(1, n); else g.viewsPct = n; commit();
    }
    else if (t.dataset.change === "plan-tz") { state.profile.audienceTz = t.value === "" ? null : Math.max(-12, Math.min(14, Number(t.value) || 0)); commit(); }
    else if (t.dataset.change === "set-niche") { state.api.niche[t.dataset.ch] = t.value.trim(); D.save(state); }
    else if (t.dataset.change === "set-apptoken") { state.api.appToken = t.value.trim(); D.setSecret("appToken", state.api.appToken); D.save(state); toast("APP_TOKEN ذخیره شد (فقط در این مرورگر)"); }
    else if (t.dataset.change === "set-worker") { state.api.workerUrl = t.value.trim(); D.save(state); }
    else if (t.dataset.change === "import-csv") {
      const f = t.files && t.files[0]; if (!f) return;
      const cid = (document.getElementById("csvCh") || {}).value || "pianova";
      const rd = new FileReader();
      rd.onload = () => {
        const r = CCC.api.importCsv(state, cid, String(rd.result));
        if (r.error) { setStatus("✗ " + r.error); return toast(r.error); }
        setStatus("CSV وارد شد: " + r.matched + " ویدیو تطبیق، " + r.added + " جدید، " + r.skipped + " ردیف ردشده." + (r.totals.ctr != null ? " CTR وزنی: " + r.totals.ctr + "%" : ""));
        commit("CSV وارد شد");
      };
      rd.readAsText(f);
    }
    else if (t.dataset.change === "p-tool") { ui.prompt.tool = t.value; paint(); }
    else if (t.dataset.change === "p-ch") { ui.prompt.channelId = t.value; paint(); }
    else if (t.dataset.change === "p-task") { ui.prompt.taskKey = t.value; paint(); }
    else if (t.dataset.change === "p-mode") { ui.prompt.modeKey = t.value; paint(); }
    else if (t.dataset.change === "import-json") {
      const f = t.files && t.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const s = JSON.parse(String(rd.result));
          if (!s || !Array.isArray(s.channels)) throw new Error("ساختار نامعتبر");
          s.channels.forEach((c) => { if (c.id === "alibaghbani") c.locked = true; });
          state = D.withSecrets(Object.assign(D.initialState(), s));
          state.audit = (state.audit || []).concat([{ at: new Date().toISOString(), action: "import-json" }]);
          commit("داده وارد شد");
        } catch (e) { toast("فایل معتبر نیست: " + e.message); }
      };
      rd.readAsText(f);
    } else if (t.dataset.rule) {
      const r = state.alertRules.find((x) => x.id === t.dataset.rule);
      if (r) { r.on = t.checked; commit(); }
    } else if (t.dataset.weight) {
      state.weights[t.dataset.weight] = Number(t.value) || 0;
      commit();
    } else if (t.dataset.taskStatus) {
      const task = state.tasks.find((x) => x.id === t.dataset.taskStatus);
      if (!task) return;
      const lockedCh = state.channels.find((c) => c.id === task.channelId && c.locked);
      if (lockedCh && ["PRODUCTION", "EDITING", "SCHEDULED", "PUBLISHED"].includes(t.value)) return toast("کانال قفل است: این وضعیت مجاز نیست");
      task.status = t.value;
      commit("وضعیت به‌روز شد");
    }
  });

  document.addEventListener("submit", (ev) => {
    const f = ev.target;
    if (!f.dataset.form) return;
    ev.preventDefault();
    const fd = new FormData(f);
    if (f.dataset.form === "add-channel") {
      if (busy) return;
      const link = String(fd.get("link") || "").trim();
      const st = document.getElementById("addStatus"); if (st) st.textContent = "در حال پیدا کردن کانال…";
      busy = true;
      CCC.api.addChannel(state, link).then((ch) => {
        CCC.hist.snap(state); ui.trendCh = ch.id; ui.sch = ch.id;
        busy = false; commit("کانال «" + ch.brand + "» اضافه شد");
        CCC.hist.workerSync(state).then((w) => { if (w && w.merged) { CCC.hist.snap(state); D.save(state); paint(); } }).catch(() => {});
      }).catch((e) => { busy = false; D.save(state); const s2 = document.getElementById("addStatus"); if (s2) s2.textContent = "✗ " + e.message; toast(e.message); });
      return;
    }
    if (f.dataset.form === "add-goal") {
      const ch = state.channels.find((c) => c.id === fd.get("channelId"));
      const target = Number(fd.get("target"));
      if (!ch) return;
      if (!(target > 0)) return toast("مقدار هدف باید عدد مثبت باشد");
      ch.goals = ch.goals || [];
      ch.goals.push({ id: ch.id + "-g" + Date.now(), type: String(fd.get("type")), target, createdAt: new Date().toISOString().slice(0, 10) });
      commit("هدف اضافه شد");
    } else if (f.dataset.form === "add-task") {
      const cid = String(fd.get("channelId"));
      const title = String(fd.get("title") || "").trim();
      const status = String(fd.get("status") || "IDEA");
      const due = String(fd.get("due") || new Date().toISOString().slice(0, 10));
      if (!title) return toast("عنوان لازم است");
      if (isLocked(cid) && ["PRODUCTION", "EDITING", "SCHEDULED", "PUBLISHED"].includes(status)) return toast("کانال قفل است: این وضعیت مجاز نیست");
      state.tasks.push({ id: "t" + Date.now(), channelId: cid, title, status, due, format: "long" });
      commit("کار اضافه شد");
    } else if (f.dataset.form === "add-competitor") {
      const name = String(fd.get("name") || "").trim();
      const url = String(fd.get("url") || "").trim();
      if (!name && !url) return toast("نام یا لینک لازم است");
      state.competitors.push({ id: "c" + Date.now(), name: name || url, url, category: String(fd.get("category")), isDemo: false, pending: true, subs: null, totalViews: null, videos: null, medianViews: null, topics: [], outliers: [], note: "در انتظار داده عمومی/ورود دستی" });
      commit("رقیب ثبت شد — هنوز داده ندارد");
    }
  });

  window.addEventListener("hashchange", paint);
  window.addEventListener("beforeunload", () => D.save(state));

  CCC.hist.snap(state); D.save(state);
  paint();

  /* به‌روزرسانی خودکار: با باز شدن برنامه و هر ۱۰ دقیقه (فقط وقتی تب دیده می‌شود) */
  let tokenTried = false;
  async function autoLive() {
    if (busy || document.hidden || !CCC.api.hasData(state)) return;
    const last = state.api.lastSync ? Date.parse(state.api.lastSync) : 0;
    if (Date.now() - last < 10 * 60 * 1000) return;
    await runApi("sync-all");
  }
  async function workerRenew() {
    if (busy || !CCC.api.workerReady(state)) return;
    const o = state.api.oauth;
    if (o && o.exp > Date.now() + 120000) return;
    try {
      const t = await CCC.api.workerToken(state);
      state.api.oauth = { token: t.token, exp: t.exp }; D.setSecret("oauth", state.api.oauth);
      await CCC.api.ownerSync(state, t.token); CCC.hist.snap(state); commit("آمار خصوصی با تمدید خودکار Worker تازه شد");
    } catch (e) { if (e.code !== "not_connected") { state.api.lastStatus = e.message; D.save(state); } }
  }
  async function silentToken() {
    const o = state.api.oauth;
    if (!state.api.clientId || (o && o.exp > Date.now() + 60000) || tokenTried || !(o && o.token)) return;
    tokenTried = true;
    try {
      const t = await CCC.api.requestToken(state.api.clientId, true);
      state.api.oauth = { token: t.token, exp: t.exp }; D.setSecret("oauth", state.api.oauth);
      await CCC.api.ownerSync(state, t.token); commit("آمار خصوصی تازه شد");
    } catch (e) { state.api.lastStatus = "تمدید خودکار توکن Google ممکن نشد؛ در تنظیمات «اتصال Google» را یک بار بزن."; D.save(state); }
  }
  setTimeout(autoLive, 800);
  setTimeout(workerRenew, 1800);
  setInterval(workerRenew, 45 * 60 * 1000);
  setInterval(autoLive, 10 * 60 * 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) autoLive(); });
  document.addEventListener("pointerdown", () => silentToken(), { once: true });

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})(window);
