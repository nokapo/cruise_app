/**
 * Map Module (Leafletを使用した航路マップ描画ハンドラー)
 * ※終日航海日はマップにプロットせず、寄港地のみをプロットして航路を結びます
 */

let cruiseMap = null;
let routePolyline = null;
let markersLayer = null;

const MapModule = {
  initMap(elementId = "map") {
    const el = document.getElementById(elementId);
    if (!el) return;

    if (cruiseMap) {
      cruiseMap.remove();
      cruiseMap = null;
    }

    // 沖縄・先島諸島・台湾北部周辺を中心にした初期ビュー
    cruiseMap = L.map(elementId, {
      zoomControl: true,
      scrollWheelZoom: false
    }).setView([25.2, 124.8], 6);

    // OpenStreetMap標準タイル（APIキー不要・日本〜台湾全海域対応）
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 18
    }).addTo(cruiseMap);

    markersLayer = L.layerGroup().addTo(cruiseMap);
  },

  renderRoute(schedule, shipName) {
    if (!cruiseMap) {
      this.initMap();
    }
    if (!markersLayer) {
      markersLayer = L.layerGroup().addTo(cruiseMap);
    }
    markersLayer.clearLayers();
    if (routePolyline) {
      cruiseMap.removeLayer(routePolyline);
      routePolyline = null;
    }

    const latLngs = [];
    const bounds = L.latLngBounds();

    schedule.forEach((day) => {
      // 終日航海日はプロットしない（ユーザー指定要件）
      if (day.type === 'sea') {
        return;
      }

      const lat = day.lat;
      const lng = day.lng;

      if (lat && lng) {
        const point = [lat, lng];
        latLngs.push(point);
        bounds.extend(point);

        // カスタムマーカーアイコン作成
        const isDepArr = day.type === 'departure' || day.type === 'arrival';
        let markerColor = 'bg-blue-600';
        if (isDepArr) markerColor = 'bg-emerald-600 ring-4 ring-emerald-200';

        const customIcon = L.divIcon({
          className: 'custom-map-pin',
          html: `
            <div class="flex items-center justify-center ${markerColor} text-white font-extrabold text-xs rounded-full w-7 h-7 shadow-lg border-2 border-white transform transition hover:scale-125">
              ${day.dayNumber}
            </div>
          `,
          iconSize: [28, 28],
          iconAnchor: [14, 14]
        });

        const weatherPreview = day.weather && day.weather.forecasts && day.weather.forecasts[0]
          ? `<div class="mt-1 text-xs text-slate-600 flex items-center gap-1 font-medium bg-slate-50 p-1 rounded">
               <span>${day.weather.forecasts[0].weather}</span>
               <span class="text-amber-700">(${day.weather.forecasts[0].tempMax || "--"})</span>
             </div>`
          : '';

        const popupContent = `
          <div class="p-3 text-slate-800 min-w-[200px]">
            <div class="flex items-center justify-between gap-2 border-b border-slate-100 pb-1 mb-1">
              <span class="text-xs font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">Day ${day.dayNumber}</span>
              <span class="text-xs text-slate-500">${day.date} (${day.weekday})</span>
            </div>
            <div class="font-bold text-base text-slate-900">${day.port}</div>
            <div class="text-xs text-slate-600 mt-0.5">
              入港 ${day.arrive} / 出港 ${day.depart}
            </div>
            ${weatherPreview}
            <div class="mt-2 text-xs text-slate-500 line-clamp-2">${day.highlight || ''}</div>
          </div>
        `;

        const marker = L.marker(point, { icon: customIcon }).bindPopup(popupContent);
        markersLayer.addLayer(marker);
      }
    });

    if (latLngs.length > 1) {
      // 航路ライン（グロー効果＋破線）
      L.polyline(latLngs, {
        color: '#0284c7',
        weight: 6,
        opacity: 0.3,
        lineCap: 'round'
      }).addTo(markersLayer);

      routePolyline = L.polyline(latLngs, {
        color: '#0369a1',
        weight: 3,
        opacity: 0.9,
        dashArray: '8, 8',
        lineCap: 'round'
      }).addTo(markersLayer);

      if (bounds.isValid()) {
        cruiseMap.fitBounds(bounds, { padding: [40, 40], maxZoom: 8 });
      }
    }

    setTimeout(() => {
      if (cruiseMap) cruiseMap.invalidateSize();
    }, 200);
  }
};
