// amber的工作台 Service Worker v14.87
// v14.84: 打卡同一天只能打一次 + 计数按天去重（同日重复点击不再刷高次数/累计打卡）
// v14.73: 读书空间顶部外显「今日读书时长」卡片（时长+30分钟打卡进度条+达标状态）
// v14.74: 打卡tab任务支持编辑（✎按钮复用弹窗改标题/周期/目标，保留历史打卡日期并同步云端）
// v14.75: 月历单日事件>3时点日期弹「当日事件」面板（查看被折叠事件+新建+点事件进编辑）
// v14.70: 读书空间重做四板块（阅读日历/最近读到/我的书架/知识库），快照结构 version 2
// v14.68: 修复「删除后复活」— fullSync 应用云端墓碑到本地 + 重推滞留的本地墓碑
// v14.67: 「同步失败」状态也可点击徽章触发重同步
// v14.66: 修复同步引擎关键漏洞 — fullSync 现在会推送「本地比云端新」的已有记录，
// 编辑不再因 updateRecord 单次推送失败而永久滞留本地
// v14.65: 「部分同步」徽章可点击一键重试（清熔断黑名单 + 重新同步）
// v14.64: 首页预算卡固定展示当前年份，不跟随预算页年份选择
// v14.63: 补上 saveTravelModal 缺失的 __new__ 分支（v14.62 编辑丢失导致新建预算无效）
// v14.62: 旅行弹窗关联预算支持「新建」（自动带入预估费用）+ 年度预算页待完善提醒
// v14.61: 修复弹窗超高无法滚动 — .modal 加 max-height:88vh + overflow-y:auto
// v14.60: 暗色模式重做为「夜玫瑰」— 深夜蓝黑底 × 玫瑰木主色（取色自 iPhone 18 Pro 图）
// Strategy: HTML uses network-first WITH cache:'no-cache' so users ALWAYS get
// the latest code (never a stale cached index.html); static assets cache-first.
// v14.37: cloudPush遇到schema cache错误时自动等3秒重试（给PostgREST reload时间）
// v14.38: 失败表自动熔断（黑名单机制），避免 schema cache 死锁时反复刷错
// v14.39: 事件分类色块 + 一键按标题批量分类
// v14.40: 暗色模式 + 数据备份导出/导入 + 移除 links 孤儿表
// v14.41: 事件导出系统日历(ICS) + 年度回顾 + 多端冲突检测
// v14.42: 旅行计划编辑保存闭环（结束日期字段 + 明确编辑按钮）
// v14.44: 设置页一键强制更新（注销 SW + 清缓存 + 强刷）
// v14.45: 旅行规划时间轴重排 + 旅行相册（多图关联行程）
// v14.46: 事件分类新增「旅游」，未选默认「其他」
// v14.47: 旅行规划列表纯时间排序 + 年份/月份时间轴 + 目的地自动匹配经纬度
// v14.48: 旅行相册入口移到总览页，索引栏不再展示相册
// v14.49: 旅行列表月份移到左侧 + 早/晚排序切换 + 按年度折叠
// v14.50: 预算分类色点 + 金额并排 + 子项目加总 + 分类筛选
// v14.51: 修复删除预算/旅行种子条目后被 seedBudgetData/seedTravelData 复活的问题

// v14.52: 年度回顾统计项可点击跳转（出行→旅行/花费→预算筛旅游/打卡/计划/事件）
// v14.53: 跨设备同步增强（同步后统一刷新 UI + focus/pageshow 触发同步 + 同步间隔缩短）
// v14.54: supabase-js 自托管（vendor/supabase.js 同源加载，摆脱 CDN 依赖）
// v14.55: networkFirst 加版本校验 — fetch 失败时 fallback 只接受同版本缓存，避免老 HTML 卡住
// v14.56: 修复 fullSync 丢失墓碑导致 budget/travel 删除后复活的 bug
// v14.57: 跨模块关联（预算 ↔ 旅行 / 预算 ↔ 事件），单向存储 budget.travel_id / event_id + 双向反查
// v14.58: 莫兰迪色系全局换肤（米杏底 / 灰绿主色 / 灰粉 / 灰蓝 / 暖杏，暗色模式同步适配）

// v14.71: 读书空间加顶部导航、恢复阅读统计并置底、单日>30min自动为「阅读」打卡+1、书架按最近阅读排序
// v14.72: 书架三态筛选(已读/在读中/未读)+排序切换(最新在读/最新加入)、新增读书笔记板块(文字+图片、可多次修改，复用 reading 表)
const VERSION = 'amber-workbench-v14.87';
const STATIC_CACHE = VERSION + '-static';

// Use relative paths so this works on both domain root and GitHub Pages sub-paths.
const APP_SHELL = [
  './',
  './index.html',
  './vendor/supabase.js',
  './manifest.json',
  './icons/icon-48x48.png',
  './icons/icon-72x72.png',
  './icons/icon-96x96.png',
  './icons/icon-144x144.png',
  './icons/icon-168x168.png',
  './icons/icon-192x192.png',
  './icons/icon-512x512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names
          .filter((n) => n !== STATIC_CACHE)
          .map((n) => caches.delete(n))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  // Supabase: never cache
  if (url.hostname.includes('supabase.co') || url.hostname.includes('supabase.in')) {
    event.respondWith(fetch(event.request).catch(() => new Response('', { status: 503 })));
    return;
  }

  // Navigation (HTML): network-first so users always get the latest code
  if (event.request.mode === 'navigate' || event.request.destination === 'document') {
    event.respondWith(networkFirst(event.request));
    return;
  }

  // Other same-origin assets: cache-first
  if (url.origin === self.location.origin) {
    event.respondWith(cacheFirst(event.request));
  }
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const res = await fetch(request);
    if (res.ok) {
      const c = await caches.open(STATIC_CACHE);
      c.put(request, res.clone());
    }
    return res;
  } catch (e) {
    return new Response('offline', { status: 503 });
  }
}

async function networkFirst(request) {
  try {
    // cache:'no-cache' 强制向网络重新校验，绝不使用 HTTP 缓存中的旧 HTML
    const res = await fetch(request, { cache: 'no-cache' });
    if (res.ok) {
      const c = await caches.open(STATIC_CACHE);
      c.put(request, res.clone());
    }
    return res;
  } catch (e) {
    // v14.55: fallback 时严格校验版本 — 绝不返回老版本 HTML，避免「代码已上但页面还是老的」
    const cached = await caches.match(request) || await caches.match('./index.html');
    if (cached) {
      try {
        const txt = await cached.text();
        if (txt.includes(VERSION)) {
          console.log('[SW] 同版本缓存命中:', VERSION);
          return cached;
        }
        // 版本不匹配：清理并报错（不静默返回老代码）
        const c = await caches.open(STATIC_CACHE);
        await c.delete(request);
        await c.delete('./index.html');
        console.warn('[SW] 已清理过期缓存（HTML 不是当前 ' + VERSION + '），需联网刷新');
      } catch (_) {}
    }
    return new Response('需要联网以加载最新版 HTML，请刷新页面\nNeed network to load latest HTML, please reload', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}
