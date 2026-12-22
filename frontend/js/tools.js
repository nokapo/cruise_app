/**
 * Tools Module: 持ち物リスト、ドレスコードガイド、クルーズ家計簿・為替、旅のしおり印刷
 */

const STORAGE_KEYS = {
  PACKING: 'cruise_packing_list_msc2027_v1',
  PACKING_CHECKED: 'cruise_packing_checked_msc2027_v1',
  PACKING_CUSTOM: 'cruise_packing_custom_msc2027_v1',
  EXPENSES: 'cruise_expenses_msc2027_v1',
  ACTIVE_CRUISE: 'cruise_active_itinerary_msc2027_v1'
};

const ToolsModule = {
  _currentCategories: null,

  // ================= 1. 持ち物チェックリスト =================
  initPackingList(defaultCategories) {
    let savedFull = localStorage.getItem(STORAGE_KEYS.PACKING);
    let savedCheckedRaw = localStorage.getItem(STORAGE_KEYS.PACKING_CHECKED);
    let checkedMap = {};
    if (savedCheckedRaw) {
      try {
        checkedMap = JSON.parse(savedCheckedRaw);
      } catch (e) {
        checkedMap = {};
      }
    }

    let categories = [];
    if (savedFull) {
      try {
        categories = JSON.parse(savedFull);
      } catch (e) {
        categories = [];
      }
    }

    if (!categories || categories.length === 0) {
      // デフォルトリストに保存済みチェック状態をマージ
      categories = JSON.parse(JSON.stringify(defaultCategories || window.DEFAULT_PACKING_ITEMS || []));
      categories.forEach(cat => {
        cat.items.forEach(item => {
          if (checkedMap[item.id] !== undefined) {
            item.checked = checkedMap[item.id];
          }
        });
      });
    } else {
      // 既存の保存データがある場合もチェックマップの最新を反映
      categories.forEach(cat => {
        cat.items.forEach(item => {
          if (checkedMap[item.id] !== undefined) {
            item.checked = checkedMap[item.id];
          }
        });
      });
    }

    this._currentCategories = categories;
    this.savePackingCategories(categories, false);
    this.renderPackingList(categories);
  },

  getPackingCategories() {
    if (this._currentCategories && this._currentCategories.length > 0) {
      return this._currentCategories;
    }
    const saved = localStorage.getItem(STORAGE_KEYS.PACKING);
    if (saved) {
      try {
        this._currentCategories = JSON.parse(saved);
        return this._currentCategories;
      } catch (e) {}
    }
    return JSON.parse(JSON.stringify(window.DEFAULT_PACKING_ITEMS || []));
  },

  savePackingCategories(categories, shouldRender = true) {
    this._currentCategories = categories;
    try {
      localStorage.setItem(STORAGE_KEYS.PACKING, JSON.stringify(categories));
      
      // 個別チェック状態マップも同期保存（ブラウザ内完全永続化）
      const checkedMap = {};
      categories.forEach(cat => {
        cat.items.forEach(item => {
          if (item.id) {
            checkedMap[item.id] = !!item.checked;
          }
        });
      });
      localStorage.setItem(STORAGE_KEYS.PACKING_CHECKED, JSON.stringify(checkedMap));
    } catch (e) {
      console.warn('Failed to save packing list to localStorage:', e);
    }
    if (shouldRender) {
      this.renderPackingList(categories);
    }
  },

  togglePackingItem(catIndex, itemIndex) {
    const categories = this.getPackingCategories();
    if (categories[catIndex] && categories[catIndex].items[itemIndex]) {
      categories[catIndex].items[itemIndex].checked = !categories[catIndex].items[itemIndex].checked;
      this.savePackingCategories(categories, true);
    }
  },

  addCustomPackingItem(catIndex, itemName) {
    if (!itemName || !itemName.trim()) return;
    const categories = this.getPackingCategories();
    if (categories[catIndex]) {
      categories[catIndex].items.push({
        id: 'custom_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        name: itemName.trim(),
        required: false,
        checked: false
      });
      this.savePackingCategories(categories, true);
    }
  },

  resetPackingList(defaultCategories) {
    if (confirm("持ち物チェックリストのチェック状態をすべてリセットしますか？")) {
      try {
        localStorage.removeItem(STORAGE_KEYS.PACKING);
        localStorage.removeItem(STORAGE_KEYS.PACKING_CHECKED);
      } catch (e) {}
      const fresh = JSON.parse(JSON.stringify(defaultCategories || window.DEFAULT_PACKING_ITEMS || []));
      fresh.forEach(c => c.items.forEach(i => i.checked = false));
      this._currentCategories = fresh;
      this.savePackingCategories(fresh, true);
    }
  },

  renderPackingList(categories) {
    const container = document.getElementById('packing-list-container');
    if (!container) return;

    const AMAZON_TAG = 'nokapo-22';
    const getAmazonUrl = (query) => `https://www.amazon.co.jp/s?k=${encodeURIComponent(query)}&tag=${AMAZON_TAG}`;

    let totalItems = 0;
    let checkedItems = 0;

    categories.forEach(cat => {
      cat.items.forEach(item => {
        totalItems++;
        if (item.checked) checkedItems++;
      });
    });

    const progressPct = totalItems > 0 ? Math.round((checkedItems / totalItems) * 100) : 0;

    let html = `
      <div class="mb-6 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
        <div class="flex items-center justify-between mb-2">
          <div class="flex items-center gap-2">
            <span class="p-2 rounded-xl bg-amber-100 text-amber-800"><i data-lucide="luggage" class="w-5 h-5"></i></span>
            <div>
              <h3 class="font-bold text-slate-800 text-lg">クルーズ専用 持ち物チェックリスト</h3>
              <p class="text-xs text-slate-500">洋上生活・フォーマル・寄港地観光に必要なアイテムを網羅</p>
            </div>
          </div>
          <div class="text-right">
            <span class="text-2xl font-extrabold text-blue-600">${progressPct}%</span>
            <div class="text-[11px] text-slate-500">${checkedItems} / ${totalItems} 完了</div>
          </div>
        </div>
        
        <!-- プログレスバー -->
        <div class="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
          <div class="bg-gradient-to-r from-blue-500 to-emerald-500 h-3 rounded-full transition-all duration-500" style="width: ${progressPct}%"></div>
        </div>
      </div>

      <div class="space-y-4">
    `;

    categories.forEach((cat, catIdx) => {
      html += `
        <div class="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-sm">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
            <h4 class="font-bold text-slate-800 text-base flex items-center gap-2">
              <span class="w-2 h-5 bg-blue-600 rounded-full"></span>
              ${cat.category}
            </h4>
            <span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
              ${cat.items.filter(i => i.checked).length} / ${cat.items.length}
            </span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            ${cat.items.map((item, itemIdx) => {
              const query = item.amazon_query || (item.name ? item.name.replace(/\(.*?\)/g, '').trim() : '');
              const amazonLink = query ? getAmazonUrl(query) : null;
              return `
              <label class="flex items-center justify-between gap-2 p-2.5 rounded-xl border transition cursor-pointer select-none ${item.checked ? 'bg-emerald-50/50 border-emerald-200 text-slate-400 line-through' : 'bg-slate-50/70 hover:bg-slate-100/80 border-slate-200/80 text-slate-700'}">
                <div class="flex items-start gap-2.5 flex-1 min-w-0">
                  <input type="checkbox" ${item.checked ? 'checked' : ''} onchange="ToolsModule.togglePackingItem(${catIdx}, ${itemIdx})" class="mt-1 w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 shrink-0">
                  <div class="flex-1 min-w-0">
                    <span class="text-sm font-medium ${item.checked ? 'text-slate-400' : 'text-slate-800'} break-words">${item.name}</span>
                    ${item.required ? '<span class="ml-1.5 px-1.5 py-0.2 rounded text-[10px] font-bold bg-rose-100 text-rose-700 whitespace-nowrap">必須</span>' : ''}
                  </div>
                </div>
                ${amazonLink ? `
                  <a href="${amazonLink}" target="_blank" rel="noopener noreferrer sponsored" onclick="event.stopPropagation();" title="Amazonで商品を探す" class="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300/80 transition transform hover:scale-105 shadow-2xs">
                    <i data-lucide="shopping-cart" class="w-3.5 h-3.5 text-amber-600"></i>
                    <span>Amazon</span>
                  </a>
                ` : ''}
              </label>
              `;
            }).join('')}
          </div>

          <!-- アイテム追加フォーム -->
          <div class="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2">
            <input type="text" id="new-item-${catIdx}" placeholder="+ 項目を追加..." class="flex-1 text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            <button onclick="ToolsModule.handleAddPackingItem(${catIdx})" class="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1">
              <i data-lucide="plus" class="w-3.5 h-3.5"></i> 追加
            </button>
          </div>
        </div>
      `;
    });

    // クルーズ必携おすすめグッズ特設セレクション (Amazonアソシエイト)
    const curatedItems = [
      {
        title: "非サージ式 電源タップ (海外対応)",
        badge: "没収注意・必須",
        badgeColor: "bg-rose-100 text-rose-700",
        desc: "船内火災防止のためサージ保護付きタップは手荷物検査で没収されます。サージなしタイプが唯一持ち込み可能！",
        query: "電源タップ サージなし 海外旅行",
        icon: "zap"
      },
      {
        title: "超強力マグネットフック (耐荷重10kg+)",
        badge: "人気No.1",
        badgeColor: "bg-amber-100 text-amber-800",
        desc: "客室の壁や天井はスチール製。フックで帽子・カードホルダー・バッグ・濡れた水着を吊るせて部屋がすっきり！",
        query: "超強力 マグネットフック 旅行 クルーズ",
        icon: "magnet"
      },
      {
        title: "クルーズカード用 防水ネックストラップ",
        badge: "船内必需品",
        badgeColor: "bg-blue-100 text-blue-700",
        desc: "部屋の鍵・クレジットカード・身分証を兼ねるクルーズカードを常時携帯。乗下船時もスムーズです。",
        query: "クルーズ ネックストラップ 防水 パスケース",
        icon: "badge-percent"
      },
      {
        title: "エスエス製薬 アネロン「ニスキャップ」",
        badge: "定番常備薬",
        badgeColor: "bg-emerald-100 text-emerald-700",
        desc: "1日1回で持続するクルーズ旅行者の定番酔い止め薬。揺れが心配な外洋航海もこれで安心。",
        query: "アネロン 酔い止め",
        icon: "pill"
      },
      {
        title: "ファスナー式 衣類圧縮トラベルバッグ",
        badge: "パッキング時短",
        badgeColor: "bg-purple-100 text-purple-700",
        desc: "フォーマル衣装やかさばる着替えをファスナーで約50%圧縮。スーツケースのスペースを大幅節約。",
        query: "トラベル 圧縮バッグ ファスナー",
        icon: "package"
      },
      {
        title: "海外マルチ変換プラグ / 急速充電器",
        badge: "海外船対応",
        badgeColor: "bg-sky-100 text-sky-700",
        desc: "外国客船（MSC・コスタ等）に多いC/BF/SEプラグ対応。スマホ・カメラ・時計をまとめて急速充電。",
        query: "海外変換プラグ マルチ USB充電器",
        icon: "plug"
      },
      {
        title: "完全防水スマホケース (水深30m)",
        badge: "プール・海用",
        badgeColor: "bg-teal-100 text-teal-700",
        desc: "船上プールやジャグジー、寄港地でのシュノーケリング・ビーチ観光でスマホを水没から守ります。",
        query: "防水スマホケース 完全防水",
        icon: "smartphone"
      },
      {
        title: "蝶ネクタイ＆カマーバンド / フォーマル小物",
        badge: "ドレスコード用",
        badgeColor: "bg-indigo-100 text-indigo-700",
        desc: "ガラナイト（フォーマルナイト）や船長主催パーティーを華やかに楽しむための定番アクセサリー。",
        query: "蝶ネクタイ カマーバンド セット",
        icon: "sparkles"
      }
    ];

    html += `
      </div>

      <!-- おすすめグッズ特設セレクション -->
      <div class="mt-8 bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-blue-500/10 rounded-3xl p-6 border border-amber-200/80 shadow-sm">
        <div class="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div class="flex items-center gap-3">
            <span class="p-2.5 rounded-2xl bg-amber-500 text-white shadow-md">
              <i data-lucide="shopping-bag" class="w-5 h-5"></i>
            </span>
            <div>
              <h3 class="font-extrabold text-slate-900 text-base md:text-lg">🛳️ クルーズ乗船前 必携おすすめグッズセレクション</h3>
              <p class="text-xs text-slate-600">クルーズ旅行者が「持っていって本当に良かった」厳選アイテム（Amazon公式）</p>
            </div>
          </div>
          <a href="${getAmazonUrl('クルーズ 旅行 便利グッズ')}" target="_blank" rel="noopener noreferrer sponsored" class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow transition">
            <span>Amazonで全グッズを見る</span>
            <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
          </a>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          ${curatedItems.map(item => `
            <div class="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col justify-between hover:border-amber-400 hover:shadow-md transition">
              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <span class="px-2 py-0.5 rounded-md text-[10px] font-bold ${item.badgeColor}">${item.badge}</span>
                  <i data-lucide="${item.icon}" class="w-4 h-4 text-slate-400"></i>
                </div>
                <h4 class="font-bold text-slate-900 text-xs md:text-sm mb-1 line-clamp-2">${item.title}</h4>
                <p class="text-[11px] text-slate-500 leading-relaxed line-clamp-3 mb-3">${item.desc}</p>
              </div>
              <a href="${getAmazonUrl(item.query)}" target="_blank" rel="noopener noreferrer sponsored" class="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-900 text-xs font-extrabold shadow-xs transition">
                <i data-lucide="shopping-cart" class="w-3.5 h-3.5 text-slate-900"></i>
                <span>Amazonで見る</span>
              </a>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- アソシエイト開示表示＆リセットボタン -->
      <div class="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
        <p class="text-[11px] text-slate-500 text-center sm:text-left">※当サイトはAmazonアソシエイト・プログラムの参加者であり、適格販売により収入を得ています。</p>
        <button onclick="ToolsModule.resetPackingList(window.DEFAULT_PACKING_ITEMS)" class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-rose-600 bg-white hover:bg-rose-50 border border-slate-200 transition shrink-0">
          <i data-lucide="rotate-ccw" class="w-3.5 h-3.5 inline mr-1"></i> リストを初期状態に戻す
        </button>
      </div>
    `;

    container.innerHTML = html;
    if (window.lucide) lucide.createIcons();
  },

  handleAddPackingItem(catIdx) {
    const input = document.getElementById(`new-item-${catIdx}`);
    if (input && input.value) {
      this.addCustomPackingItem(catIdx, input.value);
      input.value = '';
    }
  },

  // ================= 2. クルーズ家計簿・オンボードクレジット計算機 =================
  renderExpenseCalculator(nights = 4, shipCompany = "MSCクルーズ") {
    const container = document.getElementById('expense-calculator-container');
    if (!container) return;

    // MSCクルーズ・アジア航路のホテルサービスチャージ目安 ($18/泊/大人)
    let defaultDailyTipUsd = 18.0;
    if (shipCompany && shipCompany.includes("プリンセス")) defaultDailyTipUsd = 17.0;
    else if (shipCompany && (shipCompany.includes("飛鳥") || shipCompany.includes("にっぽん丸"))) defaultDailyTipUsd = 0;

    const html = `
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- 船内チップ＆オンボードクレジット計算 -->
        <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div class="flex items-center gap-2 border-b border-slate-100 pb-3">
            <span class="p-2 rounded-xl bg-emerald-100 text-emerald-800"><i data-lucide="calculator" class="w-5 h-5"></i></span>
            <div>
              <h3 class="font-bold text-slate-800 text-base">MSCホテルサービスチャージ (船内チップ) 計算</h3>
              <p class="text-xs text-slate-500">MSCアジア航路基準: 大人1泊 $18（ヨットクラブ $21）× 4泊＝$72/人</p>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label class="font-semibold text-slate-700 block mb-1">宿泊数 (泊)</label>
              <input type="number" id="calc-nights" value="${nights}" min="1" max="120" class="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-bold" onchange="ToolsModule.recalculateExpenses()">
            </div>
            <div>
              <label class="font-semibold text-slate-700 block mb-1">乗船人数 (大人)</label>
              <input type="number" id="calc-passengers" value="2" min="1" max="10" class="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-bold" onchange="ToolsModule.recalculateExpenses()">
            </div>
            <div>
              <label class="font-semibold text-slate-700 block mb-1">1泊1人チャージ (USD)</label>
              <input type="number" id="calc-daily-tip" value="${defaultDailyTipUsd}" step="0.5" class="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-bold" onchange="ToolsModule.recalculateExpenses()">
            </div>
            <div>
              <label class="font-semibold text-slate-700 block mb-1">適用為替レート (1 USD = 円)</label>
              <input type="number" id="calc-usd-rate" value="155" class="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-bold" onchange="ToolsModule.recalculateExpenses()">
            </div>
          </div>

          <!-- チップ合計カード -->
          <div class="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-xl p-4 space-y-2">
            <div class="flex justify-between items-center text-xs text-slate-300">
              <span>合計ホテルサービスチャージ (下船時自動精算)</span>
              <span id="calc-total-usd" class="text-lg font-bold text-amber-400">$144.00</span>
            </div>
            <div class="flex justify-between items-center text-xs border-t border-slate-700 pt-2">
              <span class="text-slate-300">日本円換算概算:</span>
              <span id="calc-total-jpy" class="text-xl font-extrabold text-emerald-400">約 22,320 円</span>
            </div>
          </div>
          <p class="text-[11px] text-slate-500">※旅行会社のツアー代金にあらかじめホテルサービスチャージが含まれているプランもあるため、ご自身の予約明細をご確認ください。</p>
        </div>

        <!-- 通貨換算＆オンボードクレジット (OBC) 残高管理 -->
        <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div class="flex items-center gap-2 border-b border-slate-100 pb-3">
            <span class="p-2 rounded-xl bg-blue-100 text-blue-800"><i data-lucide="credit-card" class="w-5 h-5"></i></span>
            <div>
              <h3 class="font-bold text-slate-800 text-base">オンボードクレジット (OBC) ＆ 現地決済</h3>
              <p class="text-xs text-slate-500">船内特典クレジットや利用残高・台湾元目安のクイック計算</p>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label class="font-semibold text-slate-700 block mb-1">付与OBC (USD)</label>
              <input type="number" id="calc-obc-usd" value="50" class="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-bold" onchange="ToolsModule.recalculateExpenses()">
            </div>
            <div>
              <label class="font-semibold text-slate-700 block mb-1">船内利用予定 (USD)</label>
              <input type="number" id="calc-spent-usd" value="120" class="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 font-bold" onchange="ToolsModule.recalculateExpenses()">
            </div>
          </div>

          <div class="p-3 bg-blue-50/70 border border-blue-100 rounded-xl space-y-1.5 text-xs text-slate-700">
            <div class="flex justify-between">
              <span>OBC適用後の差額請求:</span>
              <b id="calc-diff-usd" class="text-blue-700">$70.00</b>
            </div>
            <div class="flex justify-between">
              <span>差額日本円概算:</span>
              <b id="calc-diff-jpy" class="text-emerald-700">約 10,850 円</b>
            </div>
          </div>

          <!-- クルーズ両替・決済のヒント -->
          <div class="p-3 bg-slate-50 rounded-xl text-xs text-slate-600 space-y-1">
            <div class="font-bold text-slate-700">💡 MSCベリッシマ ＆ 基隆決済のワンポイント:</div>
            <ul class="list-disc list-inside space-y-0.5 text-[11px] text-slate-500">
              <li>船内は乗船後24〜48時間以内にキオスク端末またはアプリでクレジットカードを紐付け（デポジット登録）。</li>
              <li>台湾・基隆では <b>1台湾ドル(TWD) ≒ 約4.8〜5.0円</b>。廟口夜市や路線バス用に100元札の小額現金があると便利です。</li>
              <li>石垣島・宮古島は国内のため日本円・キャッシュレス決済がそのまま利用できます。</li>
            </ul>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;
    this.recalculateExpenses();
    if (window.lucide) lucide.createIcons();
  },

  recalculateExpenses() {
    const nights = parseFloat(document.getElementById('calc-nights')?.value || 4);
    const passengers = parseFloat(document.getElementById('calc-passengers')?.value || 2);
    const dailyTip = parseFloat(document.getElementById('calc-daily-tip')?.value || 18);
    const usdRate = parseFloat(document.getElementById('calc-usd-rate')?.value || 155);
    const obcUsd = parseFloat(document.getElementById('calc-obc-usd')?.value || 0);
    const spentUsd = parseFloat(document.getElementById('calc-spent-usd')?.value || 0);

    const totalTipUsd = nights * passengers * dailyTip;
    const totalTipJpy = Math.round(totalTipUsd * usdRate);

    const diffUsd = Math.max(0, spentUsd - obcUsd);
    const diffJpy = Math.round(diffUsd * usdRate);

    const elTotalUsd = document.getElementById('calc-total-usd');
    const elTotalJpy = document.getElementById('calc-total-jpy');
    const elDiffUsd = document.getElementById('calc-diff-usd');
    const elDiffJpy = document.getElementById('calc-diff-jpy');

    if (elTotalUsd) elTotalUsd.textContent = `$${totalTipUsd.toFixed(2)}`;
    if (elTotalJpy) elTotalJpy.textContent = `約 ${totalTipJpy.toLocaleString()} 円`;
    if (elDiffUsd) elDiffUsd.textContent = `$${diffUsd.toFixed(2)}`;
    if (elDiffJpy) elDiffJpy.textContent = `約 ${diffJpy.toLocaleString()} 円`;
  },

  // ================= 3. ドレスコードガイド =================
  renderDressCodeGuide() {
    const container = document.getElementById('dress-code-container');
    if (!container) return;

    container.innerHTML = `
      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-5">
        <div class="flex items-center gap-2 border-b border-slate-100 pb-3">
          <span class="p-2 rounded-xl bg-purple-100 text-purple-800"><i data-lucide="sparkles" class="w-5 h-5"></i></span>
          <div>
            <h3 class="font-bold text-slate-800 text-base">MSCベリッシマ ドレスコード＆船内生活ガイド</h3>
            <p class="text-xs text-slate-500">4泊5日コースでの夜の装い目安とMSCならではの船内楽しみ方</p>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <!-- カジュアル -->
          <div class="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-2">
            <div class="flex items-center justify-between">
              <span class="font-bold text-slate-800 text-sm">カジュアル (Casual)</span>
              <span class="px-2 py-0.5 rounded bg-blue-100 text-blue-700 text-[11px] font-bold">乗船日・帰港前夜</span>
            </div>
            <p class="text-xs text-slate-600">イタリアン・カジュアル客船なので日中は普段着でリラックスOK。</p>
            <div class="text-[11px] text-slate-500 space-y-1 pt-2 border-t border-slate-200">
              <div><b>男性:</b> ポロシャツ、長袖シャツ、チノパンなど</div>
              <div><b>女性:</b> ニット、ブラウス、パンツ/スカート</div>
              <div class="text-rose-600 font-medium">※夕食メインダイニングは短パン・ビーチサンダル不可（ビュッフェは毎晩カジュアルOK）</div>
            </div>
          </div>

          <!-- エレガント (フォーマル) -->
          <div class="bg-amber-50/70 rounded-xl p-4 border border-amber-200 space-y-2">
            <div class="flex items-center justify-between">
              <span class="font-bold text-amber-900 text-sm">エレガント (ガラナイト)</span>
              <span class="px-2 py-0.5 rounded bg-amber-200 text-amber-900 text-[11px] font-bold">4泊中1回予定 (Day 2)</span>
            </div>
            <p class="text-xs text-slate-600">少しドレスアップして楽しむ夜。タキシード必須ではありません。</p>
            <div class="text-[11px] text-slate-500 space-y-1 pt-2 border-t border-amber-100">
              <div><b>男性:</b> ジャケット＋襟付きシャツ、またはスーツ＆ネクタイ</div>
              <div><b>女性:</b> きれいめワンピース、セットアップ、アクセサリー</div>
            </div>
          </div>

          <!-- テーマナイト -->
          <div class="bg-purple-50/70 rounded-xl p-4 border border-purple-200 space-y-2">
            <div class="flex items-center justify-between">
              <span class="font-bold text-purple-900 text-sm">MSC テーマナイト 🎉</span>
              <span class="px-2 py-0.5 rounded bg-purple-200 text-purple-900 text-[11px] font-bold">Day 3〜4夜 (任意参加)</span>
            </div>
            <p class="text-xs text-slate-600">白を身につける「ホワイトナイト」や緑・白・赤の「イタリアンナイト」！</p>
            <div class="text-[11px] text-slate-500 space-y-1 pt-2 border-t border-purple-100">
              <div><b>ホワイトナイト:</b> 白いシャツ・ニット・ストール等で大盛り上がり</div>
              <div><b>イタリアンナイト:</b> 緑・白・赤のワンポイント（強制ではないので通常服でもOK）</div>
            </div>
          </div>
        </div>

        <!-- MSCベリッシマ船内ワンポイント -->
        <div class="p-4 bg-gradient-to-r from-sky-50 to-indigo-50 rounded-xl border border-sky-100 flex items-start gap-3">
          <span class="text-2xl">🛳️</span>
          <div class="text-xs text-slate-800 space-y-1">
            <b class="text-sm text-slate-900">MSCベリッシマ 1月の船内攻略ポイント:</b>
            <p>・<b>ガレリア・ベリッシマ:</b> 全長96mの巨大LED天井ドームで毎晩プロジェクションショー＆パーティーが開催されます。</p>
            <p>・<b>ロンドンシアター予約:</b> 夜のメインショーは「MSC for Me」アプリや船内タッチパネルからの事前予約制（無料）です。乗船初日に予約がおすすめ！</p>
            <p>・<b>屋内温水プール (アトモスフィア/アリゾナ):</b> 1月の屋外が涼しい日でも、開閉式ガラス屋根付きの屋内温水プールやジャグジーが楽しめます。</p>
          </div>
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  // ================= 4. 寄港地ガイド一覧 (選択中クルーズの寄港地のみ表示) =================
  renderPortGuidesForItinerary(schedule, allPortsData = []) {
    const container = document.getElementById('port-guides-container');
    if (!container) return;

    if (!schedule || schedule.length === 0) {
      container.innerHTML = `
        <div class="text-center py-12 bg-white rounded-3xl border border-slate-200 p-8 shadow-xs">
          <i data-lucide="anchor" class="w-12 h-12 text-slate-300 mx-auto mb-3"></i>
          <h4 class="font-bold text-slate-700 text-base">寄港地が選択されていません</h4>
          <p class="text-xs text-slate-500 mt-1">クルーズ行程を選択または取り込むと、その航路の寄港地ガイドが表示されます。</p>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
      return;
    }

    // 選択されたクルーズ中の寄港地のみを抽出（重複排除・寄港順）
    const portDays = schedule.filter(d => d.type !== 'sea');
    const seenPorts = new Set();
    const activePortsList = [];

    portDays.forEach(d => {
      const portName = d.port;
      if (!seenPorts.has(portName)) {
        seenPorts.add(portName);
        
        // ガイド情報の取得（day.guide または allPortsData または PORT_GUIDE_DB）
        let guide = d.guide;
        if (!guide && window.PORT_GUIDE_DB) {
          guide = window.PORT_GUIDE_DB[portName];
        }
        if (!guide && allPortsData.length > 0) {
          const found = allPortsData.find(p => p.name === portName || p.fullName?.includes(portName));
          if (found) guide = found.guide;
        }

        activePortsList.push({
          name: portName,
          dayNumber: d.dayNumber,
          date: d.date,
          weekday: d.weekday,
          arrive: d.arrive,
          depart: d.depart,
          guide: guide || {
            title: `${portName}港`,
            pier: "客船ターミナル岸壁",
            access: "港湾シャトルバスまたはタクシー・公共交通機関",
            sightseeing: [`${portName}市内観光`, "名所巡り"],
            food: [`${portName}名物グルメ`],
            tips: "入出港時間にご注意いただき、ゆとりを持って観光をお楽しみください。"
          }
        });
      }
    });

    const portNamesStr = activePortsList.map(p => p.name).join(' ➔ ');

    let html = `
      <div class="mb-5 bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="p-2.5 rounded-2xl bg-gradient-to-tr from-blue-600 to-teal-500 text-white shadow-sm">
            <i data-lucide="anchor" class="w-6 h-6"></i>
          </span>
          <div>
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-100">選択中クルーズの寄港地</span>
              <span class="text-xs text-slate-500">全${activePortsList.length}港</span>
            </div>
            <h3 class="font-extrabold text-slate-900 text-base md:text-lg mt-0.5">${portNamesStr}</h3>
          </div>
        </div>
        <p class="text-xs text-slate-500">※現在選択されているクルーズ航路の寄港地のみを表示しています</p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
    `;

    activePortsList.forEach(p => {
      const g = p.guide || {};
      html += `
        <div class="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm space-y-3 transition hover:shadow-md">
          <div class="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h4 class="font-extrabold text-slate-900 text-base flex items-center gap-2">
              <span class="w-2.5 h-5 bg-blue-600 rounded-full"></span>
              ${g.title || p.name}
            </h4>
            <div class="flex items-center gap-1.5">
              ${p.arrive !== '--:--' ? `<span class="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">入港 ${p.arrive}</span>` : ''}
              ${p.depart !== '--:--' ? `<span class="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">出港 ${p.depart}</span>` : ''}
            </div>
          </div>

          <div class="space-y-2.5 text-xs text-slate-700">
            <div>
              <b class="text-slate-900 flex items-center gap-1.5"><i data-lucide="map-pin" class="w-4 h-4 text-rose-500 shrink-0"></i> 岸壁・ターミナル:</b>
              <p class="mt-0.5 ml-5 text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100">${g.pier || '--'}</p>
            </div>

            <div>
              <b class="text-slate-900 flex items-center gap-1.5"><i data-lucide="bus" class="w-4 h-4 text-blue-500 shrink-0"></i> 市内・駅へのアクセス:</b>
              <p class="mt-0.5 ml-5 text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100">${g.access || '--'}</p>
            </div>

            ${g.sightseeing ? `
              <div>
                <b class="text-slate-900 flex items-center gap-1.5"><i data-lucide="camera" class="w-4 h-4 text-emerald-500 shrink-0"></i> おすすめ主要観光スポット:</b>
                <div class="flex flex-wrap gap-1.5 mt-1 ml-5">
                  ${g.sightseeing.map(s => `<span class="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-800 text-xs font-medium border border-slate-200/60">${s}</span>`).join('')}
                </div>
              </div>
            ` : ''}

            ${g.food ? `
              <div>
                <b class="text-slate-900 flex items-center gap-1.5"><i data-lucide="utensils" class="w-4 h-4 text-amber-500 shrink-0"></i> 名物・ご当地グルメ:</b>
                <div class="flex flex-wrap gap-1.5 mt-1 ml-5">
                  ${g.food.map(f => `<span class="px-2.5 py-1 rounded-xl bg-amber-50 text-amber-900 border border-amber-200/60 text-xs font-medium">${f}</span>`).join('')}
                </div>
              </div>
            ` : ''}

            ${g.tips ? `
              <div class="p-3 bg-sky-50/70 rounded-2xl text-[11px] text-sky-950 border border-sky-200/70 ml-5 leading-relaxed">
                💡 <b>ワンポイントアドバイス:</b> ${g.tips}
              </div>
            ` : ''}
          </div>
        </div>
      `;
    });

    html += `</div>`;
    container.innerHTML = html;
    if (window.lucide) lucide.createIcons();
  },

  renderPortGuidesList(ports) {
    // 互換性維持用
    if (window.AppState && window.AppState.currentItinerary) {
      this.renderPortGuidesForItinerary(window.AppState.currentItinerary.schedule, ports);
    }
  },

  // ================= 5. 海況・風レーダー（沖縄・先島・台湾 冬期季節風モニター） =================
  renderTyphoonRadar(containerId = 'typhoon-radar-container') {
    const container = document.getElementById(containerId);
    if (!container) return;

    // 2027/1/3発 MSCベリッシマ航路 海域プリセット定義
    const REGIONS = [
      { id: 'all', name: '🚢 全体航路 (沖縄・先島・台湾海域)', lat: 25.2, lon: 124.8, zoom: 6 },
      { id: 'naha', name: '⚓ 那覇港・沖縄本島近海', lat: 26.22, lon: 127.67, zoom: 9 },
      { id: 'ishigaki', name: '🌺 石垣島・八重山諸島沖', lat: 24.34, lon: 124.16, zoom: 9 },
      { id: 'keelung', name: '🇹🇼 台湾・基隆港＆台湾海峡北部', lat: 25.15, lon: 121.75, zoom: 9 },
      { id: 'miyako', name: '🏝️ 宮古島・平良港周辺', lat: 24.81, lon: 125.27, zoom: 9 }
    ];

    // レイヤー定義
    const OVERLAYS = [
      { id: 'wind', name: '💨 風速・風向', icon: 'wind', desc: '冬の北東季節風（モンスーン）の強さと風向き' },
      { id: 'waves', name: '🌊 波の高さ・うねり', icon: 'waves', desc: '東シナ海・先島海域の波高・船体揺れ目安' },
      { id: 'radar', name: '🌧️ 雨雲・降水レーダー', icon: 'cloud-rain', desc: '基隆・沖縄周辺のリアルタイム降水' },
      { id: 'gust', name: '⚡ 突風・最大瞬間風速', icon: 'zap', desc: '着岸可否に影響する瞬間風速予測' }
    ];

    let currentRegion = REGIONS[0];
    let currentOverlay = OVERLAYS[0];

    function getEmbedUrl(region, overlay) {
      return `https://embed.windy.com/embed.html?type=map&location=coordinates&metricRain=default&metricTemp=default&metricWind=m%2Fs&zoom=${region.zoom}&overlay=${overlay.id}&product=ecmwf&level=surface&lat=${region.lat}&lon=${region.lon}&message=true`;
    }

    let html = `
      <div class="space-y-6">
        <!-- 1. 沖縄・先島・台湾（基隆）冬期海況＆入港安全性モニター -->
        <div class="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 shadow-2xl border border-cyan-500/30 relative overflow-hidden">
          <div class="absolute -right-12 -bottom-12 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>
          
          <div class="relative z-10 space-y-5">
            <!-- ヘッダーバッジ -->
            <div class="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div class="flex items-center gap-2.5">
                <span class="p-2.5 rounded-2xl bg-cyan-500 text-slate-950 shadow-md">
                  <i data-lucide="compass" class="w-6 h-6"></i>
                </span>
                <div>
                  <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-400/20 text-cyan-300 text-[11px] font-black border border-cyan-400/30">
                    <span class="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
                    <span>東シナ海・先島諸島 冬期海況モニター</span>
                  </div>
                  <h3 class="text-xl md:text-2xl font-black text-white tracking-tight mt-0.5">
                    ⚓ 沖縄・先島・台湾（基隆）冬期海況 ＆ 入港安全性モニター
                  </h3>
                </div>
              </div>

              <div class="flex items-center gap-2">
                <span class="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-xs font-black flex items-center gap-1.5 shadow-sm">
                  <i data-lucide="anchor" class="w-4 h-4 text-emerald-400"></i>
                  <span>2027/01/03〜01/07 航路監視中</span>
                </span>
              </div>
            </div>

            <!-- 対象船舶＆冬期航路特性 -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div class="bg-white/5 rounded-2xl p-4 border border-white/10">
                <span class="text-[11px] text-slate-300 block font-semibold">🚢 対象船舶仕様</span>
                <b class="text-white text-sm mt-1 block">MSCベリッシマ (MSC Bellissima)</b>
                <span class="text-[11px] text-cyan-300 block mt-0.5 font-bold">171,598トン / 全長315.8m（超大型客船）</span>
                <p class="text-[10px] text-slate-400 mt-1 leading-relaxed">巨大な船体とフィンスタビライザーを備えますが、側面面積が大きいため強風時の離着岸判断には注意が必要です。</p>
              </div>

              <div class="bg-white/5 rounded-2xl p-4 border border-white/10">
                <span class="text-[11px] text-slate-300 block font-semibold">📍 発着ターミナル（Day 1 / Day 5）</span>
                <b class="text-white text-sm mt-1 block">2027/01/03 19:00発 〜 01/07 07:00着</b>
                <span class="text-[11px] text-emerald-300 block mt-0.5 font-bold">那覇港 第2クルーズバース（新港ふ頭12号岸壁）</span>
                <p class="text-[10px] text-slate-400 mt-1 leading-relaxed">※若狭クルーズターミナルではなく安謝側の第2クルーズバース発着です。</p>
              </div>

              <div class="bg-white/5 rounded-2xl p-4 border border-white/10">
                <span class="text-[11px] text-slate-300 block font-semibold">🌬️ 1月航路特有の気象傾向</span>
                <b class="text-amber-300 text-sm mt-1 block">北東季節風（冬のモンスーン）に注意</b>
                <span class="text-[11px] text-slate-300 block mt-0.5">基隆は雨多め / 石垣・宮古島は風波に注意</span>
                <p class="text-[10px] text-slate-400 mt-1 leading-relaxed">台風シーズン外ですが、冬型の気圧配置が強まると東シナ海で波高2.5〜3.5mに達することがあります。</p>
              </div>
            </div>

            <!-- 超大型客船の離着岸・海況4段階基準 -->
            <div class="bg-slate-950/60 rounded-2xl p-4 border border-white/10 space-y-3">
              <div class="flex items-center justify-between">
                <h4 class="font-extrabold text-sm text-cyan-300 flex items-center gap-1.5">
                  <i data-lucide="gauge" class="w-4 h-4"></i>
                  <span>17万トン級 超大型客船の離着岸・海況4段階目安</span>
                </h4>
                <span class="text-[10px] text-slate-400">岸壁での横風・うねりによる操船基準</span>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                <div class="bg-emerald-950/40 border border-emerald-500/30 rounded-xl p-3 text-xs space-y-1">
                  <div class="flex items-center justify-between font-bold text-emerald-300">
                    <span>🟢 レベル1: 静穏運航</span>
                    <span class="text-[10px] font-mono">風速 〜10m/s</span>
                  </div>
                  <b class="text-white block text-[11px]">定刻入出港・揺れ極小</b>
                  <p class="text-[10px] text-slate-300 leading-snug">那覇・石垣・基隆・宮古島の全岸壁でスムーズな着岸が可能。</p>
                </div>

                <div class="bg-amber-950/40 border border-amber-500/30 rounded-xl p-3 text-xs space-y-1">
                  <div class="flex items-center justify-between font-bold text-amber-300">
                    <span>🟡 レベル2: 季節風注意</span>
                    <span class="text-[10px] font-mono">風速 10〜14m/s</span>
                  </div>
                  <b class="text-white block text-[11px]">洋上やや揺れ・防風必須</b>
                  <p class="text-[10px] text-slate-300 leading-snug">波高2.0〜3.0m。屋外デッキは肌寒く、船首・高層階は風速体感増。</p>
                </div>

                <div class="bg-orange-950/50 border border-orange-500/40 rounded-xl p-3 text-xs space-y-1">
                  <div class="flex items-center justify-between font-bold text-orange-300">
                    <span>🟠 レベル3: 着岸警戒</span>
                    <span class="text-[10px] font-mono">風速 15〜18m/s</span>
                  </div>
                  <b class="text-white block text-[11px]">タグボート増勢・遅延注意</b>
                  <p class="text-[10px] text-slate-300 leading-snug">特に宮古島・石垣島で横風限界に接近。着岸時刻の前倒しや遅延の可能性。</p>
                </div>

                <div class="bg-rose-950/50 border border-rose-500/40 rounded-xl p-3 text-xs space-y-1">
                  <div class="flex items-center justify-between font-bold text-rose-300">
                    <span>🔴 レベル4: 抜港リスク</span>
                    <span class="text-[10px] font-mono">風速 18m/s〜</span>
                  </div>
                  <b class="text-white block text-[11px]">抜港・終日航海振替</b>
                  <p class="text-[10px] text-slate-300 leading-snug">安全確保のため船長判断により寄港見送りまたは行程変更となる領域。</p>
                </div>
              </div>
            </div>

            <!-- 公式確認リンク -->
            <div class="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span class="text-slate-400 text-[11px] flex items-center gap-1">
                <i data-lucide="radio" class="w-3.5 h-3.5 text-cyan-400"></i> 気象機関・港湾局のリアルタイム情報:
              </span>
              <div class="flex flex-wrap gap-2">
                <a href="https://www.jma.go.jp/bosai/forecast/#area_type=offices&area_code=471000" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition flex items-center gap-1 text-[11px] shadow-sm">
                  <i data-lucide="external-link" class="w-3 h-3"></i> 気象庁 沖縄地方予報・警報
                </a>
                <a href="https://www.cwa.gov.tw/V8/C/W/County/County.html?CID=10017" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold transition flex items-center gap-1 text-[11px] border border-slate-700">
                  <i data-lucide="external-link" class="w-3 h-3"></i> 台湾中央気象署 (CWA 基隆)
                </a>
                <a href="https://www.nahaport.jp/" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold transition flex items-center gap-1 text-[11px] border border-slate-700">
                  <i data-lucide="external-link" class="w-3 h-3"></i> 那覇港管理組合 (入港予定)
                </a>
              </div>
            </div>
          </div>
        </div>

        <!-- 2. 動的 Windy レーダー -->
        <div class="bg-gradient-to-r from-slate-900 via-sky-950 to-blue-900 text-white p-5 md:p-6 rounded-3xl shadow-xl border border-sky-500/20">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-sky-500/20 text-sky-300 text-xs font-bold border border-sky-400/30 mb-2">
                <span class="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
                <span>リアルタイム海上気象・波浪追跡</span>
              </div>
              <h2 class="text-xl md:text-2xl font-black tracking-tight flex items-center gap-2.5 text-white">
                <span>🌬️ 海況・風レーダー ＆ 波高マップ (沖縄〜台湾)</span>
              </h2>
              <p class="text-xs md:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
                那覇・石垣・基隆・宮古島航路のリアルタイム風向・風速・波の高さ（うねり）・雨雲を動的マップで確認できます。
              </p>
            </div>
            
            <div class="flex flex-wrap items-center gap-2">
              <a href="https://www.jma.go.jp/bosai/wave/" target="_blank" rel="noopener noreferrer" class="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition flex items-center gap-1.5 border border-white/15 backdrop-blur-xs">
                <i data-lucide="external-link" class="w-3.5 h-3.5 text-sky-400"></i> 気象庁 波浪図 (別タブ)
              </a>
              <a href="https://www.cwa.gov.tw/V8/C/M/fishery.html" target="_blank" rel="noopener noreferrer" class="px-3.5 py-2 rounded-xl bg-cyan-600/80 hover:bg-cyan-600 text-white text-xs font-bold transition flex items-center gap-1.5 border border-cyan-400/30 shadow-md">
                <i data-lucide="external-link" class="w-3.5 h-3.5"></i> 台湾CWA 海象 (別タブ)
              </a>
            </div>
          </div>

          <!-- コントロールバー: 海域ジャンプ & レイヤー切替 -->
          <div class="mt-5 pt-5 border-t border-white/10 space-y-3">
            <!-- 海域プリセットボタン -->
            <div>
              <span class="text-[11px] font-bold text-sky-300 flex items-center gap-1 mb-2">
                <i data-lucide="compass" class="w-3.5 h-3.5"></i> 航路海域クイックジャンプ:
              </span>
              <div class="flex flex-wrap gap-1.5" id="radar-region-buttons">
                ${REGIONS.map((r, idx) => `
                  <button type="button" data-region-idx="${idx}" class="region-btn px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${idx === 0 ? 'bg-cyan-500 text-slate-950 shadow-md ring-2 ring-white/50' : 'bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700'}">
                    ${r.name}
                  </button>
                `).join('')}
              </div>
            </div>

            <!-- レイヤー切替ボタン -->
            <div>
              <span class="text-[11px] font-bold text-sky-300 flex items-center gap-1 mb-2">
                <i data-lucide="layers" class="w-3.5 h-3.5"></i> レーダー表示レイヤー:
              </span>
              <div class="flex flex-wrap gap-1.5" id="radar-overlay-buttons">
                ${OVERLAYS.map((o, idx) => `
                  <button type="button" data-overlay-idx="${idx}" class="overlay-btn px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${idx === 0 ? 'bg-blue-600 text-white shadow-md ring-2 ring-white/50' : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700'}">
                    <span>${o.name}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          </div>
        </div>

        <!-- 動的レーダー iframe カード -->
        <div class="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
          <div class="bg-slate-900 px-4 py-2.5 flex items-center justify-between text-xs text-slate-300 border-b border-slate-800">
            <div class="flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span class="font-bold text-white" id="radar-status-label">全体航路 (沖縄・先島・台湾海域) / 💨 風速・風向</span>
            </div>
            <div class="flex items-center gap-3 text-[11px] text-slate-400">
              <span>ECMWF / GFS 高精度気象モデル</span>
              <span class="hidden sm:inline">|</span>
              <span class="hidden sm:inline">拡大・縮小・時間スライダー操作可能</span>
            </div>
          </div>

          <div class="relative w-full h-[540px] md:h-[620px] bg-slate-950">
            <iframe 
              id="windy-frame"
              class="w-full h-full border-0"
              src="${getEmbedUrl(currentRegion, currentOverlay)}"
              title="Windy Marine & Wind Radar"
              loading="lazy"
              allowfullscreen>
            </iframe>
          </div>
        </div>

        <!-- 公式気象・海況情報 クイックランチャー (別タブ) -->
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="text-xs md:text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
              <i data-lucide="external-link" class="w-4 h-4 text-blue-600"></i> 沖縄・台湾航路 公式気象＆港湾情報 (別タブ起動)
            </h3>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <a href="https://www.jma.go.jp/bosai/wave/" target="_blank" rel="noopener noreferrer" class="p-4 rounded-2xl bg-white hover:bg-teal-50/50 border border-slate-200 hover:border-teal-400 transition shadow-sm group flex items-start gap-3">
              <div class="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0 group-hover:scale-110 transition">
                <i data-lucide="waves" class="w-5 h-5"></i>
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-1 font-bold text-slate-900 text-xs">
                  <span>気象庁 沿岸・外洋波浪図</span>
                  <i data-lucide="external-link" class="w-3 h-3 text-slate-400 group-hover:text-teal-600"></i>
                </div>
                <p class="text-[11px] text-slate-500 mt-0.5 leading-snug">東シナ海・沖縄近海の波高実況と予想</p>
              </div>
            </a>

            <a href="https://www.jma.go.jp/bosai/forecast/#area_type=offices&area_code=471000" target="_blank" rel="noopener noreferrer" class="p-4 rounded-2xl bg-white hover:bg-sky-50/50 border border-slate-200 hover:border-blue-400 transition shadow-sm group flex items-start gap-3">
              <div class="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 group-hover:scale-110 transition">
                <i data-lucide="cloud-sun" class="w-5 h-5"></i>
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-1 font-bold text-slate-900 text-xs">
                  <span>気象庁 沖縄・先島予報</span>
                  <i data-lucide="external-link" class="w-3 h-3 text-slate-400 group-hover:text-blue-600"></i>
                </div>
                <p class="text-[11px] text-slate-500 mt-0.5 leading-snug">那覇・石垣・宮古島の公式週間天気</p>
              </div>
            </a>

            <a href="https://www.cwa.gov.tw/V8/C/W/County/County.html?CID=10017" target="_blank" rel="noopener noreferrer" class="p-4 rounded-2xl bg-white hover:bg-cyan-50/50 border border-slate-200 hover:border-cyan-400 transition shadow-sm group flex items-start gap-3">
              <div class="w-10 h-10 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center shrink-0 group-hover:scale-110 transition">
                <i data-lucide="flag" class="w-5 h-5"></i>
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-1 font-bold text-slate-900 text-xs">
                  <span>台湾中央気象署 (CWA)</span>
                  <i data-lucide="external-link" class="w-3 h-3 text-slate-400 group-hover:text-cyan-600"></i>
                </div>
                <p class="text-[11px] text-slate-500 mt-0.5 leading-snug">基隆市(10017) 公式気象・沿岸風浪</p>
              </div>
            </a>

            <a href="https://weather.yahoo.co.jp/weather/jp/47/" target="_blank" rel="noopener noreferrer" class="p-4 rounded-2xl bg-white hover:bg-rose-50/50 border border-slate-200 hover:border-rose-400 transition shadow-sm group flex items-start gap-3">
              <div class="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 group-hover:scale-110 transition">
                <i data-lucide="sun" class="w-5 h-5"></i>
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-1 font-bold text-slate-900 text-xs">
                  <span>Yahoo!天気 沖縄地方</span>
                  <i data-lucide="external-link" class="w-3 h-3 text-slate-400 group-hover:text-rose-600"></i>
                </div>
                <p class="text-[11px] text-slate-500 mt-0.5 leading-snug">那覇・石垣・宮古島の1時間ごと天気</p>
              </div>
            </a>
          </div>
        </div>

        <!-- クルーズ海況・波高の安心目安ガイドカード -->
        <div class="bg-gradient-to-br from-slate-50 to-blue-50/40 rounded-3xl p-5 md:p-6 border border-slate-200 shadow-sm space-y-4">
          <div class="flex items-center gap-2 text-slate-900 font-extrabold text-sm md:text-base">
            <i data-lucide="info" class="w-5 h-5 text-blue-600"></i>
            <span>🚢 クルーズ船の揺れと波・風の目安ガイド</span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div class="bg-white p-4 rounded-2xl border border-emerald-200 shadow-2xs space-y-1.5">
              <div class="flex items-center justify-between">
                <span class="font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md text-[11px]">波高 0.5〜1.5m</span>
                <span class="text-slate-400 text-[10px]">風速 〜5m/s</span>
              </div>
              <p class="font-bold text-slate-900">穏やかなクルーズ日和 ☀️</p>
              <p class="text-slate-600 text-[11px] leading-relaxed">大型客船では揺れをほとんど感じません。プールやオープンデッキで快適に過ごせます。</p>
            </div>

            <div class="bg-white p-4 rounded-2xl border border-blue-200 shadow-2xs space-y-1.5">
              <div class="flex items-center justify-between">
                <span class="font-bold text-blue-800 bg-blue-100 px-2 py-0.5 rounded-md text-[11px]">波高 1.5〜2.5m</span>
                <span class="text-slate-400 text-[10px]">風速 6〜10m/s</span>
              </div>
              <p class="font-bold text-slate-900">通常の航海・多少の揺れ 🌊</p>
              <p class="text-slate-600 text-[11px] leading-relaxed">外洋特有の緩やかなうねり。船の横揺れ防止装置（スタビライザー）が作動し安定航行します。</p>
            </div>

            <div class="bg-white p-4 rounded-2xl border border-amber-200 shadow-2xs space-y-1.5">
              <div class="flex items-center justify-between">
                <span class="font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md text-[11px]">波高 2.5〜4.0m</span>
                <span class="text-slate-400 text-[10px]">風速 11〜15m/s</span>
              </div>
              <p class="font-bold text-slate-900">やや荒れ模様・デッキ注意 ⚠️</p>
              <p class="text-slate-600 text-[11px] leading-relaxed">強風により上層階屋外デッキが一時閉鎖される場合があります。酔いやすい方は早めの酔い止め服用を推奨。</p>
            </div>

            <div class="bg-white p-4 rounded-2xl border border-rose-200 shadow-2xs space-y-1.5">
              <div class="flex items-center justify-between">
                <span class="font-bold text-rose-800 bg-rose-100 px-2 py-0.5 rounded-md text-[11px]">波高 4.0m〜 / 台風</span>
                <span class="text-slate-400 text-[10px]">風速 16m/s〜</span>
              </div>
              <p class="font-bold text-slate-900">荒天警戒・航路変更の可能性 🌀</p>
              <p class="text-slate-600 text-[11px] leading-relaxed">台風接近時は安全最優先で船長判断による航路迂回・寄港地変更（抜港や代替港）が行われます。</p>
            </div>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;
    if (window.lucide) lucide.createIcons();

    // イベントリスナー設定（海域ボタン）
    const regionBtns = container.querySelectorAll('.region-btn');
    const overlayBtns = container.querySelectorAll('.overlay-btn');
    const iframe = container.querySelector('#windy-frame');
    const statusLabel = container.querySelector('#radar-status-label');

    function updateRadar() {
      if (iframe) {
        iframe.src = getEmbedUrl(currentRegion, currentOverlay);
      }
      if (statusLabel) {
        statusLabel.textContent = `${currentRegion.name} / ${currentOverlay.name}`;
      }
    }

    regionBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.currentTarget.getAttribute('data-region-idx'), 10);
        currentRegion = REGIONS[idx];

        regionBtns.forEach((b, bIdx) => {
          if (bIdx === idx) {
            b.className = "region-btn px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer bg-cyan-500 text-slate-950 shadow-md ring-2 ring-white/50";
          } else {
            b.className = "region-btn px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700";
          }
        });
        updateRadar();
      });
    });

    overlayBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.currentTarget.getAttribute('data-overlay-idx'), 10);
        currentOverlay = OVERLAYS[idx];

        overlayBtns.forEach((b, bIdx) => {
          if (bIdx === idx) {
            b.className = "overlay-btn px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 bg-blue-600 text-white shadow-md ring-2 ring-white/50";
          } else {
            b.className = "overlay-btn px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700";
          }
        });
        updateRadar();
      });
    });
  },

  // ================= 6. 旅のしおり印刷モード =================
  printBookmark() {
    window.print();
  }
};
