/**
 * Weather Module (気象庁・海洋気象データ表示ハンドラー)
 */

const WeatherModule = {
  getWeatherIconHtml(iconName, size = "w-8 h-8", fallbackColor = "", iconUrl = "") {
    const s = size || "w-8 h-8";
    if (iconUrl && (iconUrl.startsWith("http") || iconUrl.startsWith("/"))) {
      return `<img src="${iconUrl}" alt="${iconName || 'weather'}" class="${s} object-contain shrink-0 drop-shadow-2xs inline-block" loading="lazy" />`;
    }
    const name = (iconName || "sun").toLowerCase();

    // 1. 晴れ (Sun)
    if (name === "sun" || name === "clear") {
      return `
        <svg class="${s} drop-shadow-xs" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="sunGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#FFD600"/>
              <stop offset="100%" stop-color="#FF6D00"/>
            </linearGradient>
          </defs>
          <g stroke="#FFA000" stroke-width="2.2" stroke-linecap="round">
            <line x1="18" y1="2" x2="18" y2="6"/>
            <line x1="18" y1="30" x2="18" y2="34"/>
            <line x1="2" y1="18" x2="6" y2="18"/>
            <line x1="30" y1="18" x2="34" y2="18"/>
            <line x1="6.7" y1="6.7" x2="9.5" y2="9.5"/>
            <line x1="26.5" y1="26.5" x2="29.3" y2="29.3"/>
            <line x1="6.7" y1="29.3" x2="9.5" y2="26.5"/>
            <line x1="26.5" y1="9.5" x2="29.3" y2="6.7"/>
          </g>
          <circle cx="18" cy="18" r="8.5" fill="url(#sunGrad)"/>
          <circle cx="15.5" cy="15.5" r="2.5" fill="#FFF" fill-opacity="0.45"/>
        </svg>
      `;
    }

    // 2. 晴れ時々くもり (Cloud-Sun)
    if (name === "cloud-sun") {
      return `
        <svg class="${s} drop-shadow-xs" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="sunGradMini" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#FFD600"/>
              <stop offset="100%" stop-color="#FF7A00"/>
            </linearGradient>
            <linearGradient id="cloudGradLight" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#FFFFFF"/>
              <stop offset="100%" stop-color="#CFE2FE"/>
            </linearGradient>
          </defs>
          <g transform="translate(-1, -1)">
            <g stroke="#FFA000" stroke-width="1.8" stroke-linecap="round">
              <line x1="13" y1="3" x2="13" y2="6"/>
              <line x1="3" y1="13" x2="6" y2="13"/>
              <line x1="5.9" y1="5.9" x2="8" y2="8"/>
              <line x1="20.1" y1="5.9" x2="18" y2="8"/>
            </g>
            <circle cx="13" cy="13" r="6" fill="url(#sunGradMini)"/>
          </g>
          <path d="M12 28.5H27.5C30.5 28.5 33 26 33 23C33 20.2 30.9 17.8 28.1 17.5C27.5 13.3 23.9 10 19.5 10C15.8 10 12.6 12.4 11.4 15.8C8.9 16.2 7 18.4 7 21C7 23.8 9.2 26 12 26V28.5Z" fill="url(#cloudGradLight)" stroke="#93C5FD" stroke-width="1.2" stroke-linejoin="round"/>
        </svg>
      `;
    }

    // 3. くもり (Cloud)
    if (name === "cloud") {
      return `
        <svg class="${s} drop-shadow-xs" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="cloudBack" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#94A3B8"/>
              <stop offset="100%" stop-color="#64748B"/>
            </linearGradient>
            <linearGradient id="cloudFront" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#FFFFFF"/>
              <stop offset="100%" stop-color="#CBD5E1"/>
            </linearGradient>
          </defs>
          <path d="M13 22H26C28.2 22 30 20.2 30 18C30 15.9 28.4 14.2 26.3 14C25.8 10.8 23 8.5 19.5 8.5C16.5 8.5 13.9 10.3 13 13C11 13.3 9.5 15 9.5 17C9.5 19.2 11.3 21 13 21V22Z" fill="url(#cloudBack)" opacity="0.65"/>
          <path d="M10.5 29H27.5C30.5 29 33 26.5 33 23.5C33 20.7 30.9 18.3 28.1 18C27.5 13.8 23.9 10.5 19.5 10.5C15.8 10.5 12.6 12.9 11.4 16.3C8.9 16.7 7 18.9 7 21.5C7 24.5 9.5 27 12.5 27L10.5 29Z" fill="url(#cloudFront)" stroke="#94A3B8" stroke-width="1.2" stroke-linejoin="round"/>
        </svg>
      `;
    }

    // 4. 雨 (Cloud-Rain)
    if (name === "cloud-rain" || name === "rain") {
      return `
        <svg class="${s} drop-shadow-xs" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="rainCloudGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#94A3B8"/>
              <stop offset="100%" stop-color="#475569"/>
            </linearGradient>
            <linearGradient id="dropGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#38BDF8"/>
              <stop offset="100%" stop-color="#0284C7"/>
            </linearGradient>
          </defs>
          <path d="M10.5 22H26.5C29.5 22 32 19.5 32 16.5C32 13.7 29.9 11.3 27.1 11C26.5 6.8 22.9 3.5 18.5 3.5C14.8 3.5 11.6 5.9 10.4 9.3C7.9 9.7 6 11.9 6 14.5C6 17.5 8.5 20 11.5 20L10.5 22Z" fill="url(#rainCloudGrad)" stroke="#64748B" stroke-width="1.2" stroke-linejoin="round"/>
          <g stroke="url(#dropGrad)" stroke-width="2.4" stroke-linecap="round">
            <line x1="12" y1="26" x2="10" y2="31"/>
            <line x1="19" y1="26" x2="17" y2="31"/>
            <line x1="26" y1="26" x2="24" y2="31"/>
          </g>
        </svg>
      `;
    }

    // 5. 晴れ一時雨 (Cloud-Sun-Rain)
    if (name === "cloud-sun-rain") {
      return `
        <svg class="${s} drop-shadow-xs" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="sunGradRain" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#FFD600"/>
              <stop offset="100%" stop-color="#FF7A00"/>
            </linearGradient>
            <linearGradient id="cloudGradSunRain" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#FFFFFF"/>
              <stop offset="100%" stop-color="#93C5FD"/>
            </linearGradient>
            <linearGradient id="dropGrad2" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#38BDF8"/>
              <stop offset="100%" stop-color="#0284C7"/>
            </linearGradient>
          </defs>
          <g transform="translate(0, -1)">
            <g stroke="#FFA000" stroke-width="1.8" stroke-linecap="round">
              <line x1="14" y1="3" x2="14" y2="6"/>
              <line x1="4" y1="13" x2="7" y2="13"/>
              <line x1="6.9" y1="5.9" x2="9" y2="8"/>
              <line x1="21.1" y1="5.9" x2="19" y2="8"/>
            </g>
            <circle cx="14" cy="13" r="5.5" fill="url(#sunGradRain)"/>
          </g>
          <path d="M11 23H26C28.8 23 31 20.8 31 18C31 15.4 29 13.2 26.4 13C25.8 9 22.4 6 18.2 6C14.7 6 11.7 8.3 10.6 11.5C8.2 11.9 6.5 13.9 6.5 16.3C6.5 19.1 8.8 21.5 11.5 21.5L11 23Z" fill="url(#cloudGradSunRain)" stroke="#60A5FA" stroke-width="1.2" stroke-linejoin="round"/>
          <g stroke="url(#dropGrad2)" stroke-width="2.2" stroke-linecap="round">
            <line x1="13" y1="26" x2="11.5" y2="30.5"/>
            <line x1="19" y1="26" x2="17.5" y2="30.5"/>
            <line x1="25" y1="26" x2="23.5" y2="30.5"/>
          </g>
        </svg>
      `;
    }

    // 6. 雷雨 (Cloud-Lightning)
    if (name === "cloud-lightning") {
      return `
        <svg class="${s} drop-shadow-xs" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="stormCloud" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#475569"/>
              <stop offset="100%" stop-color="#1E293B"/>
            </linearGradient>
            <linearGradient id="boltGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#FFF500"/>
              <stop offset="100%" stop-color="#FF9900"/>
            </linearGradient>
          </defs>
          <path d="M10.5 21H26.5C29.5 21 32 18.5 32 15.5C32 12.7 29.9 10.3 27.1 10C26.5 5.8 22.9 2.5 18.5 2.5C14.8 2.5 11.6 4.9 10.4 8.3C7.9 8.7 6 10.9 6 13.5C6 16.5 8.5 19 11.5 19L10.5 21Z" fill="url(#stormCloud)" stroke="#334155" stroke-width="1.2" stroke-linejoin="round"/>
          <polygon points="19,17 13,25 18,25 16,33 24,23 19,23" fill="url(#boltGrad)" stroke="#FEF08A" stroke-width="0.8" stroke-linejoin="round"/>
        </svg>
      `;
    }

    // 7. 雪 (Cloud-Snow)
    if (name === "cloud-snow") {
      return `
        <svg class="${s} drop-shadow-xs" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="snowCloud" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#E2E8F0"/>
              <stop offset="100%" stop-color="#94A3B8"/>
            </linearGradient>
          </defs>
          <path d="M10.5 21H26.5C29.5 21 32 18.5 32 15.5C32 12.7 29.9 10.3 27.1 10C26.5 5.8 22.9 2.5 18.5 2.5C14.8 2.5 11.6 4.9 10.4 8.3C7.9 8.7 6 10.9 6 13.5C6 16.5 8.5 19 11.5 19L10.5 21Z" fill="url(#snowCloud)" stroke="#94A3B8" stroke-width="1.2"/>
          <g fill="#38BDF8">
            <circle cx="12" cy="27" r="1.8"/>
            <circle cx="19" cy="29" r="1.8"/>
            <circle cx="26" cy="27" r="1.8"/>
          </g>
        </svg>
      `;
    }

    // 8. 霧 (Cloud-Fog)
    if (name === "cloud-fog") {
      return `
        <svg class="${s} drop-shadow-xs" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M10.5 19H26.5C29.5 19 32 16.5 32 13.5C32 10.7 29.9 8.3 27.1 8C26.5 3.8 22.9 0.5 18.5 0.5C14.8 0.5 11.6 2.9 10.4 6.3C7.9 6.7 6 8.9 6 11.5C6 14.5 8.5 17 11.5 17L10.5 19Z" fill="#CBD5E1"/>
          <line x1="8" y1="24" x2="28" y2="24" stroke="#94A3B8" stroke-width="2" stroke-linecap="round"/>
          <line x1="11" y1="28" x2="25" y2="28" stroke="#94A3B8" stroke-width="2" stroke-linecap="round"/>
        </svg>
      `;
    }

    // 9. 波 (Waves)
    if (name === "waves") {
      return `
        <svg class="${s}" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M4 14C8 11 12 11 16 14C20 17 24 17 28 14C30 12.5 31 12.5 32 13" stroke="#0284C7" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M4 22C8 19 12 19 16 22C20 25 24 25 28 22C30 20.5 31 20.5 32 21" stroke="#06B6D4" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      `;
    }

    return `<i data-lucide="${iconName || 'sun'}" class="${s} ${fallbackColor || 'text-amber-500'}"></i>`;
  },

  /**
   * 天気テキストをカード内に収まる簡潔な名称（最大6文字程度）に短縮
   */
  shortenWeatherText(str) {
    if (!str) return '晴れ';
    const clean = str.replace(/[\s　]+/g, ' ').trim();
    if (clean.length <= 6) return clean;
    if (clean.includes('雷') || clean.includes('激しく')) {
      if (clean.includes('晴')) return '晴れ時々雷雨';
      if (clean.includes('くもり') || clean.includes('曇')) return 'くもり時々雷雨';
      return '雷雨';
    }
    if (clean.includes('雪')) return '雪';
    if (clean.includes('雨')) {
      if (clean.includes('時々')) return 'くもり時々雨';
      if (clean.includes('一時')) return 'くもり一時雨';
      if (clean.includes('後') || clean.includes('のち')) return 'くもり後雨';
      return '雨';
    }
    if (clean.includes('晴') && (clean.includes('くもり') || clean.includes('曇'))) return '晴れ時々くもり';
    if (clean.includes('晴')) return '晴れ';
    if (clean.includes('くもり') || clean.includes('曇')) return 'くもり';
    return clean.split(' ')[0] || clean.slice(0, 6);
  },

  /**
   * 日付文字列を YYYY-MM-DD に正規化
   */
  normalizeDate(dateStr) {
    if (!dateStr) return "";
    const clean = dateStr.replace(/\s*\(.*?\)/, "").trim().replace(/\//g, "-");
    const m = clean.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) {
      const year = m[1];
      const month = m[2].padStart(2, "0");
      const day = m[3].padStart(2, "0");
      return `${year}-${month}-${day}`;
    }
    return clean;
  },

  /**
   * 寄港地・出港・帰港日の2時間おきタイムスロットを生成
   * - 寄港地: 入港から出港まで2時間おき
   * - 出港時: 朝7時(07:00)から実際の出港時間まで2時間おき
   * - 帰港時: 実際の帰港時間から15時(15:00)まで2時間おき
   */
  getTimeSlotsForDay(day) {
    if (!day || day.type === 'sea') return [];

    const parseToMinutes = (timeStr, defaultMin) => {
      if (!timeStr || timeStr === '--:--') return defaultMin;
      const m = timeStr.match(/^(\d{1,2}):(\d{2})/);
      if (!m) return defaultMin;
      return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
    };

    const minutesToTimeStr = (totalMin) => {
      const h = Math.floor(totalMin / 60);
      const m = totalMin % 60;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    };

    let startMinutes = 0;
    let endMinutes = 0;

    if (day.type === 'departure') {
      // 出港時: 朝7時(07:00)から実際の出港時間まで
      startMinutes = 7 * 60; // 07:00
      endMinutes = parseToMinutes(day.depart, 18 * 60);
    } else if (day.type === 'arrival') {
      // 帰港時: 実際の帰港時間から15時(15:00)まで
      startMinutes = parseToMinutes(day.arrive, 7 * 60);
      endMinutes = 15 * 60; // 15:00
    } else {
      // 寄港地: 入港から出港まで
      startMinutes = parseToMinutes(day.arrive, 8 * 60);
      endMinutes = parseToMinutes(day.depart, 17 * 60);
    }

    if (startMinutes > endMinutes) {
      const tmp = startMinutes;
      startMinutes = endMinutes;
      endMinutes = tmp;
    }

    const slots = [];
    let cur = startMinutes;
    while (cur < endMinutes) {
      slots.push(minutesToTimeStr(cur));
      cur += 120; // 2時間おき
    }
    const endStr = minutesToTimeStr(endMinutes);
    if (!slots.includes(endStr)) {
      slots.push(endStr);
    }

    return slots;
  },

  /**
   * 指定日時（入港/出港/各時間帯）に応じた天気を抽出
   * 気象庁 (JMA) の公式予報を第一優先とし、時間帯ごとの気温を反映します
   */
  getWeatherAtTime(weatherData, dateStr, timeStr) {
    if (!weatherData) return null;
    const normDate = this.normalizeDate(dateStr);
    
    // 一致する日別予報 (JMA公式予報) を検索
    let matchedForecast = null;
    if (weatherData.forecasts && weatherData.forecasts.length > 0) {
      if (normDate) {
        matchedForecast = weatherData.forecasts.find(f => f.date === normDate || (f.datetime && f.datetime.startsWith(normDate)));
      }
      if (!matchedForecast) {
        matchedForecast = weatherData.forecasts[0];
      }
    }

    if (!matchedForecast) return null;

    // 基本情報（天気名・アイコン・降水確率・確度・海況・アイコン画像URL）
    let weatherName = matchedForecast.weather;
    let iconName = matchedForecast.icon;
    let colorName = matchedForecast.color;
    let iconUrl = matchedForecast.iconUrl || "";
    let popVal = matchedForecast.pop || "--";
    let reliabilityVal = matchedForecast.reliability || "";
    let waveVal = matchedForecast.wave || weatherData.waveInfo || "";

    // 時間帯に応じた気温（Hourlyデータがあればその時間の実測/予測気温を採用）
    let displayTemp = "--";
    let hourlyFound = false;
    let hourlyItem = null;

    if (weatherData.hourly && timeStr && timeStr !== "--:--") {
      const match = timeStr.match(/^(\d{1,2}):(\d{2})?/);
      if (match) {
        let hourNum = parseInt(match[1], 10);
        const minNum = match[2] ? parseInt(match[2], 10) : 0;
        if (minNum >= 30 && hourNum < 23) {
          hourNum = hourNum + 1;
        }
        const hourKey = `${normDate}T${String(hourNum).padStart(2, "0")}:00`;
        if (weatherData.hourly[hourKey]) {
          const h = weatherData.hourly[hourKey];
          hourlyItem = h;
          displayTemp = h.temp;
          hourlyFound = true;
          if (h.iconUrl) {
            iconUrl = h.iconUrl;
          }
          
          // Open-Meteo長期予報の該当日、またはYahoo!天気/海外港の場合は時間別天候・アイコン・PoPを採用
          const isOpenMeteoDay = matchedForecast.rawWeather && matchedForecast.rawWeather.includes("Open-Meteo");
          const isJmaSource = weatherData.source && (weatherData.source.includes("JMA") || weatherData.source.includes("気象庁"));
          if (!isJmaSource || isOpenMeteoDay) {
            weatherName = h.weather;
            iconName = h.icon;
            colorName = h.color;
            popVal = h.pop;
          }
        }
      }
    }

    // Hourlyデータがない、または気温が未取得の場合はJMA最高/最低気温から時間帯別に算出
    if (!hourlyFound || displayTemp === "--") {
      const minNum = parseInt(matchedForecast.tempMin, 10);
      const maxNum = parseInt(matchedForecast.tempMax, 10);
      if (!isNaN(minNum) && !isNaN(maxNum)) {
        if (timeStr && timeStr !== "--:--") {
          const hVal = parseInt(timeStr.split(":")[0], 10);
          if (hVal <= 7) displayTemp = `${minNum}℃`;
          else if (hVal <= 11) displayTemp = `${Math.round(minNum + (maxNum - minNum) * 0.5)}℃`;
          else if (hVal <= 15) displayTemp = `${maxNum}℃`;
          else if (hVal <= 18) displayTemp = `${Math.round(maxNum - (maxNum - minNum) * 0.3)}℃`;
          else displayTemp = `${Math.round(minNum + (maxNum - minNum) * 0.2)}℃`;
        } else {
          displayTemp = `${minNum}℃ / ${maxNum}℃`;
        }
      } else if (matchedForecast.tempMax && matchedForecast.tempMax !== "--") {
        displayTemp = matchedForecast.tempMax;
      }
    }

    return {
      weather: weatherName,
      icon: iconName,
      color: colorName,
      iconUrl: iconUrl,
      temp: displayTemp,
      pop: popVal,
      reliability: reliabilityVal,
      wave: waveVal,
      precip: (hourlyItem && hourlyItem.precip) || "",
      wind: (hourlyItem && hourlyItem.wind) || ""
    };
  },

  /**
   * 1月の平年気温目安（予報期間16日より前の事前計画用）
   */
  WINTER_TEMP_NORMALS: {
    "那覇": "15〜20℃",
    "石垣": "16〜21℃",
    "基隆": "14〜19℃",
    "台北": "14〜19℃",
    "宮古島": "16〜21℃",
    "平良": "16〜21℃"
  },

  getWinterNormalTemp(portName) {
    if (!portName) return "";
    for (const k of Object.keys(this.WINTER_TEMP_NORMALS)) {
      if (portName.includes(k)) return this.WINTER_TEMP_NORMALS[k];
    }
    return "";
  },

  /**
   * 過去の気象・海事統計に基づく各港の基本抜港実績データ（1月冬期・北東季節風基準）
   */
  PORT_SKIP_BASE_RATES: {
    "那覇": { baseRate: 2, pastStats: "2.0%〜4.0%", feature: "那覇港第2クルーズバース(新港ふ頭)。大型防波堤に守られ安定度高" },
    "石垣": { baseRate: 5, pastStats: "4.0%〜8.0%", feature: "新港地区岸壁。冬の北東季節風が強い日は離着岸・風速に注意" },
    "基隆": { baseRate: 3, pastStats: "2.5%〜5.0%", feature: "三方を山に囲まれた天然良港。冬の北東風でも湾内は比較的静穏" },
    "宮古島": { baseRate: 6, pastStats: "5.0%〜9.0%", feature: "平良港(漲水地区)。冬の北東季節風・東シナ海うねり時は要注意" },
    "平良": { baseRate: 6, pastStats: "5.0%〜9.0%", feature: "平良港(漲水地区)。冬の北東季節風・東シナ海うねり時は要注意" },
    "長崎": { baseRate: 2, pastStats: "2.0%〜3.5%", feature: "長崎湾奥の全天候型天然港。外洋うねりを完全遮断" },
    "釜山": { baseRate: 3, pastStats: "3.0%〜5.0%", feature: "近代的防波堤完備。対馬海峡通過時の荒天のみ注意" },
    "横浜": { baseRate: 1, pastStats: "< 1.0%", feature: "東京湾最奥部。極めて静穏で通常出入港可能" },
    "東京": { baseRate: 1, pastStats: "< 1.0%", feature: "東京湾奥。静穏度高く安定運航" },
    "鹿児島": { baseRate: 4, pastStats: "3.5%〜6.0%", feature: "錦江湾内。桜島・錦江湾口の風波状況に依存" },
    "博多": { baseRate: 2, pastStats: "2.0%〜4.0%", feature: "博多湾奥。外海のシケ影響を受けにくい安定港" },
    "福岡": { baseRate: 2, pastStats: "2.0%〜4.0%", feature: "博多湾奥。外海のシケ影響を受けにくい安定港" },
    "神戸": { baseRate: 1, pastStats: "< 1.5%", feature: "瀬戸内海・大阪湾奥。極めて高い静穏度" }
  },

  /**
   * 寄港地および気象・海象予報から該当日の抜港確率を算出
   */
  calculatePortSkipRisk(day) {
    if (!day || day.type === 'sea') return null;

    let portName = day.port || '';
    let baseInfo = this.PORT_SKIP_BASE_RATES[portName];
    if (!baseInfo) {
      for (const k of Object.keys(this.PORT_SKIP_BASE_RATES)) {
        if (portName.includes(k)) {
          baseInfo = this.PORT_SKIP_BASE_RATES[k];
          break;
        }
      }
    }

    let rate = baseInfo ? baseInfo.baseRate : 3;
    const pastStats = baseInfo ? baseInfo.pastStats : '3.0%〜5.0%';
    const feature = baseInfo ? baseInfo.feature : '標準的な寄港体制';

    // 当日の気象・海況データによる動的補正
    if (day.weather) {
      const waveStr = day.weather.waveInfo || '';
      const normDate = this.normalizeDate(day.date);
      const f = day.weather.forecasts?.find(item => item.date === normDate || (item.datetime && item.datetime.startsWith(normDate))) || day.weather.forecasts?.[0];

      const waveStrNormalized = waveStr
        .replace(/[０-９]/g, s => String.fromCharCode(s.charCodeAt(0) - 0xFEE0))
        .replace(/．/g, '.');
      const waveValMatch = waveStrNormalized.match(/(\d+(\.\d+)?)/);
      if (waveValMatch) {
        const waveMeter = parseFloat(waveValMatch[1]);
        if (waveMeter >= 2.5) rate += 5;
        else if (waveMeter >= 2.0) rate += 2;
        else if (waveMeter <= 0.8 && rate > 2) rate -= 1;
      }

      if (f) {
        const popVal = parseInt(f.pop, 10);
        if (!isNaN(popVal) && popVal >= 70) rate += 1;

        const wText = f.weather || '';
        if (wText.includes('暴風') || wText.includes('大雨') || wText.includes('台風') || wText.includes('荒天')) {
          rate += 10;
        } else if (wText.includes('雷')) {
          rate += 1;
        }
      }
    }

    let level = '低';
    let levelColor = 'bg-emerald-50 text-emerald-800 border-emerald-300';
    let badgeText = `抜港リスク: 低 (${rate}%)`;
    let riskIcon = 'shield-check';

    if (rate >= 15) {
      level = '警戒';
      levelColor = 'bg-rose-50 text-rose-800 border-rose-300';
      badgeText = `抜港リスク: 警戒 (${rate}%)`;
      riskIcon = 'alert-triangle';
    } else if (rate >= 6) {
      level = '注意';
      levelColor = 'bg-amber-50 text-amber-900 border-amber-300';
      badgeText = `抜港リスク: 注意 (${rate}%)`;
      riskIcon = 'alert-circle';
    } else if (rate <= 1) {
      level = '極小';
      levelColor = 'bg-emerald-50 text-emerald-800 border-emerald-300';
      badgeText = `抜港リスク: 極小 (< 1%)`;
      riskIcon = 'shield-check';
    }

    return {
      rate,
      level,
      levelColor,
      badgeText,
      riskIcon,
      pastStats,
      feature
    };
  },

  /**
   * 抜港リスクバッジHTMLを生成
   */
  renderPortSkipRiskBadge(day, isCompact = false) {
    const risk = this.calculatePortSkipRisk(day);
    if (!risk) return '';

    const tooltip = `【抜港リスク分析】\n・該当日算出確率: ${risk.rate}%\n・1月冬期平均実績: ${risk.pastStats}\n・港湾特性: ${risk.feature}`;

    if (isCompact) {
      return `
        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black ${risk.levelColor} border shadow-2xs cursor-help" title="${tooltip}">
          <i data-lucide="${risk.riskIcon}" class="w-3 h-3"></i>
          <span>${risk.badgeText}</span>
        </span>
      `;
    }

    return `
      <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-black ${risk.levelColor} border shadow-2xs cursor-help" title="${tooltip}">
        <i data-lucide="${risk.riskIcon}" class="w-3.5 h-3.5"></i>
        <span>${risk.badgeText}</span>
        <span class="text-[10px] opacity-75 font-semibold">（実績: ${risk.pastStats}）</span>
      </div>
    `;
  },

  /**
   * 標準時間軸スロット（7スロット: 07:00 〜 19:00 で grid-cols-7 と一致）
   */
  STANDARD_SLOTS: ["07:00", "09:00", "11:00", "13:00", "15:00", "17:00", "19:00"],

  /**
   * 各日の有効時間帯（分）を判定
   */
  getDayActiveWindow(day) {
    const parseToMinutes = (timeStr, defaultMin) => {
      if (!timeStr || timeStr === '--:--') return defaultMin;
      const m = timeStr.match(/^(\d{1,2}):(\d{2})/);
      if (!m) return defaultMin;
      return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
    };

    if (day.type === 'departure') {
      return {
        startMin: 7 * 60, // 07:00
        endMin: parseToMinutes(day.depart, 19 * 60)
      };
    } else if (day.type === 'arrival') {
      return {
        startMin: parseToMinutes(day.arrive, 7 * 60),
        endMin: 15 * 60 // 15:00
      };
    } else {
      return {
        startMin: parseToMinutes(day.arrive, 7 * 60),
        endMin: parseToMinutes(day.depart, 19 * 60)
      };
    }
  },

  /**
   * クイック概要パネル用: 縦軸（時間スロット）を全日揃えた天気セルHTMLを生成
   */
  renderQuickGlanceWeatherCell(day) {
    if (!day || day.type === 'sea') {
      return `
        <div class="py-2">
          <div class="flex items-center justify-center p-4 rounded-2xl bg-sky-50/70 border border-sky-100 text-sky-800 font-bold text-xs min-w-[580px] gap-2 shadow-2xs">
            <i data-lucide="waves" class="w-4 h-4 text-cyan-600"></i> 🌊 終日航海（洋上クルージング日のため寄港地天気なし）
          </div>
        </div>
      `;
    }

    if (!day.weather) {
      return `<span class="text-slate-400 font-mono text-xs">--</span>`;
    }

    const { startMin, endMin } = this.getDayActiveWindow(day);

    // 確度バッジ & 本番日同期ステータス判定
    let relBadge = '';
    let forecastDateBadge = '';
    const normDate = this.normalizeDate(day.date);
    const winterNormal = this.getWinterNormalTemp(day.port);
    if (day.weather.forecasts) {
      const exactMatch = day.weather.forecasts.find(item => item.date === normDate || (item.datetime && item.datetime.startsWith(normDate)));
      const rel = exactMatch ? (exactMatch.reliability || '') : '';
      if (rel) {
        relBadge = `<span class="px-2 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900 border border-amber-300 whitespace-nowrap">確度 ${rel}</span>`;
      }
      if (exactMatch) {
        const isLongRangeOm = exactMatch.rawWeather && exactMatch.rawWeather.includes("Open-Meteo");
        if (isLongRangeOm) {
          forecastDateBadge = `<span class="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-300 whitespace-nowrap" title="気象庁・Yahoo!天気Webの週間予報は7日先までのため、8日先以降はOpen-Meteo長期予報を表示しています。7日前より公式週間予報へ自動切替されます。">🌐 長期予報(Open-Meteo) ※7日前より公式切替</span>`;
        } else {
          forecastDateBadge = `<span class="px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-emerald-100 text-emerald-900 border border-emerald-300 whitespace-nowrap">🎯 当日予報同期済</span>`;
        }
      } else {
        forecastDateBadge = `<span class="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap" title="気象庁・Open-Meteoの16日予報期間外のため現在の現地気象を表示しています">📡 現地最新気象${winterNormal ? ` (1月平年 ${winterNormal})` : ''}</span>`;
      }
    }

    let rangeLabel = '';
    let rangeBadgeBg = 'bg-slate-100 text-slate-700';
    if (day.type === 'departure') {
      rangeLabel = `出港日 (朝07:00 〜 出港 ${day.depart})`;
      rangeBadgeBg = 'bg-blue-50 text-blue-800 border border-blue-200';
    } else if (day.type === 'arrival') {
      rangeLabel = `帰港日 (帰港 ${day.arrive} 〜 15:00)`;
      rangeBadgeBg = 'bg-indigo-50 text-indigo-800 border border-indigo-200';
    } else {
      const arrStr = day.arrive !== '--:--' ? `入港 ${day.arrive}` : '終日';
      const depStr = day.depart !== '--:--' ? `出港 ${day.depart}` : '停泊';
      rangeLabel = `寄港中 (${arrStr} 〜 ${depStr})`;
      rangeBadgeBg = 'bg-emerald-50 text-emerald-800 border border-emerald-200';
    }

    const parseSlotMinutes = (tStr) => {
      const [h, m] = tStr.split(':').map(Number);
      return h * 60 + m;
    };

    // 7個の固定時間枠（07:00, 09:00, 11:00, 13:00, 15:00, 17:00, 19:00）で各日縦軸を完全一致
    const chipsHtml = this.STANDARD_SLOTS.map((tStr) => {
      const slotMin = parseSlotMinutes(tStr);
      // 有効時間帯（寄港中・出港前・帰港後）か判定
      const isActive = (slotMin >= startMin - 35) && (slotMin <= endMin + 35);

      if (isActive) {
        const wInfo = this.getWeatherAtTime(day.weather, day.date, tStr);
        if (!wInfo) return '';
        const tempStr = (wInfo.temp && wInfo.temp !== '--')
          ? `<span class="text-amber-900 font-extrabold text-xs">${wInfo.temp}</span>`
          : '';
        const popStr = (wInfo.pop && wInfo.pop !== '--')
          ? `<span class="text-sky-700 font-bold text-[10px]">☔${wInfo.pop}</span>`
          : '';

        const shortWeather = this.shortenWeatherText(wInfo.weather);
        const fullWeatherDesc = wInfo.rawWeather || wInfo.weather || '';
        const safePort = (day.port || '').replace(/'/g, "\\'");
        const safeWeather = (fullWeatherDesc || '').replace(/'/g, "\\'");
        const safeRange = (rangeLabel || '').replace(/'/g, "\\'");
        const safeSource = (day.weather?.source || '').replace(/'/g, "\\'");
        const safeIconUrl = (wInfo.iconUrl || '').replace(/'/g, "\\'");

        return `
          <div onclick="WeatherModule.showHourlyDetail('${safePort}', '${day.date}', '${tStr}', '${safeWeather}', '${wInfo.icon}', '${wInfo.color}', '${wInfo.temp}', '${wInfo.pop}', '${wInfo.wind || ''}', '${day.weather?.waveInfo || ''}', '${safeRange}', '${safeSource}', '${safeIconUrl}')" 
               class="flex flex-col items-center justify-center p-2 rounded-2xl bg-white border-2 border-blue-100 hover:border-blue-500 hover:shadow-md active:scale-95 transition-all shadow-2xs text-center w-full min-w-0 overflow-hidden cursor-pointer group" 
               title="クリックして詳細を表示: ${fullWeatherDesc}">
            <span class="font-mono font-extrabold text-blue-700 group-hover:bg-blue-600 group-hover:text-white transition text-[10px] bg-blue-50 px-1 py-0.5 rounded-md border border-blue-100 mb-1 w-full text-center truncate">${tStr}</span>
            <div class="my-1 p-1 rounded-xl bg-slate-50 group-hover:bg-blue-50 transition flex items-center justify-center shrink-0">
              ${this.getWeatherIconHtml(wInfo.icon, "w-7 h-7", wInfo.color, wInfo.iconUrl)}
            </div>
            <span class="font-extrabold text-slate-800 text-[11px] leading-tight block w-full truncate px-0.5 mt-0.5">${shortWeather}</span>
            ${tempStr ? `<div class="mt-1 truncate w-full">${tempStr}</div>` : ''}
            ${popStr ? `<div class="mt-0.5 truncate w-full">${popStr}</div>` : ''}
          </div>
        `;
      } else {
        // 枠外（航海中 / 出港後 / 入港前）: 縦軸を揃えるための固定プレースホルダー
        let offReason = '航海中';
        if (slotMin < startMin - 35) offReason = '入港前';
        else if (slotMin > endMin + 35) offReason = '出港後';

        return `
          <div class="flex flex-col items-center justify-center p-2 rounded-2xl bg-slate-50/50 border border-dashed border-slate-200 text-center opacity-40 w-full min-w-0 overflow-hidden select-none">
            <span class="font-mono text-slate-400 text-[10px] mb-1 font-semibold truncate w-full">${tStr}</span>
            <div class="my-2.5 text-slate-300 shrink-0">
              <i data-lucide="minus" class="w-5 h-5"></i>
            </div>
            <span class="text-[10px] text-slate-400 font-semibold truncate w-full block">${offReason}</span>
          </div>
        `;
      }
    }).join('');

    const waveText = day.weather.waveInfo || '';
    const waveHtml = waveText
      ? `<div class="text-[11px] text-slate-600 font-semibold flex items-center gap-1.5 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-100 w-fit"><i data-lucide="waves" class="w-4 h-4 text-cyan-600"></i> 波高: ${waveText}</div>`
      : '';
    const skipRiskHtml = this.renderPortSkipRiskBadge(day, true);

    const metaRowHtml = (waveHtml || skipRiskHtml)
      ? `<div class="mt-2 flex items-center gap-2 flex-wrap">${waveHtml} ${skipRiskHtml}</div>`
      : '';

    let providerBadge = '';
    if (day.weather?.isCwa || day.weather?.source?.includes('CWA') || day.port?.includes('基隆')) {
      providerBadge = `<span class="text-[10px] font-bold bg-cyan-100 text-cyan-900 border border-cyan-300 px-2 py-0.5 rounded-lg flex items-center gap-1 shadow-2xs">
        <span class="w-2 h-2 rounded-full bg-cyan-500 animate-pulse"></span> 🇹🇼 台湾中央気象署 (CWA) / Marine連携
      </span>`;
    } else if (day.weather?.isNaver || day.weather?.source?.includes('NAVER') || day.port?.includes('釜山')) {
      providerBadge = `<span class="text-[10px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-300 px-2 py-0.5 rounded-lg flex items-center gap-1 shadow-2xs">
        <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> 🇰🇷 NAVER天気 (韓国気象庁KMA連携)
      </span>`;
    }

    return `
      <div class="py-1 min-w-[580px] md:min-w-[630px]">
        <div class="flex items-center gap-2 mb-2 flex-wrap">
          <span class="text-[11px] font-bold ${rangeBadgeBg} px-2.5 py-0.5 rounded-lg">${rangeLabel}</span>
          ${providerBadge}
          ${forecastDateBadge}
          ${relBadge}
        </div>
        <div class="grid grid-cols-7 gap-2">
          ${chipsHtml}
        </div>
        ${metaRowHtml}
      </div>
    `;
  },

  /**
   * スマホ縦画面専用: Yahoo!天気アプリ風 横スクロールタイムラインストリップ
   */
  renderMobileWeatherStrip(day) {
    if (!day || day.type === 'sea') {
      return `
        <div class="p-3.5 rounded-2xl bg-sky-50/80 border border-sky-200 text-sky-900 font-bold text-xs flex items-center justify-center gap-2">
          <i data-lucide="waves" class="w-4 h-4 text-cyan-600"></i>
          <span>🌊 終日航海（洋上クルージング日のため寄港地天気なし）</span>
        </div>
      `;
    }

    if (!day.weather) {
      return `<div class="text-slate-400 font-mono text-xs py-2 text-center">気象データなし</div>`;
    }

    const { startMin, endMin } = this.getDayActiveWindow(day);

    let relBadge = '';
    let forecastDateBadge = '';
    const normDate = this.normalizeDate(day.date);
    const winterNormal = this.getWinterNormalTemp(day.port);
    if (day.weather.forecasts) {
      const exactMatch = day.weather.forecasts.find(item => item.date === normDate || (item.datetime && item.datetime.startsWith(normDate)));
      const rel = exactMatch ? (exactMatch.reliability || '') : '';
      if (rel) {
        relBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300 whitespace-nowrap">確度 ${rel}</span>`;
      }
      if (exactMatch) {
        const isLongRangeOm = exactMatch.rawWeather && exactMatch.rawWeather.includes("Open-Meteo");
        if (isLongRangeOm) {
          forecastDateBadge = `<span class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-50 text-amber-800 border border-amber-300 whitespace-nowrap">🌐 長期予報(7日前より公式切替)</span>`;
        } else {
          forecastDateBadge = `<span class="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-emerald-100 text-emerald-900 border border-emerald-300 whitespace-nowrap">🎯 当日予報同期済</span>`;
        }
      } else {
        forecastDateBadge = `<span class="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-100 text-slate-600 border border-slate-200 whitespace-nowrap">📡 現況${winterNormal ? ` (1月平年 ${winterNormal})` : ''}</span>`;
      }
    }

    let rangeLabel = '';
    let rangeBadgeBg = 'bg-slate-100 text-slate-700';
    if (day.type === 'departure') {
      rangeLabel = `出港日 (朝07:00 〜 出港 ${day.depart})`;
      rangeBadgeBg = 'bg-blue-50 text-blue-800 border border-blue-200';
    } else if (day.type === 'arrival') {
      rangeLabel = `帰港日 (帰港 ${day.arrive} 〜 15:00)`;
      rangeBadgeBg = 'bg-indigo-50 text-indigo-800 border border-indigo-200';
    } else {
      const arrStr = day.arrive !== '--:--' ? `入港 ${day.arrive}` : '終日';
      const depStr = day.depart !== '--:--' ? `出港 ${day.depart}` : '停泊';
      rangeLabel = `寄港中 (${arrStr} 〜 ${depStr})`;
      rangeBadgeBg = 'bg-emerald-50 text-emerald-800 border border-emerald-200';
    }

    const parseSlotMinutes = (tStr) => {
      const [h, m] = tStr.split(':').map(Number);
      return h * 60 + m;
    };

    const chipsHtml = this.STANDARD_SLOTS.map((tStr) => {
      const slotMin = parseSlotMinutes(tStr);
      const isActive = (slotMin >= startMin - 35) && (slotMin <= endMin + 35);

      if (isActive) {
        const wInfo = this.getWeatherAtTime(day.weather, day.date, tStr);
        if (!wInfo) return '';
        const tempStr = (wInfo.temp && wInfo.temp !== '--')
          ? `<span class="text-amber-900 font-black text-[11px]">${wInfo.temp}</span>`
          : '';
        const popStr = (wInfo.pop && wInfo.pop !== '--')
          ? `<span class="text-sky-700 font-bold text-[10px]">☔${wInfo.pop}</span>`
          : '';
        const shortWeather = this.shortenWeatherText(wInfo.weather);
        const fullWeatherDesc = wInfo.rawWeather || wInfo.weather || '';
        const safePort = (day.port || '').replace(/'/g, "\\'");
        const safeWeather = (fullWeatherDesc || '').replace(/'/g, "\\'");
        const safeRange = (rangeLabel || '').replace(/'/g, "\\'");
        const safeSource = (day.weather?.source || '').replace(/'/g, "\\'");
        const safeIconUrl = (wInfo.iconUrl || '').replace(/'/g, "\\'");

        return `
          <div onclick="WeatherModule.showHourlyDetail('${safePort}', '${day.date}', '${tStr}', '${safeWeather}', '${wInfo.icon}', '${wInfo.color}', '${wInfo.temp}', '${wInfo.pop}', '${wInfo.wind || ''}', '${day.weather?.waveInfo || ''}', '${safeRange}', '${safeSource}', '${safeIconUrl}')"
               class="min-w-[70px] flex-1 flex flex-col items-center justify-between p-2 rounded-2xl bg-white border-2 border-blue-100 hover:border-blue-400 active:scale-95 transition-all shadow-2xs text-center shrink-0 cursor-pointer">
            <span class="font-mono font-black text-blue-700 text-[10px] bg-blue-50 px-1.5 py-0.5 rounded-md border border-blue-100 w-full text-center">${tStr}</span>
            <div class="my-1 p-1 rounded-xl bg-slate-50 flex items-center justify-center shrink-0">
              ${this.getWeatherIconHtml(wInfo.icon, "w-6 h-6", wInfo.color, wInfo.iconUrl)}
            </div>
            <span class="font-extrabold text-slate-800 text-[10px] leading-tight block w-full truncate px-0.5">${shortWeather}</span>
            ${tempStr ? `<div class="mt-1">${tempStr}</div>` : ''}
            ${popStr ? `<div class="mt-0.5">${popStr}</div>` : ''}
          </div>
        `;
      } else {
        let offReason = '航海中';
        if (slotMin < startMin - 35) offReason = '入港前';
        else if (slotMin > endMin + 35) offReason = '出港後';

        return `
          <div class="min-w-[70px] flex-1 flex flex-col items-center justify-between p-2 rounded-2xl bg-slate-50/60 border border-dashed border-slate-200 text-center opacity-40 shrink-0 select-none">
            <span class="font-mono text-slate-400 text-[10px] mb-1 font-semibold">${tStr}</span>
            <div class="my-2 text-slate-300">
              <i data-lucide="minus" class="w-4 h-4"></i>
            </div>
            <span class="text-[9px] text-slate-400 font-semibold">${offReason}</span>
          </div>
        `;
      }
    }).join('');

    let providerBadge = '';
    if (day.weather?.isCwa || day.weather?.source?.includes('CWA') || day.port?.includes('基隆')) {
      providerBadge = `<span class="text-[9px] font-bold bg-cyan-100 text-cyan-900 border border-cyan-300 px-1.5 py-0.2 rounded flex items-center gap-1 shadow-2xs">
        <span class="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse"></span> 🇹🇼 台湾CWA
      </span>`;
    } else if (day.weather?.isNaver || day.weather?.source?.includes('NAVER') || day.port?.includes('釜山')) {
      providerBadge = `<span class="text-[9px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-300 px-1.5 py-0.2 rounded flex items-center gap-1 shadow-2xs">
        <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> 🇰🇷 NAVER天気
      </span>`;
    }

    return `
      <div class="space-y-1.5">
        <div class="flex items-center justify-between gap-1 text-[11px] mb-1 flex-wrap">
          <span class="font-bold ${rangeBadgeBg} px-2 py-0.5 rounded-lg text-[10px]">${rangeLabel}</span>
          <div class="flex items-center gap-1 flex-wrap">
            ${providerBadge}
            ${forecastDateBadge}
            ${relBadge}
          </div>
        </div>
        <!-- 横スクロールタイムラインストリップ -->
        <div class="flex items-stretch gap-2 overflow-x-auto pb-1.5 pt-0.5 -mx-1 px-1 scrollbar-none">
          ${chipsHtml}
        </div>
      </div>
    `;
  },

  renderWeatherBadge(weatherData, day) {
    if (!day || day.type === 'sea') {
      return `
        <div class="bg-sky-50/70 border border-sky-100/80 rounded-xl p-3 text-xs text-sky-800">
          <div class="flex items-center gap-2 font-semibold">
            <span>🌊 終日航海（洋上クルージング）</span>
          </div>
        </div>
      `;
    }

    if (!weatherData || !weatherData.forecasts || weatherData.forecasts.length === 0) {
      return `<div class="text-xs text-slate-400">気象データなし</div>`;
    }

    const normDate = this.normalizeDate(day.date);
    let targetForecast = null;
    if (normDate && weatherData.forecasts) {
      targetForecast = weatherData.forecasts.find(f => f.date === normDate || (f.datetime && f.datetime.startsWith(normDate)));
    }
    if (!targetForecast) {
      targetForecast = weatherData.forecasts[0];
    }

    const waveText = targetForecast.wave || weatherData.waveInfo || "";
    const popText = targetForecast.pop || "--";
    const tempText = (targetForecast.tempMax && targetForecast.tempMax !== "--") 
      ? `${targetForecast.tempMin && targetForecast.tempMin !== "--" ? targetForecast.tempMin + " 〜 " : ""}${targetForecast.tempMax}` 
      : (targetForecast.tempMax || "--");
    const relBadge = targetForecast.reliability 
      ? `<span class="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">確度 ${targetForecast.reliability}</span>`
      : "";

    // 2時間おきの時間帯チップも詳細カード内に表示
    const timeSlots = this.getTimeSlotsForDay(day);
    const chipsHtml = timeSlots.map((tStr) => {
      const wInfo = this.getWeatherAtTime(weatherData, day.date, tStr);
      if (!wInfo) return '';
      const tempStr = (wInfo.temp && wInfo.temp !== '--')
        ? `<span class="text-amber-800 font-bold text-[10px] bg-amber-50/90 px-1 py-0.2 rounded border border-amber-200/60">${wInfo.temp}</span>`
        : '';
      const popStr = (wInfo.pop && wInfo.pop !== '--')
        ? `<span class="text-sky-700 font-semibold text-[9px]">☔${wInfo.pop}</span>`
        : '';

      return `
        <div class="inline-flex items-center gap-1 bg-white/90 hover:bg-blue-50/60 transition border border-slate-200/80 rounded-lg px-2 py-0.5 text-[11px] shadow-2xs whitespace-nowrap">
          <span class="font-mono font-extrabold text-slate-700 text-[10px] bg-slate-100 px-1 py-0.2 rounded">${tStr}</span>
          <span class="p-0.5">${this.getWeatherIconHtml(wInfo.icon, "w-4 h-4", wInfo.color, wInfo.iconUrl)}</span>
          <span class="font-bold text-slate-800 text-[11px]">${wInfo.weather}</span>
          ${tempStr}
          ${popStr}
        </div>
      `;
    }).join('');

    return `
      <div class="bg-blue-50/90 border border-blue-100/80 rounded-xl p-3 text-xs text-slate-700 shadow-sm space-y-2">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div class="flex items-center gap-2 font-medium">
            <span class="p-1 rounded-lg bg-white shadow-xs">${this.getWeatherIconHtml(targetForecast.icon, "w-6 h-6", targetForecast.color, targetForecast.iconUrl)}</span>
            <span class="font-extrabold text-slate-900 text-sm">${targetForecast.weather}</span>
            ${relBadge}
          </div>
          <div class="flex items-center gap-2">
            ${tempText !== "--" ? `<span class="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-bold border border-amber-200/50">${tempText}</span>` : ""}
            ${popText !== "--" ? `<span class="px-2 py-0.5 rounded bg-sky-100 text-sky-800 font-bold border border-sky-200">☔ ${popText}</span>` : ""}
          </div>
        </div>

        ${chipsHtml ? `
          <div class="pt-1.5 border-t border-blue-100/70">
            <div class="text-[10px] font-bold text-slate-500 mb-1">【時間帯別（2時間おき）予報】</div>
            <div class="flex items-center gap-1.5 flex-wrap">
              ${chipsHtml}
            </div>
          </div>
        ` : ""}

        ${waveText ? `
          <div class="pt-1 border-t border-blue-100/60 flex items-center justify-between text-[11px] text-slate-600">
            <span class="flex items-center gap-1"><i data-lucide="waves" class="w-3.5 h-3.5 text-cyan-600"></i> 海況: <b>${waveText}</b></span>
            ${targetForecast.wind ? `<span class="text-slate-500 truncate max-w-[200px]"><i data-lucide="wind" class="w-3 h-3 inline"></i> ${targetForecast.wind}</span>` : ""}
          </div>
        ` : ""}

        ${targetForecast.advice ? `
          <div class="mt-1 p-2 rounded-lg bg-white/90 text-[11px] text-slate-600 border border-slate-100">
            ${targetForecast.advice}
          </div>
        ` : ""}
      </div>
    `;
  },

  renderWeatherModalContent(weatherData, portName) {
    if (!weatherData || !weatherData.forecasts) {
      return `<p class="text-center text-slate-500 py-6">気象情報を取得できませんでした。</p>`;
    }

    const forecasts = weatherData.forecasts;
    return `
      <div class="space-y-4">
        <div class="flex items-center justify-between bg-sky-50 p-3 rounded-xl border border-sky-100">
          <div>
            <h4 class="font-bold text-slate-800 text-base">${portName}の気象情報</h4>
            <p class="text-xs text-slate-500">情報元: ${weatherData.source || "気象庁 (JMA)"} ${weatherData.publishingOffice ? `(${weatherData.publishingOffice})` : ""}</p>
          </div>
          <span class="px-2 py-1 rounded-full text-xs font-semibold bg-sky-600 text-white flex items-center gap-1">
            <i data-lucide="radio" class="w-3 h-3"></i> リアルタイム連動
          </span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
          ${forecasts.slice(0, 3).map((f, i) => `
            <div class="bg-white rounded-xl p-3 border border-slate-200 shadow-sm">
              <div class="flex items-center justify-between text-xs font-bold text-slate-500 mb-1">
                <span>${f.date || (i === 0 ? "今日" : (i === 1 ? "明日" : "明後日"))}</span>
                ${f.reliability ? `<span class="px-1.5 py-0.2 rounded text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">確度 ${f.reliability}</span>` : ""}
              </div>
              <div class="flex items-center gap-2 mb-2">
                ${this.getWeatherIconHtml(f.icon, "w-7 h-7", f.color, f.iconUrl)}
                <div class="font-bold text-slate-800 text-sm">${f.weather}</div>
              </div>
              <div class="space-y-1 text-xs text-slate-600">
                <div class="flex justify-between"><span>気温:</span><b class="text-amber-700">${f.tempMin || "--"} 〜 ${f.tempMax || "--"}</b></div>
                <div class="flex justify-between"><span>降水確率:</span><b class="text-sky-600">${f.pop || "--"}</b></div>
                ${f.wave ? `<div class="flex justify-between"><span>波の高さ:</span><b>${f.wave}</b></div>` : ""}
                ${f.wind ? `<div class="text-[11px] text-slate-500 mt-1 border-t pt-1">風: ${f.wind}</div>` : ""}
              </div>
            </div>
          `).join('')}
        </div>

        ${forecasts[0] && forecasts[0].advice ? `
          <div class="bg-amber-50/80 border border-amber-200/70 p-3 rounded-xl text-xs text-amber-900">
            <div class="font-bold flex items-center gap-1 mb-1">
              <i data-lucide="compass" class="w-4 h-4 text-amber-600"></i> クルーズ乗船・寄港地アドバイス
            </div>
            <div>${forecasts[0].advice}</div>
          </div>
        ` : ""}
      </div>
    `;
  },

  /**
   * 時間帯別天気枠クリック時の詳細モーダルポップアップ
   */
  showHourlyDetail(portName, dateStr, timeStr, fullWeather, icon, color, temp, pop, wind, wave, rangeLabel, source = "", iconUrl = "") {
    let modal = document.getElementById('hourly-detail-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'hourly-detail-modal';
      modal.className = 'fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 transition-opacity duration-200';
      modal.onclick = (e) => {
        if (e.target === modal) modal.classList.add('hidden');
      };
      document.body.appendChild(modal);
    }

    const iconHtml = this.getWeatherIconHtml(icon, "w-12 h-12", color, iconUrl);

    // 正しいデータ提供元の判定
    let sourceLabel = '';
    if (portName.includes('基隆') || (source && source.includes('CWA'))) {
      sourceLabel = '🇹🇼 台湾中央気象署 (CWA) / Open-Meteo Marine連携';
    } else if (portName.includes('釜山') || (source && source.includes('NAVER'))) {
      sourceLabel = '🇰🇷 NAVER天気 (네이버 날씨 / 韓国気象庁KMA連携)';
    } else if (source && !source.includes('undefined')) {
      sourceLabel = source;
    } else if (window.location.pathname.includes('yahoo') || typeof YahooAppState !== 'undefined') {
      sourceLabel = 'Yahoo! JAPAN 天気・災害';
    } else {
      sourceLabel = '気象庁 (JMA)';
    }

    modal.innerHTML = `
      <div class="bg-white rounded-3xl max-w-sm w-full shadow-2xl border border-slate-200 p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
        <!-- ヘッダー -->
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <div class="text-xs text-blue-600 font-extrabold">${dateStr}</div>
            <h3 class="text-base font-black text-slate-900">${portName}</h3>
          </div>
          <button onclick="document.getElementById('hourly-detail-modal').classList.add('hidden')" class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition cursor-pointer">
            <i data-lucide="x" class="w-4 h-4"></i>
          </button>
        </div>

        <!-- メイン天気表示 (省略なしフルネーム) -->
        <div class="bg-gradient-to-br from-blue-50/70 to-slate-50 p-4 rounded-2xl border border-blue-100/80 flex items-center gap-4">
          <div class="p-2 rounded-2xl bg-white shadow-xs border border-blue-100 shrink-0 flex items-center justify-center">
            ${iconHtml}
          </div>
          <div class="space-y-1 min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <span class="font-mono font-black text-xs px-2 py-0.5 rounded-md bg-blue-600 text-white inline-block">${timeStr}</span>
              ${rangeLabel ? `<span class="text-[10px] font-bold text-slate-500 truncate">${rangeLabel}</span>` : ''}
            </div>
            <div class="font-black text-base md:text-lg text-slate-900 leading-tight break-words">${fullWeather || '晴れ'}</div>
          </div>
        </div>

        <!-- 気温・降水確率・風・波 グリッド -->
        <div class="grid grid-cols-2 gap-2 text-xs">
          <div class="bg-amber-50/70 border border-amber-200/70 p-2.5 rounded-xl flex items-center gap-2">
            <i data-lucide="thermometer" class="w-4 h-4 text-amber-600 shrink-0"></i>
            <div>
              <span class="text-[10px] text-amber-700 block font-semibold">予想気温</span>
              <b class="text-slate-900 text-sm">${temp || '--'}</b>
            </div>
          </div>
          <div class="bg-sky-50/70 border border-sky-200/70 p-2.5 rounded-xl flex items-center gap-2">
            <i data-lucide="umbrella" class="w-4 h-4 text-sky-600 shrink-0"></i>
            <div>
              <span class="text-[10px] text-sky-700 block font-semibold">降水確率</span>
              <b class="text-slate-900 text-sm">${pop || '--'}</b>
            </div>
          </div>
          ${wind ? `
          <div class="bg-slate-50 border border-slate-200 p-2.5 rounded-xl flex items-center gap-2 col-span-2">
            <i data-lucide="wind" class="w-4 h-4 text-slate-600 shrink-0"></i>
            <div class="truncate">
              <span class="text-[10px] text-slate-500 block font-semibold">風速・風向き</span>
              <b class="text-slate-800 text-xs truncate block">${wind}</b>
            </div>
          </div>` : ''}
          ${wave ? `
          <div class="bg-cyan-50/70 border border-cyan-200/70 p-2.5 rounded-xl flex items-center gap-2 col-span-2">
            <i data-lucide="waves" class="w-4 h-4 text-cyan-600 shrink-0"></i>
            <div class="truncate">
              <span class="text-[10px] text-cyan-700 block font-semibold">波高 (海況)</span>
              <b class="text-slate-800 text-xs truncate block">${wave}</b>
            </div>
          </div>` : ''}
        </div>

        <div class="text-[10px] text-slate-500 text-center font-medium bg-slate-50 py-1.5 px-3 rounded-xl border border-slate-100">
          気象データ提供: <span class="font-bold text-slate-800">${sourceLabel}</span>
        </div>

        <!-- 閉じるボタン -->
        <button onclick="document.getElementById('hourly-detail-modal').classList.add('hidden')" class="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer">
          閉じる
        </button>
      </div>
    `;

    modal.classList.remove('hidden');
    if (window.lucide) lucide.createIcons();
  }
};

