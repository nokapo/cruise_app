/**
 * CruiseNavi Japan - Yahoo! Weather Dedicated Application
 */

const YahooAppState = {
  ships: [],
  selectedShip: null,
  availableCruises: [],
  currentItinerary: null,
  activeTab: 'itinerary',
  portsData: [],
  parsedCustomItinerary: null
};

// トースト通知機能
function showToast(message, type = "info") {
  let toastContainer = document.getElementById("toast-container");
  if (!toastContainer) {
    toastContainer = document.createElement("div");
    toastContainer.id = "toast-container";
    toastContainer.className = "fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none";
    document.body.appendChild(toastContainer);
  }
  const toast = document.createElement("div");
  const bgClass = type === "success" 
    ? "bg-rose-600 text-white shadow-xl" 
    : (type === "warning" ? "bg-amber-600 text-white shadow-xl" : "bg-slate-900 text-white shadow-xl");
  toast.className = `pointer-events-auto px-4 py-3 rounded-2xl text-xs font-bold transition-all duration-300 transform translate-y-4 opacity-0 flex items-center gap-2 ${bgClass}`;
  toast.innerHTML = `<span>${message}</span>`;
  toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.classList.remove("translate-y-4", "opacity-0");
  }, 10);
  setTimeout(() => {
    toast.classList.add("opacity-0", "translate-y-2");
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// 天気ローディングモーダル制御
function showWeatherLoading(title = "Yahoo!天気情報を取得中", desc = "各寄港地の最新気象データ・時間帯別予報・海況を照合しています...") {
  const modal = document.getElementById('weather-loading-modal');
  const titleEl = document.getElementById('weather-loading-title');
  const descEl = document.getElementById('weather-loading-desc');
  if (titleEl) titleEl.textContent = title;
  if (descEl) descEl.textContent = desc;
  if (modal) {
    modal.classList.remove('hidden');
    if (window.lucide) lucide.createIcons();
  }
}

function hideWeatherLoading() {
  const modal = document.getElementById('weather-loading-modal');
  if (modal) modal.classList.add('hidden');
}

// ユーザー操作による最新Yahoo!天気の強制再取得
async function refreshWeatherData() {
  showWeatherLoading(
    "Yahoo!天気 最新予報を再取得中",
    "各寄港地のリアルタイム天気予報・気温・降水確率を同期しています..."
  );
  try {
    const cruiseId = YahooAppState.currentItinerary?.cruiseId || 'msc_2027_0103';
    await fetchItinerary(cruiseId, true);
    showToast("✅ Yahoo! JAPAN 天気・災害の最新情報に更新しました", "success");
  } finally {
    hideWeatherLoading();
    if (window.lucide) lucide.createIcons();
  }
}

// 共有機能
function shareItinerary() {
  const shareData = {
    title: '☀️ クルーズ日和 (Yahoo!天気版)',
    text: `${YahooAppState.currentItinerary?.title || 'クルーズ旅行日程'} - Yahoo!天気リアルタイム予報付き`,
    url: window.location.href
  };
  if (navigator.share) {
    navigator.share(shareData).catch(() => {});
  } else {
    navigator.clipboard.writeText(window.location.href);
    showToast("📋 リンクをクリップボードにコピーしました！", "success");
  }
}

// 初期ロード
document.addEventListener('DOMContentLoaded', async () => {
  setupEventListeners();

  // 1. 先行アクセス履歴（ローカルキャッシュ）の確認
  let hasLocalCache = false;
  try {
    const localCached = localStorage.getItem('cruise_itinerary_yahoo_page');
    if (localCached) {
      const parsedItinerary = JSON.parse(localCached);
      if (parsedItinerary && parsedItinerary.schedule && parsedItinerary.schedule.length > 0) {
        YahooAppState.currentItinerary = parsedItinerary;
        renderItinerary(parsedItinerary);
        hasLocalCache = true;
      }
    }
  } catch (e) {
    console.warn('Failed to load local Yahoo cache:', e);
  }

  // 2. 先行キャッシュがない場合はローディングダイアログを表示
  if (!hasLocalCache) {
    showWeatherLoading("Yahoo!天気情報を取得中", "航路日程と各寄港地の最新Yahoo!気象データを読み込んでいます...");
  }

  const loadPromise = Promise.all([
    loadShips(),
    loadPortsData(),
    loadPackingList()
  ]);

  await loadPromise;
  ToolsModule.renderTyphoonRadar('typhoon-radar-container');
  await fetchItinerary('msc_2027_0103', false);
  hideWeatherLoading();
});

function setupEventListeners() {
  // 画面タブ切り替え
  document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const tabName = e.currentTarget.getAttribute('data-tab');
      switchTab(tabName);
    });
  });

  // モバイルボトムナビ切り替え
  document.querySelectorAll('[data-mob-tab]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const tabName = e.currentTarget.getAttribute('data-mob-tab');
      switchTab(tabName);
    });
  });
}

function switchTab(tabName) {
  YahooAppState.activeTab = tabName;

  document.querySelectorAll('[data-tab]').forEach(btn => {
    const isCurrent = btn.getAttribute('data-tab') === tabName;
    if (isCurrent) {
      btn.className = "px-3.5 py-2 rounded-xl text-xs md:text-sm font-bold bg-rose-600 text-white shadow-md transition flex items-center gap-1.5";
    } else {
      btn.className = "px-3.5 py-2 rounded-xl text-xs md:text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10 transition flex items-center gap-1.5";
    }
  });

  document.querySelectorAll('[data-mob-tab]').forEach(btn => {
    const isCurrent = btn.getAttribute('data-mob-tab') === tabName;
    if (isCurrent) {
      btn.classList.add('text-rose-600', 'font-bold');
      btn.classList.remove('text-slate-400');
    } else {
      btn.classList.remove('text-rose-600', 'font-bold');
      btn.classList.add('text-slate-400');
    }
  });

  const tabIds = ['tab-itinerary', 'tab-radar', 'tab-guide', 'tab-packing'];
  tabIds.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (id === `tab-${tabName}`) {
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  });

  if (tabName === 'itinerary' && window.cruiseMap) {
    setTimeout(() => {
      cruiseMap.invalidateSize();
    }, 100);
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (window.lucide) lucide.createIcons();
}

async function loadShips() {
  try {
    const data = await CruiseStaticApi.request('api/ships');
    if (data.success && data.ships) {
      YahooAppState.ships = data.ships;
    }
  } catch (e) {
    console.error('Failed to load ships:', e);
  }
}

async function loadPortsData() {
  try {
    const data = await CruiseStaticApi.request('api/ports');
    if (data.success && data.ports) {
      YahooAppState.portsData = data.ports;
      ToolsModule.renderPortGuidesList(data.ports);
    }
  } catch (e) {
    console.error('Failed to load ports data:', e);
  }
}

async function loadPackingList() {
  try {
    const data = await CruiseStaticApi.request('api/packing-list');
    if (data.success && data.categories) {
      window.DEFAULT_PACKING_ITEMS = data.categories;
      ToolsModule.initPackingList(data.categories);
    }
  } catch (e) {
    console.error('Failed to load packing list:', e);
  }
}

async function fetchItinerary(forceCruiseId = null, forceRefresh = false) {
  const loadingIndicator = document.getElementById('loading-indicator');
  const shipName = "MSCベリッシマ";
  const departureDate = "2027-01-03";
  const cruiseId = forceCruiseId || YahooAppState.currentItinerary?.cruiseId || 'msc_2027_0103';

  if (loadingIndicator) loadingIndicator.classList.remove('hidden');

  try {
    const data = await CruiseStaticApi.request('api/itinerary/yahoo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shipName: shipName,
        departureDate: departureDate,
        cruiseId: cruiseId,
        provider: 'yahoo',
        forceRefresh: forceRefresh
      })
    });
    if (data.success && data.found && data.itinerary) {
      YahooAppState.currentItinerary = data.itinerary;
      try {
        localStorage.setItem('cruise_itinerary_yahoo_page', JSON.stringify(data.itinerary));
      } catch (e) {
        console.warn('LocalStorage save failed:', e);
      }
      renderItinerary(data.itinerary);
      if (window.lucide) lucide.createIcons();
    }
  } catch (e) {
    console.error('Fetch Yahoo itinerary failed:', e);
    if (forceRefresh) {
      alert('Yahoo!天気情報の取得に失敗しました。通信状況をご確認ください。');
    }
  } finally {
    if (loadingIndicator) loadingIndicator.classList.add('hidden');
  }
}

function renderItinerary(itinerary) {
  // 1. 【トップ画面】日付・天気・寄港地・入港・出港 クイック概要パネル
  renderQuickGlancePanel(itinerary.schedule, itinerary);

  // 2. 航路マップ描画
  if (typeof MapModule !== 'undefined' && document.getElementById('map')) {
    MapModule.renderRoute(itinerary.schedule, itinerary.ship?.name);
  }

  // 3. 寄港地ガイド（今回のクルーズの寄港地のみに更新）
  ToolsModule.renderPortGuidesForItinerary(itinerary.schedule, YahooAppState.portsData);

  // 4. 家計簿・ドレスコード計算機
  ToolsModule.renderExpenseCalculator(itinerary.nights, itinerary.ship?.company);
  ToolsModule.renderDressCodeGuide();

  // 5. フッターのプロバイダバッジ更新
  const provBadge = document.getElementById('active-provider-badge');
  if (provBadge) {
    provBadge.className = 'font-mono bg-rose-50 text-rose-800 px-2.5 py-1 rounded-lg border border-rose-200 font-bold';
    provBadge.textContent = '気象データ: Yahoo! JAPAN 天気・災害 / 台湾CWA';
  }

  if (window.lucide) lucide.createIcons();
}

function getCruiseCountdownBadge(departureDateStr, totalDays = 5) {
  const depStr = departureDateStr || '2027-01-03';
  const parts = depStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return '';
  const nowUtc = new Date();
  const nowJst = new Date(nowUtc.getTime() + 9 * 60 * 60 * 1000);
  const todayMidnight = Date.UTC(nowJst.getUTCFullYear(), nowJst.getUTCMonth(), nowJst.getUTCDate());
  const depMidnight = Date.UTC(parts[0], parts[1] - 1, parts[2]);
  const diffDays = Math.round((depMidnight - todayMidnight) / (1000 * 60 * 60 * 24));

  if (diffDays > 0) {
    return `<span class="px-3 py-1 rounded-full text-xs font-black bg-gradient-to-r from-rose-600 to-amber-500 text-white shadow-xs">🎉 出発まであと ${diffDays} 日</span>`;
  } else if (diffDays <= 0 && Math.abs(diffDays) < totalDays) {
    return `<span class="px-3 py-1 rounded-full text-xs font-black bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-xs animate-pulse">🚢 クルーズ運航中 (Day ${Math.abs(diffDays) + 1})</span>`;
  }
  return `<span class="px-3 py-1 rounded-full text-xs font-bold bg-slate-200 text-slate-700">✨ クルーズ完了</span>`;
}

function renderQuickGlancePanel(schedule, itinerary) {
  const container = document.getElementById('quick-glance-container');
  if (!container || !schedule || schedule.length === 0) return;

  const ship = itinerary?.ship || {};
  const portsList = schedule
    .filter(d => d.type === 'port' || d.type === 'departure' || d.type === 'arrival')
    .map(d => d.port);
  const uniquePorts = [...new Set(portsList)].join(' ➔ ');

  let rowsHtml = '';
  schedule.forEach((day) => {
    const isSea = day.type === 'sea';
    const isDep = day.type === 'departure';
    const isArr = day.type === 'arrival';
    const skipRiskBadge = !isSea ? WeatherModule.renderPortSkipRiskBadge(day, true) : '';

    let portBadge = `<span class="font-extrabold text-slate-900 text-sm md:text-base">${day.port}</span>`;
    if (isSea) {
      portBadge = `<span class="font-bold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-xl border border-sky-200 text-xs md:text-sm inline-flex items-center gap-1.5 shadow-2xs">🌊 終日クルージング</span>`;
    } else if (isDep) {
      portBadge = `<div><span class="font-extrabold text-emerald-900 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200 text-xs md:text-sm inline-flex items-center gap-1 shadow-2xs">${day.port} <span class="text-[11px] text-emerald-600 font-bold">(出港)</span></span></div>`;
    } else if (isArr) {
      portBadge = `<div><span class="font-extrabold text-indigo-900 bg-indigo-50 px-2.5 py-1 rounded-xl border border-indigo-200 text-xs md:text-sm inline-flex items-center gap-1 shadow-2xs">${day.port} <span class="text-[11px] text-indigo-600 font-bold">(帰港)</span></span></div>`;
    }

    const arriveHtml = day.arrive !== '--:--' 
      ? `<span class="font-mono font-extrabold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 text-xs md:text-sm">${day.arrive}</span>`
      : `<span class="text-slate-300 font-mono text-xs">--</span>`;

    const departHtml = day.depart !== '--:--'
      ? `<span class="font-mono font-extrabold text-blue-800 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200 text-xs md:text-sm">${day.depart}</span>`
      : `<span class="text-slate-300 font-mono text-xs">--</span>`;

    const weatherCellHtml = WeatherModule.renderQuickGlanceWeatherCell(day);

    rowsHtml += `
      <tr class="border-b border-slate-100 hover:bg-rose-50/30 transition">
        <td class="py-4 px-3.5 whitespace-nowrap align-top">
          <div class="font-black text-slate-900 text-sm md:text-base">
            ${day.date.replace(/^20\d{2}\//, '')} <span class="text-slate-500 font-semibold text-xs md:text-sm">(${day.weekday})</span>
          </div>
          <div class="text-xs text-rose-600 font-extrabold mt-0.5">Day ${day.dayNumber}</div>
        </td>
        <td class="py-4 px-3.5 align-top">
          ${portBadge}
          ${skipRiskBadge ? `<div class="mt-1">${skipRiskBadge}</div>` : ''}
          ${day.highlight ? `<div class="text-[11px] text-slate-500 mt-1 line-clamp-2 max-w-xs">${day.highlight}</div>` : ''}
        </td>
        <td class="py-4 px-3 text-center whitespace-nowrap align-top">
          ${arriveHtml}
        </td>
        <td class="py-4 px-3 text-center whitespace-nowrap align-top">
          ${departHtml}
        </td>
        <td class="py-4 px-3.5 align-top min-w-[320px]">
          ${weatherCellHtml}
        </td>
      </tr>
    `;
  });

  // スマホ縦画面専用: カードフィードHTML生成
  let mobileCardsHtml = '';
  schedule.forEach((day) => {
    const isSea = day.type === 'sea';
    const isDep = day.type === 'departure';
    const isArr = day.type === 'arrival';
    const skipRiskBadge = !isSea ? WeatherModule.renderPortSkipRiskBadge(day, true) : '';

    let portBadgeMobile = `<span class="font-black text-slate-900 text-sm">${day.port}</span>`;
    if (isSea) {
      portBadgeMobile = `<span class="font-bold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-xl border border-sky-200 text-xs inline-flex items-center gap-1 shadow-2xs">🌊 終日クルージング</span>`;
    } else if (isDep) {
      portBadgeMobile = `<span class="font-extrabold text-emerald-900 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200 text-xs inline-flex items-center gap-1 shadow-2xs">${day.port} <span class="text-[10px] text-emerald-600 font-bold">(出港)</span></span>`;
    } else if (isArr) {
      portBadgeMobile = `<span class="font-extrabold text-indigo-900 bg-indigo-50 px-2.5 py-1 rounded-xl border border-indigo-200 text-xs inline-flex items-center gap-1 shadow-2xs">${day.port} <span class="text-[10px] text-indigo-600 font-bold">(帰港)</span></span>`;
    }

    const arriveMobile = day.arrive !== '--:--'
      ? `<span class="font-mono font-black text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200 text-xs">${day.arrive}</span>`
      : `<span class="text-slate-300 font-mono text-xs">--:--</span>`;

    const departMobile = day.depart !== '--:--'
      ? `<span class="font-mono font-black text-blue-800 bg-blue-50 px-2 py-0.5 rounded-lg border border-blue-200 text-xs">${day.depart}</span>`
      : `<span class="text-slate-300 font-mono text-xs">--:--</span>`;

    const weatherMobileHtml = WeatherModule.renderMobileWeatherStrip(day);
    const waveText = day.weather?.waveInfo || '';

    mobileCardsHtml += `
      <div class="bg-white rounded-3xl p-4 shadow-sm border border-slate-200/90 space-y-3">
        <!-- カード上部: 日付 ＆ 寄港地 -->
        <div class="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div class="flex items-center gap-2">
            <span class="px-2.5 py-0.5 rounded-xl bg-rose-600 text-white font-black text-xs shadow-2xs">
              Day ${day.dayNumber}
            </span>
            <div class="font-black text-slate-900 text-sm">
              ${day.date.replace(/^20\d{2}\//, '')} <span class="text-slate-500 font-bold text-xs">(${day.weekday})</span>
            </div>
          </div>
          <div>
            ${portBadgeMobile}
          </div>
        </div>

        <!-- 入港・出港タイムバナー (寄港日のみ) -->
        ${!isSea ? `
        <div class="grid grid-cols-2 gap-2 bg-slate-50/80 p-2.5 rounded-2xl border border-slate-100 text-xs">
          <div class="flex items-center justify-between">
            <span class="text-[11px] text-slate-500 font-bold flex items-center gap-1"><i data-lucide="log-in" class="w-3.5 h-3.5 text-emerald-600"></i> 入港 (ETA)</span>
            ${arriveMobile}
          </div>
          <div class="flex items-center justify-between border-l border-slate-200 pl-2">
            <span class="text-[11px] text-slate-500 font-bold flex items-center gap-1"><i data-lucide="log-out" class="w-3.5 h-3.5 text-blue-600"></i> 出港 (ETD)</span>
            ${departMobile}
          </div>
        </div>
        ` : ''}

        <!-- 2時間おき横スクロールウェザーストリップ -->
        <div>
          ${weatherMobileHtml}
        </div>

        <!-- 波高 ＆ 抜港リスク ＆ 寄港地ハイライト -->
        ${(waveText || skipRiskBadge || day.highlight) ? `
        <div class="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
          <div class="flex items-center gap-2 flex-wrap">
            ${waveText ? `
              <div class="text-[11px] text-slate-600 font-bold flex items-center gap-1 bg-sky-50 px-2 py-0.5 rounded-lg border border-sky-100 w-fit">
                <i data-lucide="waves" class="w-3.5 h-3.5 text-cyan-600"></i> 波高: ${waveText}
              </div>
            ` : ''}
            ${skipRiskBadge}
          </div>
          ${day.highlight ? `
            <p class="text-[11px] text-slate-500 leading-relaxed">${day.highlight}</p>
          ` : ''}
        </div>
        ` : ''}
      </div>
    `;
  });

  const providerBadge = `<span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-800 border border-rose-200 flex items-center gap-1.5 shadow-2xs">
      <i data-lucide="sun" class="w-3.5 h-3.5 text-rose-600"></i>
      <span>Yahoo!天気: <b class="font-mono text-rose-900">${itinerary?.weatherReportDisplay || itinerary?.weatherFetchedAt || '最新'}</b></span>
      ${itinerary?.isFromCache ? '<span class="text-[10px] bg-slate-200 text-slate-600 px-1.5 py-0.2 rounded font-bold">キャッシュ</span>' : '<span class="text-[10px] bg-rose-100 text-rose-800 border border-rose-300 px-1.5 py-0.2 rounded font-bold">最新取得</span>'}
    </span>`;

  const countdownBadge = getCruiseCountdownBadge(itinerary?.departureDate, itinerary?.totalDays || schedule.length);

  container.innerHTML = `
    <div class="glass-card rounded-3xl p-4 md:p-7 shadow-lg border-2 border-rose-200/90 bg-white">
      <!-- ヘッダー情報バナー -->
      <div class="border-b border-slate-100 pb-4 mb-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="flex flex-wrap items-center gap-2 mb-1.5">
              <!-- 出発カウントダウン -->
              ${countdownBadge}

              <!-- 気象データ取得日時＆提供元バッジ -->
              ${providerBadge}

              <!-- 気象庁版へのショートカットリンク -->
              <a href="./" class="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 flex items-center gap-1 transition shadow-2xs">
                <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i>
                <span>🇯🇵 気象庁版に戻る</span>
              </a>
            </div>
            <h2 class="text-xl md:text-2xl font-black text-slate-900 tracking-tight">${itinerary?.title || "MSCベリッシマ クルーズ航路・Yahoo!気象概要"}</h2>
            <p class="text-xs text-slate-500 mt-0.5 font-semibold">🚢 ${ship.name || "MSCベリッシマ (MSC Bellissima)"} | ${ship.tonnage || "171,598トン"} | ${ship.company || "MSCクルーズ"}</p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <!-- 最新気象再取得ボタン -->
            <button onclick="refreshWeatherData()" class="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white transition flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer">
              <i data-lucide="refresh-cw" class="w-4 h-4"></i> 最新の天気を再取得
            </button>
            <button onclick="shareItinerary()" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white transition flex items-center gap-1.5 shadow-sm cursor-pointer">
              <i data-lucide="share-2" class="w-4 h-4"></i> 共有
            </button>
          </div>
        </div>

        <!-- ルート・日程サマリーピル -->
        <div class="grid grid-cols-1 md:grid-cols-12 gap-3 mt-3.5 pt-3 border-t border-slate-100/80 text-xs text-slate-600">
          <div class="md:col-span-4 flex items-center gap-2 bg-rose-50/70 p-2.5 rounded-xl border border-rose-100">
            <i data-lucide="calendar" class="w-4 h-4 text-rose-600 shrink-0"></i>
            <div>
              <span class="text-[10px] text-slate-400 block font-semibold">出発日・日程</span>
              <b class="text-slate-900 text-xs md:text-sm">${itinerary?.departureDate || '2027-01-03'} 出発 (${itinerary?.nights || schedule.length - 1}泊${itinerary?.totalDays || schedule.length}日)</b>
            </div>
          </div>
          <div class="md:col-span-8 flex items-center gap-2 bg-slate-50/80 p-2.5 rounded-xl border border-slate-100">
            <i data-lucide="navigation" class="w-4 h-4 text-emerald-600 shrink-0"></i>
            <div class="truncate">
              <span class="text-[10px] text-slate-400 block font-semibold">寄港地ルート</span>
              <b class="text-slate-900 text-xs md:text-sm truncate block">${uniquePorts}</b>
            </div>
          </div>
        </div>
      </div>

      <!-- MSCベリッシマ 2027/1/3 那覇発着 重要チェック＆準備パネル -->
      <div class="bg-gradient-to-r from-rose-500/10 via-amber-500/5 to-rose-500/10 border-2 border-rose-300/70 rounded-2xl p-4 md:p-5 shadow-sm text-slate-800 space-y-3 mb-5">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-rose-200/60 pb-2.5">
          <div class="flex items-center gap-2">
            <span class="p-1.5 px-2.5 rounded-xl bg-rose-600 text-white font-black text-xs shadow-xs flex items-center gap-1">
              <i data-lucide="clipboard-check" class="w-4 h-4"></i> 乗船前・寄港地チェック
            </span>
            <span class="font-extrabold text-xs md:text-sm text-slate-900">
              🛳️ MSCベリッシマ 2027/1/3 那覇発着 重要ポイント
            </span>
          </div>
          <div class="flex flex-wrap gap-2">
            <button onclick="switchTab('radar')" class="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs transition flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer">
              <i data-lucide="wind" class="w-3.5 h-3.5"></i> 海況・風レーダー ➔
            </button>
            <button onclick="switchTab('guide')" class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer">
              <i data-lucide="compass" class="w-3.5 h-3.5"></i> 寄港地＆船内ガイド ➔
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div class="bg-white/90 p-3 rounded-xl border border-rose-200/80 space-y-1">
            <span class="font-bold text-slate-900 block flex items-center gap-1 text-[11px] text-rose-900">
              <i data-lucide="map-pin" class="w-3.5 h-3.5 text-rose-600"></i> 📍 那覇港 乗下船バース注意
            </span>
            <p class="text-slate-700 text-[11px] leading-relaxed">
              若狭バースではなく <b>「那覇港 第2クルーズバース（新港ふ頭12号岸壁）」</b>発着。タクシー運転手へは「新港ふ頭の大型クルーズ船乗り場」とお伝えください。
            </p>
          </div>

          <div class="bg-white/90 p-3 rounded-xl border border-rose-200/80 space-y-1">
            <span class="font-bold text-slate-900 block flex items-center gap-1 text-[11px] text-rose-900">
              <i data-lucide="file-check" class="w-3.5 h-3.5 text-emerald-600"></i> 🇹🇼 台湾入国 (基隆) 必須準備
            </span>
            <p class="text-slate-700 text-[11px] leading-relaxed">
              紙の入国カードは廃止。<b>12/30（到着7日前）〜</b> オンライン入国カード (TWAC) のWeb登録必須（船舶: <code>MSC BELLISSIMA</code>）。各港下船時は<b>パスポートコピー</b>必須＆台湾は<b>時差-1時間</b>。
            </p>
          </div>

          <div class="bg-white/90 p-3 rounded-xl border border-rose-200/80 space-y-1">
            <span class="font-bold text-slate-900 block flex items-center gap-1 text-[11px] text-rose-900">
              <i data-lucide="waves" class="w-3.5 h-3.5 text-cyan-600"></i> 🌊 1月の海況・服装ポイント
            </span>
            <p class="text-slate-700 text-[11px] leading-relaxed">
              冬の沖縄・先島・台湾北部は<b>北東季節風</b>により洋上波高2.0〜3.0mになりやすく、基隆は雨が多い季節です。防風アウター・折りたたみ傘・酔い止めをご用意ください。
            </p>
          </div>
        </div>
      </div>

      <!-- 気象予報の切替仕様に関する注記 -->
      <div class="mb-4 px-3.5 py-2.5 rounded-xl bg-rose-50/50 border border-rose-200/70 text-[11px] text-slate-600 flex items-start gap-2 leading-relaxed">
        <i data-lucide="info" class="w-4 h-4 text-rose-500 shrink-0 mt-0.5"></i>
        <span>
          <b>気象予報の仕様について:</b> Yahoo!天気 Web の週間予報は<b>7日先まで</b>のため、8〜16日先の期間は <b>Open-Meteo 長期予報</b> で補完しています（Yahoo!天気アプリ限定の「17日間天気」とは予報モデルが異なるため数値に差が出る場合があります）。各寄港地の<b>7日前</b>に入ると順次、Yahoo!天気の公式週間予報へ自動で切り替わります。
        </span>
      </div>

      <!-- 1. デスクトップ・PC用 テーブル表示 (md以上) -->
      <div class="hidden md:block overflow-x-auto">
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="bg-slate-50/90 text-slate-700 border-b-2 border-slate-200 font-extrabold text-xs">
              <th class="py-3 px-3.5 whitespace-nowrap">日付・曜日</th>
              <th class="py-3 px-3.5 whitespace-nowrap">寄港地</th>
              <th class="py-3 px-3 text-center whitespace-nowrap">入港 (ETA)</th>
              <th class="py-3 px-3 text-center whitespace-nowrap">出港 (ETD)</th>
              <th class="py-3 px-3.5 min-w-[700px]">Yahoo! JAPAN 天気・災害 / 台湾CWA 時間帯別予報（07:00 〜 19:00）</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>

      <!-- 2. スマホ縦画面用 カードフィード (<md) -->
      <div class="block md:hidden space-y-3.5">
        <div class="flex items-center justify-between text-xs font-bold text-slate-500 px-1 mb-1">
          <span class="flex items-center gap-1"><i data-lucide="smartphone" class="w-3.5 h-3.5 text-rose-600"></i> 日程別・Yahoo!天気カード</span>
          <span class="text-[10px] text-rose-600 font-semibold">👉 横にスクロールして各時間を確認</span>
        </div>
        ${mobileCardsHtml}
      </div>
    </div>
  `;
}
