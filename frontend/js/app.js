/**
 * CruiseNavi Japan Main Application (公式厳格検証 ＆ コピペ手動取込対応版)
 */

const AppState = {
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
    ? "bg-emerald-600 text-white shadow-xl" 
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
function showWeatherLoading(title = "気象庁 (JMA) 天気情報を取得中", desc = "各寄港地の最新気象データ・時間帯別予報・海況を照合しています...") {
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

// ユーザー操作による気象庁最新予報の強制再取得
async function refreshWeatherData() {
  showWeatherLoading(
    "気象庁 (JMA) 最新予報を再取得中",
    "各寄港地のリアルタイム天気予報・降水確率・海況を同期しています..."
  );
  try {
    const cruiseId = AppState.currentItinerary?.cruiseId || 'msc_2027_0103';
    await fetchItinerary(cruiseId, true);
    showToast("✅ 気象庁 (JMA) の最新予報に更新しました", "success");
  } finally {
    hideWeatherLoading();
    if (window.lucide) lucide.createIcons();
  }
}

// 初期ロード
document.addEventListener('DOMContentLoaded', async () => {
  setupEventListeners();

  // 1. 先行アクセス履歴（ローカルキャッシュ）の確認
  let hasLocalCache = false;
  try {
    const localCached = localStorage.getItem('cruise_itinerary');
    if (localCached) {
      const parsedItinerary = JSON.parse(localCached);
      if (parsedItinerary && parsedItinerary.schedule && parsedItinerary.schedule.length > 0) {
        AppState.currentItinerary = parsedItinerary;
        renderItinerary(parsedItinerary);
        hasLocalCache = true;
      }
    }
  } catch (e) {
    console.warn('Failed to load local cache:', e);
  }

  // 2. 先行キャッシュがない場合はローディングダイアログを表示
  if (!hasLocalCache) {
    showWeatherLoading("気象庁 (JMA) 天気情報を取得中", "航路日程と各寄港地の最新気象データを読み込んでいます...");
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
  const shipSelect = document.getElementById('ship-select');
  const customShipContainer = document.getElementById('custom-ship-container');
  const officialCruiseContainer = document.getElementById('official-cruise-container');
  const officialCruiseSelect = document.getElementById('official-cruise-select');
  const departureDateInput = document.getElementById('departure-date');

  if (shipSelect) {
    shipSelect.addEventListener('change', async (e) => {
      const val = e.target.value;
      if (val === 'custom') {
        if (customShipContainer) customShipContainer.classList.remove('hidden');
        if (officialCruiseContainer) officialCruiseContainer.classList.add('hidden');
      } else {
        if (customShipContainer) customShipContainer.classList.add('hidden');
        if (officialCruiseContainer) officialCruiseContainer.classList.remove('hidden');
        await updateOfficialCruiseOptions(val);
      }
    });
  }

  // 公式実運航リスト選択時、出発日カレンダーを自動同期
  if (officialCruiseSelect) {
    officialCruiseSelect.addEventListener('change', (e) => {
      const cruiseId = e.target.value;
      const found = AppState.availableCruises.find(c => c.id === cruiseId);
      if (found && departureDateInput) {
        departureDateInput.value = found.departureDate;
      }
    });
  }

  // 検索ボタン
  const searchBtn = document.getElementById('search-btn');
  if (searchBtn) {
    searchBtn.addEventListener('click', () => {
      fetchItinerary();
    });
  }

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
  AppState.activeTab = tabName;

  document.querySelectorAll('[data-tab]').forEach(btn => {
    const isCurrent = btn.getAttribute('data-tab') === tabName;
    if (isCurrent) {
      btn.className = "px-3.5 py-2 rounded-xl text-xs md:text-sm font-bold bg-blue-600 text-white shadow-md transition flex items-center gap-1.5";
    } else {
      btn.className = "px-3.5 py-2 rounded-xl text-xs md:text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10 transition flex items-center gap-1.5";
    }
  });

  document.querySelectorAll('[data-mob-tab]').forEach(btn => {
    const isCurrent = btn.getAttribute('data-mob-tab') === tabName;
    if (isCurrent) {
      btn.classList.add('text-blue-600', 'font-bold');
      btn.classList.remove('text-slate-400');
    } else {
      btn.classList.remove('text-blue-600', 'font-bold');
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

  if (tabName === 'itinerary' && cruiseMap) {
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
      AppState.ships = data.ships;
      renderShipOptions(data.ships);
    }
  } catch (e) {
    console.error('Failed to load ships:', e);
  }
}

function renderShipOptions(ships) {
  const select = document.getElementById('ship-select');
  if (!select) return;

  select.innerHTML = '';
  ships.forEach((s) => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = `${s.name} (${s.company})`;
    if (s.id === 'msc_bellissima') opt.selected = true;
    select.appendChild(opt);
  });

  const customOpt = document.createElement('option');
  customOpt.value = 'custom';
  customOpt.textContent = '✏️ 自由入力 (その他の船名を指定)';
  select.appendChild(customOpt);
}

async function updateOfficialCruiseOptions(shipId) {
  const select = document.getElementById('official-cruise-select');
  const departureDateInput = document.getElementById('departure-date');
  if (!select) return;

  try {
    const data = await CruiseStaticApi.request(`api/available-cruises?shipId=${encodeURIComponent(shipId)}`);
    if (data.success && data.cruises) {
      AppState.availableCruises = data.cruises;
      select.innerHTML = '';

      if (data.cruises.length === 0) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = '※ 現在登録されている公式日程はありません';
        select.appendChild(opt);
        return;
      }

      data.cruises.forEach((c, idx) => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = `📅 ${c.departureDate}発 (${c.nights}泊) - ${c.title}`;
        if (idx === 0) {
          opt.selected = true;
          if (departureDateInput) departureDateInput.value = c.departureDate;
        }
        select.appendChild(opt);
      });
    }
  } catch (e) {
    console.error('Failed to load official cruises:', e);
  }
}

async function loadPortsData() {
  try {
    const data = await CruiseStaticApi.request('api/ports');
    if (data.success && data.ports) {
      AppState.portsData = data.ports;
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
  const shipSelect = document.getElementById('ship-select');
  const customShipInput = document.getElementById('custom-ship-name');
  const departureDateInput = document.getElementById('departure-date');
  const officialCruiseSelect = document.getElementById('official-cruise-select');
  const loadingIndicator = document.getElementById('loading-indicator');

  let shipName = "MSCベリッシマ";
  if (shipSelect) {
    if (shipSelect.value === 'custom') {
      shipName = customShipInput ? customShipInput.value.trim() : "";
    } else {
      const found = AppState.ships.find(s => s.id === shipSelect.value);
      shipName = found ? found.name : shipSelect.options[shipSelect.selectedIndex]?.text || "MSCベリッシマ";
    }
  }

  let departureDate = departureDateInput ? departureDateInput.value : "2027-01-03";
  let cruiseId = forceCruiseId || AppState.currentItinerary?.cruiseId || 'msc_2027_0103';
  if (!forceCruiseId && officialCruiseSelect && shipSelect && shipSelect.value !== 'custom') {
    const selCruise = AppState.availableCruises.find(c => c.id === officialCruiseSelect.value);
    if (selCruise && selCruise.departureDate === departureDate) {
      cruiseId = selCruise.id;
    }
  }

  if (loadingIndicator) loadingIndicator.classList.remove('hidden');

  try {
    const data = await CruiseStaticApi.request('api/itinerary', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shipName: shipName,
        departureDate: departureDate,
        cruiseId: cruiseId,
        forceRefresh: forceRefresh
      })
    });
    if (data.success) {
      if (data.found && data.itinerary) {
        AppState.currentItinerary = data.itinerary;
        try {
          localStorage.setItem('cruise_itinerary', JSON.stringify(data.itinerary));
        } catch (e) {
          console.warn('LocalStorage save failed:', e);
        }
        renderItinerary(data.itinerary);
        if (window.lucide) lucide.createIcons();
      } else {
        renderNotFoundMessage(data.data, shipName, departureDate);
      }
    }
  } catch (e) {
    console.error('Fetch itinerary failed:', e);
    if (forceRefresh) {
      alert('最新気象情報の取得に失敗しました。通信状況をご確認ください。');
    }
  } finally {
    if (loadingIndicator) loadingIndicator.classList.add('hidden');
  }
}

function renderNotFoundMessage(data, shipName, departureDate) {
  const summaryContainer = document.getElementById('cruise-summary-container');
  const timelineContainer = document.getElementById('timeline-cards-container');
  if (!summaryContainer || !timelineContainer) return;

  summaryContainer.innerHTML = `
    <div class="bg-amber-50 border-2 border-amber-300 rounded-3xl p-6 md:p-8 shadow-md">
      <div class="flex items-start gap-4">
        <div class="p-3 bg-amber-100 text-amber-800 rounded-2xl shrink-0">
          <i data-lucide="alert-triangle" class="w-8 h-8"></i>
        </div>
        <div class="space-y-3 flex-1">
          <div class="flex items-center gap-2">
            <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-200 text-amber-900">公式運航日程が見つかりません</span>
            <span class="text-xs text-amber-700">【推測・自動生成を行わないモード】</span>
          </div>
          <h3 class="text-xl font-extrabold text-slate-900">
            指定された出発日（${departureDate}）の「${shipName}」は公式掲載がありません
          </h3>
          <p class="text-sm text-slate-700 leading-relaxed">
            クルーズ会社の公式サイトおよび日本国内のクルーズ専業旅行社に掲載されている実運航スケジュールと一致しませんでした。
            <br><b>※正確性を担保するため、架空の行程の自動推測は行いません。</b>
          </p>

          ${data && data.availableOfficialDates && data.availableOfficialDates.length > 0 ? `
            <div class="mt-4 pt-4 border-t border-amber-200">
              <h4 class="font-bold text-slate-900 text-sm mb-2 flex items-center gap-1.5">
                <i data-lucide="calendar-check" class="w-4 h-4 text-emerald-600"></i>
                現在掲載されている「${shipName}」の公式実運航日程から選択してください:
              </h4>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
                ${data.availableOfficialDates.map(item => `
                  <button onclick="selectOfficialDate('${item.id}', '${item.date}')" class="text-left p-3 rounded-xl bg-white border border-amber-200 hover:border-blue-500 hover:shadow-md transition group">
                    <div class="flex items-center justify-between text-xs font-bold text-blue-600 mb-1">
                      <span>📅 出発日: ${item.date} (${item.nights}泊)</span>
                      <span class="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] group-hover:bg-blue-600 group-hover:text-white transition">この日程を表示 ➔</span>
                    </div>
                    <div class="text-xs font-semibold text-slate-800">${item.title}</div>
                    <div class="text-[10px] text-slate-400 mt-1">情報元: ${item.source}</div>
                  </button>
                `).join('')}
              </div>
            </div>
          ` : `
            <div class="p-3 bg-white rounded-xl border border-amber-200 text-xs text-slate-600">
              他の客船（ダイヤモンド・プリンセス、MSCベリッシマ、飛鳥II等）の公式運航リストからお選びいただくか、上記ボタンからテキストを貼り付けてください。
            </div>
          `}
        </div>
      </div>
    </div>
  `;

  timelineContainer.innerHTML = `
    <div class="text-center py-12 bg-white rounded-3xl border border-slate-200 p-8 shadow-xs">
      <i data-lucide="search-x" class="w-12 h-12 text-slate-300 mx-auto mb-3"></i>
      <h4 class="font-bold text-slate-700 text-base">行程データは表示されません</h4>
      <p class="text-xs text-slate-500 mt-1">上部の実運航スケジュール一覧から日付を選択するか、「コピペ取込」ボタンをご利用ください。</p>
    </div>
  `;

  if (window.lucide) lucide.createIcons();
}

function selectOfficialDate(cruiseId, dateStr) {
  const dateInput = document.getElementById('departure-date');
  const cruiseSelect = document.getElementById('official-cruise-select');
  if (dateInput) dateInput.value = dateStr;
  if (cruiseSelect) cruiseSelect.value = cruiseId;
  fetchItinerary(cruiseId);
}

function renderItinerary(itinerary) {
  // 1. 【トップ画面】日付・天気・寄港地・入港・出港 クイック概要パネル
  renderQuickGlancePanel(itinerary.schedule, itinerary);

  // 2. 航路マップ描画
  if (typeof MapModule !== 'undefined' && document.getElementById('map')) {
    MapModule.renderRoute(itinerary.schedule, itinerary.ship?.name);
  }

  // 3. 寄港地ガイド（今回のクルーズの寄港地のみに更新）
  ToolsModule.renderPortGuidesForItinerary(itinerary.schedule, AppState.portsData);

  // 4. 家計簿・ドレスコード計算機
  ToolsModule.renderExpenseCalculator(itinerary.nights, itinerary.ship?.company);
  ToolsModule.renderDressCodeGuide();

  // 5. フッターのプロバイダバッジ更新
  const provBadge = document.getElementById('active-provider-badge');
  if (provBadge) {
    provBadge.className = 'font-mono bg-blue-50 text-blue-800 px-2.5 py-1 rounded-lg border border-blue-200 font-bold';
    provBadge.textContent = '気象データ: JMA (気象庁公式) / 台湾CWA';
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
    return `<span class="px-3 py-1 rounded-full text-xs font-black bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-xs">🎉 出発まであと ${diffDays} 日</span>`;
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
      <tr class="border-b border-slate-100 hover:bg-blue-50/30 transition">
        <td class="py-4 px-3.5 whitespace-nowrap align-top">
          <div class="font-black text-slate-900 text-sm md:text-base">
            ${day.date.replace(/^20\d{2}\//, '')} <span class="text-slate-500 font-semibold text-xs md:text-sm">(${day.weekday})</span>
          </div>
          <div class="text-xs text-blue-600 font-extrabold mt-0.5">Day ${day.dayNumber}</div>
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

  // スマホ縦画面専用: Yahoo!天気風 カードフィードHTML生成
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
            <span class="px-2.5 py-0.5 rounded-xl bg-blue-600 text-white font-black text-xs shadow-2xs">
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

        <!-- Yahoo!天気風 2時間おき横スクロールウェザーストリップ -->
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

    const providerBadge = `<span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-50 text-sky-800 border border-sky-200 flex items-center gap-1.5 shadow-2xs">
        <i data-lucide="cloud-sun" class="w-3.5 h-3.5 text-blue-600"></i>
        <span>気象庁 (JMA): <b class="font-mono text-blue-900">${itinerary?.weatherReportDisplay || itinerary?.weatherFetchedAt || '最新'}</b></span>
        ${itinerary?.isFromCache ? '<span class="text-[10px] bg-slate-200 text-slate-600 px-1.5 py-0.2 rounded font-bold">キャッシュ</span>' : '<span class="text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-300 px-1.5 py-0.2 rounded font-bold">最新取得</span>'}
      </span>`;

  const countdownBadge = getCruiseCountdownBadge(itinerary?.departureDate, itinerary?.totalDays || schedule.length);

  container.innerHTML = `
    <div class="glass-card rounded-3xl p-4 md:p-7 shadow-lg border-2 border-blue-200/90 bg-white">
      <!-- ヘッダー情報バナー -->
      <div class="border-b border-slate-100 pb-4 mb-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="flex flex-wrap items-center gap-2 mb-1.5">
              <!-- 出発カウントダウン -->
              ${countdownBadge}

              <!-- 気象データ取得日時＆提供元バッジ -->
              ${providerBadge}

              <!-- Yahoo!天気版へのショートカットリンク -->
              <a href="yahoo.html" class="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 flex items-center gap-1 transition shadow-2xs">
                <span>🔴 Yahoo!天気版</span>
                <i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>
              </a>
            </div>
            <h2 class="text-xl md:text-2xl font-black text-slate-900 tracking-tight">${itinerary?.title || "MSCベリッシマ クルーズ航路・気象クイック概要"}</h2>
            <p class="text-xs text-slate-500 mt-0.5 font-semibold">🚢 ${ship.name || "MSCベリッシマ (MSC Bellissima)"} | ${ship.tonnage || "171,598トン"} | ${ship.company || "MSCクルーズ"}</p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <!-- 最新気象再取得ボタン -->
            <button onclick="refreshWeatherData()" class="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-500 hover:to-teal-500 text-white transition flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer">
              <i data-lucide="refresh-cw" class="w-4 h-4"></i> 最新の天気を再取得
            </button>
            <button onclick="shareItinerary()" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white transition flex items-center gap-1.5 shadow-sm cursor-pointer">
              <i data-lucide="share-2" class="w-4 h-4"></i> 共有
            </button>
          </div>
        </div>

        <!-- ルート・日程サマリーピル -->
        <div class="grid grid-cols-1 md:grid-cols-12 gap-3 mt-3.5 pt-3 border-t border-slate-100/80 text-xs text-slate-600">
          <div class="md:col-span-4 flex items-center gap-2 bg-blue-50/70 p-2.5 rounded-xl border border-blue-100">
            <i data-lucide="calendar" class="w-4 h-4 text-blue-600 shrink-0"></i>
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
      <div class="bg-gradient-to-r from-sky-500/10 via-blue-500/5 to-teal-500/10 border-2 border-sky-300/70 rounded-2xl p-4 md:p-5 shadow-sm text-slate-800 space-y-3 mb-5">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-sky-200/60 pb-2.5">
          <div class="flex items-center gap-2">
            <span class="p-1.5 px-2.5 rounded-xl bg-blue-600 text-white font-black text-xs shadow-xs flex items-center gap-1">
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
          <div class="bg-white/90 p-3 rounded-xl border border-sky-200/80 space-y-1">
            <span class="font-bold text-slate-900 block flex items-center gap-1 text-[11px] text-blue-900">
              <i data-lucide="map-pin" class="w-3.5 h-3.5 text-rose-600"></i> 📍 那覇港 乗下船バース注意
            </span>
            <p class="text-slate-700 text-[11px] leading-relaxed">
              若狭バースではなく <b>「那覇港 第2クルーズバース（新港ふ頭12号岸壁）」</b>発着。タクシー運転手へは「新港ふ頭の大型クルーズ船乗り場」とお伝えください。
            </p>
          </div>

          <div class="bg-white/90 p-3 rounded-xl border border-sky-200/80 space-y-1">
            <span class="font-bold text-slate-900 block flex items-center gap-1 text-[11px] text-blue-900">
              <i data-lucide="file-check" class="w-3.5 h-3.5 text-emerald-600"></i> 🇹🇼 台湾入国 (基隆) 必須準備
            </span>
            <p class="text-slate-700 text-[11px] leading-relaxed">
              紙の入国カードは廃止。<b>12/30（到着7日前）〜</b> オンライン入国カード (TWAC) のWeb登録必須（船舶: <code>MSC BELLISSIMA</code>）。各港下船時は<b>パスポートコピー</b>必須＆台湾は<b>時差-1時間</b>。
            </p>
          </div>

          <div class="bg-white/90 p-3 rounded-xl border border-sky-200/80 space-y-1">
            <span class="font-bold text-slate-900 block flex items-center gap-1 text-[11px] text-blue-900">
              <i data-lucide="waves" class="w-3.5 h-3.5 text-cyan-600"></i> 🌊 1月の海況・服装ポイント
            </span>
            <p class="text-slate-700 text-[11px] leading-relaxed">
              冬の沖縄・先島・台湾北部は<b>北東季節風</b>により洋上波高2.0〜3.0mになりやすく、基隆は雨が多い季節です。防風アウター・折りたたみ傘・酔い止めをご用意ください。
            </p>
          </div>
        </div>
      </div>

      <!-- 気象予報の切替仕様に関する注記 -->
      <div class="mb-4 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600 flex items-start gap-2 leading-relaxed">
        <i data-lucide="info" class="w-4 h-4 text-blue-500 shrink-0 mt-0.5"></i>
        <span>
          <b>気象予報の仕様について:</b> 気象庁 (JMA) の週間予報は<b>7日先まで</b>のため、8〜16日先の期間は <b>Open-Meteo 長期予報</b> を表示しています（Yahoo!天気アプリの「17日間天気」とは予報モデルが異なるため数値に差が出る場合があります）。各寄港地の<b>7日前</b>に入ると順次、公式週間予報へ自動で切り替わります。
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
              <th class="py-3 px-3.5 min-w-[700px]">気象庁 (JMA) / 台湾CWA 時間帯別天気予報（07:00 〜 19:00）</th>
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
          <span class="flex items-center gap-1"><i data-lucide="smartphone" class="w-3.5 h-3.5 text-blue-600"></i> 日程別・時間帯天気カード</span>
          <span class="text-[10px] text-blue-600 font-semibold">👉 横にスクロールして各時間を確認</span>
        </div>
        ${mobileCardsHtml}
      </div>
    </div>
  `;
}

function renderCruiseSummaryHeader(itinerary) {
  const container = document.getElementById('cruise-summary-container');
  if (!container) return;

  const ship = itinerary.ship;
  const days = itinerary.schedule || [];
  const portsList = days
    .filter(d => d.type === 'port' || d.type === 'departure' || d.type === 'arrival')
    .map(d => d.port);
  const uniquePorts = [...new Set(portsList)].join(' ➔ ');

  container.innerHTML = `
    <div class="glass-dark text-white rounded-3xl p-6 md:p-8 shadow-xl relative overflow-hidden">
      <div class="absolute -right-10 -bottom-10 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
      
      <div class="relative z-10">
        <!-- ヘッダーバッジ -->
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4 mb-4">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-bold text-teal-300">${ship.name || ""} (${ship.company || ""})</span>
            </div>
            <h2 class="text-2xl md:text-3xl font-extrabold text-white mt-1.5">${itinerary.title}</h2>
          </div>
          
          <div class="flex items-center gap-2">
            <button onclick="shareItinerary()" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white transition flex items-center gap-1.5 shadow-sm">
              <i data-lucide="share-2" class="w-4 h-4"></i> 共有
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="bg-white/5 rounded-2xl p-3.5 border border-white/10">
            <div class="text-xs text-slate-300 flex items-center gap-1 mb-1">
              <i data-lucide="calendar" class="w-3.5 h-3.5 text-blue-400"></i> 出発日・日程
            </div>
            <div class="font-bold text-sm md:text-base text-white">${itinerary.departureDate} 出発 (${itinerary.nights}泊${itinerary.totalDays}日)</div>
          </div>

          <div class="bg-white/5 rounded-2xl p-3.5 border border-white/10 md:col-span-2">
            <div class="text-xs text-slate-300 flex items-center gap-1 mb-1">
              <i data-lucide="navigation" class="w-3.5 h-3.5 text-emerald-400"></i> 寄港地ルート
            </div>
            <div class="font-bold text-xs md:text-sm text-white truncate">${uniquePorts}</div>
          </div>
        </div>

        <div class="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
          <div class="flex items-center gap-1.5 text-teal-300">
            <i data-lucide="shield-check" class="w-4 h-4"></i>
            <span><b>情報元:</b> ${itinerary.source || "クルーズ会社公式日程表"}</span>
          </div>
          ${itinerary.sourceUrl ? `
            <a href="${itinerary.sourceUrl}" target="_blank" rel="noopener noreferrer" class="text-blue-300 hover:text-white underline text-[11px]">
              公式サイトを開く ➔
            </a>
          ` : ''}
        </div>
      </div>
    </div>
  `;
}

function renderTimelineCards(schedule, source, sourceUrl, cruiseCode) {
  const container = document.getElementById('timeline-cards-container');
  if (!container) return;

  let html = `<div class="relative timeline-line space-y-4">`;

  schedule.forEach((day, index) => {
    const isSea = day.type === 'sea';
    const isDep = day.type === 'departure';
    const isArr = day.type === 'arrival';

    let badgeBg = 'bg-blue-600 text-white';
    let typeLabel = '寄港日';
    if (isSea) {
      badgeBg = 'bg-sky-500 text-white';
      typeLabel = '終日クルージング (Sea Day)';
    } else if (isDep) {
      badgeBg = 'bg-emerald-600 text-white';
      typeLabel = '乗船・出港日';
    } else if (isArr) {
      badgeBg = 'bg-indigo-600 text-white';
      typeLabel = '帰港・下船日';
    }

    const weatherHtml = WeatherModule.renderWeatherBadge(day.weather, day);

    html += `
      <div class="relative pl-12 md:pl-16">
        <div class="absolute left-0 top-3 flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-full ${badgeBg} font-extrabold text-xs md:text-sm shadow-md border-2 border-white ring-2 ring-slate-100 z-10">
          ${isSea ? '🌊' : day.dayNumber}
        </div>

        <div class="glass-card rounded-2xl p-4 md:p-5 shadow-sm border border-slate-200/90 transition hover:shadow-md">
          <div class="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2.5 mb-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="text-xs font-bold px-2 py-0.5 rounded-full ${badgeBg}">${typeLabel}</span>
                <span class="text-xs md:text-sm font-bold text-slate-700">${day.date} (${day.weekday})</span>
              </div>
              <h3 class="text-lg md:text-xl font-extrabold text-slate-900 mt-1 flex items-center gap-1.5">
                ${!isSea ? `<i data-lucide="map-pin" class="w-4 h-4 text-rose-500 inline"></i>` : ''}
                ${day.port}
              </h3>
            </div>

            <div class="flex flex-col items-end gap-1">
              ${!isSea ? `
                <div class="flex items-center gap-1.5 text-xs font-bold">
                  ${day.arrive !== '--:--' ? `<span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">入港 ${day.arrive}</span>` : ''}
                  ${day.depart !== '--:--' ? `<span class="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">出港 ${day.depart}</span>` : ''}
                </div>
              ` : ''}
              ${day.dress ? `
                <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200/80 flex items-center gap-1">
                  <i data-lucide="sparkles" class="w-3 h-3"></i> ${day.dress}
                </span>
              ` : ''}
            </div>
          </div>

          <div class="text-xs md:text-sm text-slate-700 mb-3 bg-slate-50/70 p-3 rounded-xl border border-slate-100">
            ${day.highlight}
          </div>

          <div class="mt-2">
            <div class="text-[11px] font-bold text-slate-500 mb-1 flex items-center justify-between">
              <span class="flex items-center gap-1"><i data-lucide="cloud-sun" class="w-3.5 h-3.5 text-blue-500"></i> 気象庁 (JMA) リアルタイム予報＆海況</span>
              ${day.weather && day.weather.matched ? `
                <button onclick="openWeatherModal(${index})" class="text-blue-600 hover:text-blue-800 text-[11px] font-semibold flex items-center gap-0.5">
                  詳細予報 <i data-lucide="chevron-right" class="w-3 h-3"></i>
                </button>
              ` : ''}
            </div>
            ${weatherHtml}
          </div>

          ${day.guide ? `
            <div class="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
              <span class="text-slate-500 text-[11px]">岸壁: ${day.guide.pier || '--'}</span>
              <button onclick="openPortGuideModal('${day.port}')" class="text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 text-xs">
                <i data-lucide="book-open" class="w-3.5 h-3.5"></i> 観光ガイドを見る
              </button>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  });

  html += `</div>`;
  container.innerHTML = html;
  if (window.lucide) lucide.createIcons();
}

function openWeatherModal(dayIndex) {
  const itinerary = AppState.currentItinerary;
  if (!itinerary || !itinerary.schedule || !itinerary.schedule[dayIndex]) return;

  const day = itinerary.schedule[dayIndex];
  const modal = document.getElementById('generic-modal');
  const modalBody = document.getElementById('generic-modal-body');
  const modalTitle = document.getElementById('generic-modal-title');

  if (!modal || !modalBody) return;

  modalTitle.textContent = `${day.port} (${day.date}) 気象詳細`;
  modalBody.innerHTML = WeatherModule.renderWeatherModalContent(day.weather, day.port);
  modal.classList.remove('hidden');
  if (window.lucide) lucide.createIcons();
}

function openPortGuideModal(portName) {
  const portInfo = AppState.portsData.find(p => p.name === portName || p.fullName.includes(portName));
  const guide = portInfo?.guide || PORT_GUIDE_DB[portName];

  const modal = document.getElementById('generic-modal');
  const modalBody = document.getElementById('generic-modal-body');
  const modalTitle = document.getElementById('generic-modal-title');

  if (!modal || !modalBody) return;

  modalTitle.textContent = `${portName} 寄港地ガイド`;
  if (!guide) {
    modalBody.innerHTML = `<p class="text-slate-500 text-center py-4">ガイド情報を取得できませんでした。</p>`;
  } else {
    modalBody.innerHTML = `
      <div class="space-y-4 text-xs md:text-sm text-slate-700">
        <div class="p-3 bg-blue-50 rounded-xl border border-blue-100">
          <h4 class="font-bold text-blue-900 text-base mb-1">${guide.title || portName}</h4>
          <p class="text-slate-600 text-xs"><b>岸壁:</b> ${guide.pier || '--'}</p>
        </div>

        <div>
          <b class="text-slate-900 block mb-1">🚌 市内・駅へのアクセス:</b>
          <p class="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-xs">${guide.access || '--'}</p>
        </div>

        ${guide.sightseeing ? `
          <div>
            <b class="text-slate-900 block mb-1">📸 おすすめ観光スポット:</b>
            <div class="flex flex-wrap gap-1.5">
              ${guide.sightseeing.map(s => `<span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-medium">${s}</span>`).join('')}
            </div>
          </div>
        ` : ''}

        ${guide.food ? `
          <div>
            <b class="text-slate-900 block mb-1">🍜 ご当地グルメ・名物:</b>
            <div class="flex flex-wrap gap-1.5">
              ${guide.food.map(f => `<span class="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200/60 text-xs font-medium">${f}</span>`).join('')}
            </div>
          </div>
        ` : ''}

        ${guide.tips ? `
          <div class="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-xs">
            💡 <b>旅のアドバイス:</b> ${guide.tips}
          </div>
        ` : ''}
      </div>
    `;
  }

  modal.classList.remove('hidden');
  if (window.lucide) lucide.createIcons();
}

function closeGenericModal() {
  const modal = document.getElementById('generic-modal');
  if (modal) modal.classList.add('hidden');
}

// ================= コピペ・手動取込モーダル処理 =================
function openPasteModal() {
  const modal = document.getElementById('paste-modal');
  if (modal) modal.classList.remove('hidden');
  if (window.lucide) lucide.createIcons();
}

function closePasteModal() {
  const modal = document.getElementById('paste-modal');
  if (modal) modal.classList.add('hidden');
}

function fillSampleUserCruise() {
  const textarea = document.getElementById('paste-textarea');
  if (textarea) {
    textarea.value = `27/01/03 那覇(沖縄) 午後7:00出港
27/01/04 石垣(沖縄) 午前9:00入港 / 午後7:00出港
27/01/05 基隆(台湾) 午前7:00入港 / 午後6:00出港
27/01/06 宮古島(沖縄) 午前8:00入港 / 午後6:00出港
27/01/07 那覇(沖縄) 午前7:00入港`;
  }
}

async function handleParsePastedText() {
  const textarea = document.getElementById('paste-textarea');
  const rawText = textarea ? textarea.value.trim() : "";
  if (!rawText) {
    alert("テキストを入力または貼り付けてください。");
    return;
  }

  const previewContainer = document.getElementById('paste-preview-container');
  const previewTable = document.getElementById('paste-preview-table');

  try {
    const res = await fetch('/api/parse-itinerary-text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rawText: rawText,
        shipName: "MSCベリッシマ (MSC Bellissima)"
      })
    });

    const data = await res.json();
    if (data.success && data.itinerary) {
      AppState.parsedCustomItinerary = data.itinerary;
      
      // プレビュー表示
      previewContainer.classList.remove('hidden');
      previewTable.innerHTML = data.itinerary.schedule.map((d, i) => `
        <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div class="flex items-center gap-2">
            <span class="w-6 h-6 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[10px]">${d.dayNumber}</span>
            <span class="font-bold text-slate-800">${d.date} (${d.weekday})</span>
            <span class="font-extrabold text-blue-700">${d.port}</span>
          </div>
          <div class="flex items-center gap-2">
            ${d.arrive !== '--:--' ? `<span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">入港 ${d.arrive}</span>` : ''}
            ${d.depart !== '--:--' ? `<span class="px-2 py-0.5 rounded bg-blue-50 text-blue-700">出港 ${d.depart}</span>` : ''}
          </div>
        </div>
      `).join('');

      if (window.lucide) lucide.createIcons();
    }
  } catch (e) {
    console.error("Text parse error:", e);
    alert("テキストの解析に失敗しました。形式をご確認ください。");
  }
}

function applyParsedItinerary() {
  if (!AppState.parsedCustomItinerary) return;

  AppState.currentItinerary = AppState.parsedCustomItinerary;
  renderItinerary(AppState.currentItinerary);
  closePasteModal();

  // フォームの日付と船名を同期
  const depInput = document.getElementById('departure-date');
  if (depInput) depInput.value = AppState.parsedCustomItinerary.departureDate;

  window.scrollTo({ top: 0, behavior: 'smooth' });
  alert("✨ 行程テキストの取り込みが完了しました！気象庁のリアルタイム天気とマップが反映されています。");
}

function shareItinerary() {
  if (navigator.share) {
    navigator.share({
      title: '☀️ クルーズ日和 - クルーズ旅行のしおり',
      text: `${AppState.currentItinerary?.ship.name} のクルーズ航路・行程表をチェック！`,
      url: window.location.href
    }).catch(() => {});
  } else {
    navigator.clipboard.writeText(window.location.href);
    alert('🔗 リンクをクリップボードにコピーしました！');
  }
}
