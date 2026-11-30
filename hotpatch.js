window.__WB_HOTPATCH__={"schema": 1, "version": 3, "announce": true, "note": "修复扫描提示 + 在线更新验证", "items": ["扫描作者定制卡失败时，改为中文引导：提示需先在启动器下载游戏资源（球员数据库在资源包内）", "说明：扫描依赖游戏资源包，1.0.8.2 资源升级到 2026.11.29；原版在资源未下载时同样无法扫描", "本次为在线补丁（约 20KB），无需重装游戏"], "size": 22525, "files": 1, "urls": [{"n": "workbench-ui", "primary": "https://cdn.jsdelivr.net/gh/hxnllb2004/ef73-hotpatch@main/workbench-ui.js", "fallback": "https://a298c5e3c79e7a88d.app.workbuddy.host/workbench-ui.js?sharecode=HH2M56Z6PA", "sha256": "accf8f1795881e8c16d0217c35b85119ebee8ee4ea7cdbebd19c8da92c91ea5a", "size": 22525}], "updated": "2026-12-01 00:35:00"};
(function(){if(window.__WB_WB2__)return;window.__WB_WB2__=1;

(function(){
  var api=window.LauncherApi;
  if(!api||api.__wbNoticeWrapped)return;
  var orig=api.notice;
  api.__wbNoticeWrapped=true;
  api.notice=function(t){
    var s=String(t||'');
    if(/RESOURCES_REQUIRED|gateway release|not installed|downloaded gateway|操作未完成，请重试/i.test(s)){
      s="扫描需要先下载游戏资源（球员数据库在资源包里）。\n\n请在启动器首页点「下载资源」，等资源下载完成（约几百 MB，建议 Wi-Fi），再回来点「扫描作者定制卡」。\n\n这是游戏本身的机制，原版也是这样：资源没下好时扫描会失败。"+ (s.indexOf('RESOURCES')>=0 ? "\n\n[技术信息] "+s : "");
    }
    return orig.apply(this,[s]);
  };
})();

/* 工坊功能面板 —— 追加式注入，不修改 launcher 原生逻辑。
   仅使用页面已存在的 window.LauncherApi（call/sheet/notice）与 localStorage。
   不接触 dex / app.imy / 在线更新数据，故不影响作者的在线更新。 */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const API = () => window.LauncherApi;
  const KEY = "efr73_workbench_settings";

  const DEFAULTS = {
    coinEnabled: true, initCoin: 2300, perGoal: 100, aiWin: 300, cupWin: 100,
    rank1: 1000, rank2: 800, rank3: 600, weather: true, payout: "direct",
    packDelete: false, stripAuthored: true
  };
  let cfg = Object.assign({}, DEFAULTS);
  try { const raw = localStorage.getItem(KEY); if (raw) cfg = Object.assign(cfg, JSON.parse(raw)); } catch (e) {}
  const saveCfg = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} };
  const tr = s => (window.UiLocalization && window.UiLocalization.t) ? window.UiLocalization.t(s) : s;

  /* ---------- 图标 ---------- */
  const ICO = {
    shop: '<svg viewBox="0 0 24 24"><path d="M3 6h18M6 6v14h12V6M9 10h6M9 14h6M12 3v3"/></svg>',
    coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9 12h6"/></svg>',
    goal: '<svg viewBox="0 0 24 24"><path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4"/></svg>',
    cup:  '<svg viewBox="0 0 24 24"><path d="M8 21h8M12 17v4M7 4h10v9a5 5 0 0 1-10 0z"/></svg>',
    clock:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    ai:   '<svg viewBox="0 0 24 24"><path d="M12 2l7 4v6c0 5-3 8-7 10-4-2-7-5-7-10V6z"/></svg>',
    pack: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
    broom: '<svg viewBox="0 0 24 24"><path d="M19 3l-8 8M14 4l6 6M9 11l4 4-6 6H3v-4z"/></svg>'
  };

  /* ---------- 样式（ scoped，末尾再插入一次以确保优先级） ---------- */
  const CSS = `
  .wb-new{grid-column:1/-1;flex-direction:row;align-items:center;gap:14px;min-height:92px;border-color:rgba(209,172,255,.5);background:linear-gradient(120deg,rgba(71,42,95,.95),rgba(31,20,47,.98));position:relative;overflow:hidden}
  .wb-new::after{content:"";position:absolute;right:-30px;top:-40px;width:120px;height:120px;border-radius:50%;border:1px solid rgba(209,172,255,.16);box-shadow:0 0 0 14px rgba(209,172,255,.04);pointer-events:none}
  .wb-new .wb-qi{display:grid;place-items:center;flex:none;width:50px;height:50px;border-radius:16px;background:var(--grad);color:var(--on)}
  .wb-new .wb-qi svg{width:26px;height:26px;color:var(--on);margin:0}
  .wb-new .wb-qc{flex:1;min-width:0}.wb-new .wb-qc b{font-size:15px;font-weight:800;color:var(--text)}
  .wb-new .wb-qc small{display:block;margin-top:3px;color:var(--muted);font-size:11px;line-height:1.4}
  .wb-new .wb-tag{flex:none;padding:5px 10px;border-radius:99px;background:var(--gold);color:var(--on);font-size:10px;font-weight:800}
  #wb-page{padding-bottom:8px}
  .wb-head{display:flex;align-items:center;gap:12px;margin:4px 2px 16px}
  .wb-head .wb-back{flex:none;width:38px;height:38px;border:1px solid var(--line2);border-radius:12px;background:var(--s1);display:grid;place-items:center}
  .wb-head .wb-back svg{width:20px;height:20px}
  .wb-head h2{margin:0;font-size:20px;font-weight:800;color:var(--text)}
  .wb-head p{margin:2px 0 0;color:var(--muted);font-size:12px}
  .wb-tabs{display:flex;gap:6px;padding:5px;border-radius:14px;background:var(--s1);border:1px solid var(--line);margin-bottom:16px}
  .wb-tabs button{flex:1;padding:11px;border:0;border-radius:10px;background:none;color:var(--muted);font-weight:700;font-size:13px}
  .wb-tabs button.sel{background:var(--grad);color:var(--on)}
  .wb-card{border:1px solid var(--line);border-radius:18px;background:var(--s1);padding:2px 16px;margin-bottom:14px}
  .wb-card h3{margin:14px 0 2px;font-size:13px;color:var(--ember);letter-spacing:.5px}
  .wb-opt{display:flex;align-items:center;gap:12px;padding:13px 0;border-bottom:1px solid var(--line)}
  .wb-opt:last-child{border-bottom:0}
  .wb-opt .wb-oi{flex:none;width:34px;height:34px;border-radius:11px;background:var(--s3);display:grid;place-items:center;color:var(--ember)}
  .wb-opt .wb-oi svg{width:19px;height:19px}
  .wb-opt .wb-ot{flex:1;min-width:0}
  .wb-opt .wb-ot b{display:block;font-size:14px;font-weight:700;color:var(--text)}
  .wb-opt .wb-ot small{display:block;color:var(--muted);font-size:11px;line-height:1.4;margin-top:2px}
  .wb-val{flex:none;display:flex;align-items:center;gap:2px}
  .wb-val input{width:74px;height:36px;padding:0 8px;border:1px solid var(--line2);border-radius:9px;background:var(--s2);text-align:right;font-weight:800;font-size:15px;color:var(--gold);font-variant-numeric:tabular-nums}
  .wb-val .wb-unit{color:var(--muted);font-size:11px;min-width:14px}
  .wb-sw{flex:none;position:relative;width:46px;height:27px;border-radius:99px;background:#3a2b47;border:1px solid var(--line2);transition:background .18s}
  .wb-sw i{position:absolute;top:2px;left:2px;width:21px;height:21px;border-radius:50%;background:#cbb8d8;transition:transform .18s,background .18s}
  .wb-sw.on{background:var(--grad);border-color:transparent}
  .wb-sw.on i{transform:translateX(19px);background:#fff}
  .wb-ranks{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:12px 0}
  .wb-rank{text-align:center;padding:10px 4px;border:1px solid var(--line);border-radius:12px;background:var(--s2)}
  .wb-rank small{display:block;color:var(--muted);font-size:11px;margin-bottom:4px}
  .wb-rank input{width:100%;height:34px;padding:0 6px;border:1px solid var(--line2);border-radius:8px;background:var(--bg);text-align:center;font-weight:800;color:var(--gold);font-variant-numeric:tabular-nums}
  .wb-seg{display:flex;gap:4px;padding:4px;border-radius:12px;background:rgba(0,0,0,.2);margin:10px 0 14px}
  .wb-seg button{flex:1;padding:9px;border:0;border-radius:9px;background:none;color:var(--muted);font-size:12px;font-weight:700}
  .wb-seg button.sel{background:var(--grad);color:var(--on)}
  .wb-hint{margin:2px 2px 16px;padding:12px 14px;border-radius:14px;border:1px solid rgba(209,172,255,.3);background:rgba(71,42,95,.3);color:#e0cff0;font-size:12px;line-height:1.55}
  .wb-go{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:56px;border:0;border-radius:16px;background:var(--grad);color:var(--on);font-size:16px;font-weight:800;box-shadow:0 12px 28px rgba(181,138,236,.3)}
  .wb-go svg{width:20px;height:20px}
  .wb-act{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:46px;border:1px solid var(--line2);border-radius:13px;background:var(--s2);color:var(--text);font-size:13px;font-weight:800;margin-top:8px}
  .wb-act svg{width:18px;height:18px;color:var(--ember)}
  .wb-act.danger{background:linear-gradient(120deg,#7a2b2b,#4a1c1c);border-color:#a33;color:#fff}
  .wb-act:disabled{opacity:.5}
  .wb-names{font-size:11px;line-height:1.7;color:#cbb8d8;max-height:180px;overflow:auto;margin:8px 0 0;padding:8px 10px;border-radius:10px;background:rgba(0,0,0,.25);border:1px solid var(--line)}
  .wb-names b{color:var(--gold)}
  `;

  /* ---------- DOM ---------- */
  function injectCss() {
    const s = document.createElement("style");
    s.id = "wb-style";
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function buildPage() {
    const sec = document.createElement("section");
    sec.className = "page";
    sec.id = "wb-page";
    sec.hidden = true;
    sec.innerHTML = `
      <div class="wb-head">
        <button class="wb-back" type="button" data-act="home" aria-label="返回">${ICO.back}</button>
        <div><h2>${tr("工坊功能")}</h2><p>${tr("设置本地保存 · 不动游戏本体与在线更新")}</p></div>
      </div>
      <div class="wb-tabs">
        <button class="sel" type="button" data-tab="coin">${tr("金币与奖励")}</button>
        <button type="button" data-tab="game">${tr("游戏增强")}</button>
      </div>

      <div data-pane="coin">
        <div class="wb-card">
          <div class="wb-opt">
            <span class="wb-oi">${ICO.coin}</span>
            <span class="wb-ot"><b>${tr("启用金币修改")}</b><small>${tr("关闭则按游戏原有规则")}</small></span>
            <button class="wb-sw" data-key="coinEnabled" type="button"><i></i></button>
          </div>
          <div class="wb-opt">
            <span class="wb-oi">${ICO.coin}</span>
            <span class="wb-ot"><b>${tr("初始金币")}</b><small>${tr("新装 / 覆盖安装的起点")}</small></span>
            <span class="wb-val"><input type="number" min="0" data-key="initCoin"><span class="wb-unit">G</span></span>
          </div>
        </div>
        <div class="wb-card">
          <h3>${tr("发币规则（三套独立，各算各的）")}</h3>
          <div class="wb-opt">
            <span class="wb-oi">${ICO.goal}</span>
            <span class="wb-ot"><b>${tr("我的联赛 · 每进球")}</b><small>${tr("按我方进球数，不论输赢")}</small></span>
            <span class="wb-val"><input type="number" min="0" data-key="perGoal"><span class="wb-unit">G</span></span>
          </div>
          <div class="wb-opt">
            <span class="wb-oi">${ICO.cup}</span>
            <span class="wb-ot"><b>${tr("AI 组别 · 获胜一场")}</b><small>${tr("平局 / 失利不发")}</small></span>
            <span class="wb-val"><input type="number" min="0" data-key="aiWin"><span class="wb-unit">G</span></span>
          </div>
          <div class="wb-opt">
            <span class="wb-oi">${ICO.clock}</span>
            <span class="wb-ot"><b>${tr("自定义赛事 · 任何阶段赢球")}</b><small>${tr("每赢一场")}</small></span>
            <span class="wb-val"><input type="number" min="0" data-key="cupWin"><span class="wb-unit">G</span></span>
          </div>
          <div class="wb-ranks">
            <div class="wb-rank"><small>${tr("夺冠")}</small><input type="number" data-key="rank1"></div>
            <div class="wb-rank"><small>${tr("亚军")}</small><input type="number" data-key="rank2"></div>
            <div class="wb-rank"><small>${tr("季军")}</small><input type="number" data-key="rank3"></div>
          </div>
        </div>
        <div class="wb-card">
          <div class="wb-opt">
            <span class="wb-oi">${ICO.clock}</span>
            <span class="wb-ot"><b>${tr("天气 / 昼夜随机")}</b><small>${tr("晴6 : 雨3 : 雪1，下雪切冬季")}</small></span>
            <button class="wb-sw" data-key="weather" type="button"><i></i></button>
          </div>
          <div class="wb-opt" style="align-items:flex-start">
            <span class="wb-oi">${ICO.coin}</span>
            <span class="wb-ot"><b>${tr("发放方式")}</b><small>${tr("直接到账：结算即写余额，静默")}</small></span>
          </div>
          <div class="wb-seg" data-seg="payout">
            <button type="button" data-val="direct">${tr("直接到账 · 静默")}</button>
            <button type="button" data-val="inbox">${tr("进收件箱 · 手动领取")}</button>
          </div>
        </div>
        <p class="wb-hint">${tr("提示：金币/赛事奖励的实际发放在游戏加密运行时内，本面板先保存你的设置；要使奖励真正生效，需由对应版本的工坊补丁打进游戏包。本 UI 不改动游戏本体与在线更新。")}</p>
        <button class="wb-go" type="button" data-act="save-coin">${ICO.shop}${tr("保存金币与奖励设置")}</button>
      </div>

      <div data-pane="game" hidden>
        <div class="wb-card">
          <h3>${tr("卡包管理")}</h3>
          <div class="wb-opt">
            <span class="wb-oi">${ICO.pack}</span>
            <span class="wb-ot"><b>${tr("游戏内卡包 · 直接删除")}</b><small>${tr("导出时从新包剔除指定卡包")}</small></span>
            <button class="wb-sw" data-key="packDelete" type="button"><i></i></button>
          </div>
          <div class="wb-opt">
            <span class="wb-oi">${ICO.pack}</span>
            <span class="wb-ot"><b>${tr("增量包 · 剔除作者自建卡")}</b><small>${tr("从增量包生成卡包时只留官方卡")}</small></span>
            <button class="wb-sw" data-key="stripAuthored" type="button"><i></i></button>
          </div>
        </div>
        <div class="wb-card">
          <h3>${tr("作者定制卡清理（带卡面）")}</h3>
          <div class="wb-opt" style="align-items:flex-start">
            <span class="wb-oi">${ICO.broom}</span>
            <span class="wb-ot"><b>${tr("一键删除作者自制卡面卡")}</b><small>${tr("专删作者自己制作、官方原版没有的定制卡面卡：罗本、博格巴、齐达内、C罗、梅西2016、莱万、内马尔、马拉多纳及各定制卡包传奇卡。你自己抽的官方卡和导入的 DIY 卡一律保留；作者以后在线更新新增的定制卡也能再点本按钮清除。")}</small></span>
          </div>
          <button class="wb-act" type="button" data-act="author-preview">${ICO.broom}${tr("① 扫描作者定制卡（列出清单）")}</button>
          <div id="wb-author-list" class="wb-names" hidden></div>
          <button class="wb-act danger" type="button" data-act="author-delete" disabled>${ICO.broom}${tr("② 确认删除列出的定制卡")}</button>
          <p class="wb-hint" style="margin:10px 0 4px">${tr("需先关闭游戏再操作。删除后重启游戏生效；本功能不碰作者在线更新、不动存档库结构。")}</p>
        </div>
        <p class="wb-hint">${tr("这些开关记录你的偏好；实际写入需要对应版本的工坊补丁导出游戏包。本 UI 不改动游戏本体与在线更新。")}</p>
        <button class="wb-go" type="button" data-act="save-game">${ICO.shop}${tr("保存游戏增强设置")}</button>
      </div>`;
    document.getElementById("app").appendChild(sec);
  }

  function injectEntry() {
    const grid = document.querySelector("#home .quick-grid");
    if (!grid || document.getElementById("wb-entry")) return;
    const b = document.createElement("button");
    b.className = "quick wb-new";
    b.id = "wb-entry";
    b.type = "button";
    b.innerHTML = `<span class="wb-qi">${ICO.shop}</span>
      <span class="wb-qc"><b>${tr("工坊功能")}</b><small>${tr("金币 · 联赛/赛事发币 · 卡包管理 · 作者卡清理")}</small></span>
      <span class="wb-tag">${tr("进入")} ›</span>`;
    b.addEventListener("click", () => {
      if (window.LauncherApi && window.LauncherApi.gameEntered && window.LauncherApi.gameEntered())
        return window.LauncherApi.notice("请关闭游戏并重新打开，再使用工坊功能。");
      openPage();
    });
    grid.insertBefore(b, grid.firstChild);
  }

  const chromeSel = ".top, .strip, #draw-count";
  let chromeSnapshot = null;
  function openPage() {
    const home = $("home"), page = $("wb-page");
    chromeSnapshot = [...document.querySelectorAll(chromeSel)].map(el => [el, el.hidden]);
    document.querySelectorAll(chromeSel).forEach(el => el.hidden = true);
    if (home) home.hidden = true;
    page.hidden = false;
    document.querySelectorAll("#dock button").forEach(x => x.classList.remove("on"));
    window.scrollTo(0, 0);
  }
  function closePage() {
    $("wb-page").hidden = true;
    if ($("home")) $("home").hidden = false;
    if (chromeSnapshot) chromeSnapshot.forEach(([el, wasHidden]) => el.hidden = wasHidden);
    chromeSnapshot = null;
    const dockHome = document.querySelector('#dock button[data-page="home"]') || document.querySelectorAll("#dock button")[2];
    if (dockHome) dockHome.classList.add("on");
    window.scrollTo(0, 0);
  }

  /* ---------- 状态刷新 ---------- */
  function paint() {
    document.querySelectorAll("#wb-page .wb-sw[data-key]").forEach(sw => {
      sw.classList.toggle("on", !!cfg[sw.dataset.key]);
    });
    document.querySelectorAll("#wb-page input[data-key]").forEach(inp => {
      const v = cfg[inp.dataset.key];
      if (v !== undefined) inp.value = v;
    });
    document.querySelectorAll('#wb-page .wb-seg[data-seg="payout"] button').forEach(btn => {
      btn.classList.toggle("sel", btn.dataset.val === cfg.payout);
    });
  }

  /* ---------- 作者自建卡清理 ---------- */
  let authorCards = [];
  const apiCall = (op, payload) => {
    const a = API();
    return a.call("editor", {op: "apply", payload: Object.assign({__wb_custom: op}, payload || {})});
  };
  async function authorPreview() {
    const a = API();
    try {
      if (a.notice && a.gameEntered && a.gameEntered()) {
        a.notice("请先关闭游戏再扫描作者定制卡。");
        return;
      }
      const r = await apiCall("preview");
      authorCards = (r && r.cards) || [];
      const box = $("wb-author-list");
      const del = document.querySelector('#wb-page [data-act="author-delete"]');
      if (!box) return;
      if (!authorCards.length) {
        box.hidden = false;
        box.innerHTML = `<b>${tr("未发现作者定制卡")}</b><br>${tr("当前存档里没有可清理的作者自制卡面卡。")}`;
        if (del) del.disabled = true;
        return;
      }
      const rows = authorCards.map((c, i) => {
        const nm = c.name || ("#" + c.serial);
        return `${i + 1}. <b>${esc(nm)}</b> · ${esc(c.source)}`;
      }).join("<br>");
      box.hidden = false;
      box.innerHTML = `${tr("共")} <b>${authorCards.length}</b> ${tr("张")}<br>${rows}`;
      if (del) { del.disabled = false; del.textContent = "② 确认删除 " + authorCards.length + " 张定制卡"; }
    } catch (e) {
      var msg = (e && e.message) ? String(e.message) : String(e);
      var tip;
      if (/RESOURCES_REQUIRED|gateway release|not installed|downloaded gateway/i.test(msg)) {
        tip = "扫描需要先下载游戏资源（球员数据库在资源包里）。\n\n请在启动器首页点「下载资源」，等资源下载完成（约几百 MB，建议 Wi-Fi），再回来扫描。\n\n这是游戏本身的机制，原版也一样：资源没下好时扫描会失败。";
      } else {
        tip = "扫描失败：" + msg;
      }
      if (a && a.notice) a.notice(tip); else window.alert(tip);
    }
  }
  async function authorDelete() {
    const a = API();
    if (!authorCards.length) return;
    const ok = a.confirmSheet
      ? await a.confirmSheet("删除作者定制卡", "确定删除列出的 " + authorCards.length + " 张作者自制卡面卡（罗本、博格巴等）？此操作不可撤销，重启游戏后生效。你自己抽的卡和 DIY 卡不受影响。", "确认删除", true)
      : window.confirm("确定删除 " + authorCards.length + " 张作者定制卡？");
    if (!ok) return;
    try {
      const r = await apiCall("delete");
      const n = (r && r.deleted) || 0;
      authorCards = [];
      const box = $("wb-author-list");
      if (box) { box.hidden = true; box.innerHTML = ""; }
      const del = document.querySelector('#wb-page [data-act="author-delete"]');
      if (del) { del.disabled = true; del.textContent = "② 确认删除列出的定制卡"; }
      const msg = "已删除 " + n + " 张作者定制卡。请完全退出并重新打开游戏使其生效。";
      if (a.notice) a.notice(msg); else window.alert(msg);
    } catch (e) {
      if (a && a.notice) a.notice("删除失败：" + (e && e.message ? e.message : e));
      else window.alert("删除失败：" + e);
    }
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }

  /* ---------- 事件（事件委托，绑定一次） ---------- */
  function bind() {
    const page = $("wb-page");
    page.addEventListener("click", e => {
      const sw = e.target.closest(".wb-sw[data-key]");
      if (sw) { cfg[sw.dataset.key] = !cfg[sw.dataset.key]; saveCfg(); paint(); return; }
      const tab = e.target.closest(".wb-tabs button[data-tab]");
      if (tab) {
        page.querySelectorAll(".wb-tabs button").forEach(x => x.classList.remove("sel"));
        tab.classList.add("sel");
        page.querySelectorAll("[data-pane]").forEach(p => p.hidden = p.dataset.pane !== tab.dataset.tab);
        return;
      }
      const seg = e.target.closest('.wb-seg[data-seg="payout"] button');
      if (seg) { cfg.payout = seg.dataset.val; saveCfg(); paint(); return; }
      const act = e.target.closest("[data-act]");
      if (act) {
        const a = act.dataset.act;
        if (a === "home") closePage();
        else if (a === "save-coin") { readInputs(); saveCfg(); notifySaved("金币与奖励设置"); }
        else if (a === "save-game") { readInputs(); saveCfg(); notifySaved("游戏增强设置"); }
        else if (a === "author-preview") authorPreview();
        else if (a === "author-delete") authorDelete();
      }
    });
    page.addEventListener("change", e => {
      const inp = e.target.closest("input[data-key]");
      if (inp) { cfg[inp.dataset.key] = Number(inp.value) || 0; saveCfg(); }
    });
  }
  function readInputs() {
    document.querySelectorAll("#wb-page input[data-key]").forEach(i => { cfg[i.dataset.key] = Number(i.value) || 0; });
  }
  function notifySaved(name) {
    const a = API();
    const msg = name + "已保存到本机（不影响在线更新）。奖励类改动需对应版本工坊补丁打进游戏包后生效。";
    if (a && a.notice) a.notice(msg); else window.alert(msg);
  }

  /* ---------- 与原生返回键 / show() 协作 ---------- */
  function hookBack() {
    const orig = window.Launcher && window.Launcher.back;
    if (orig) {
      window.Launcher.back = function () {
        if (!$("wb-page").hidden) { closePage(); return true; }
        return orig.apply(this, arguments);
      };
    }
    // 拦截 dock/quick 触发的 show()：不在工坊页时无需处理；进入工坊页后由 closePage 负责
  }

  function init() {
    if ($("wb-style") === null && !document.getElementById("wb-style")) injectCss();
    if (!$("wb-page")) buildPage();
    injectEntry();
    bind();
    paint();
    hookBack();
  }

  // launcher.js 末尾执行 bindEvents；我们在 DOMContentLoaded 后注入，确保 quick-grid 已存在
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

})();
