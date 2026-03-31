let map;
let boatMarker;
let baseMaps;

function initMap() {
    if (map) return;

    // 1. 定義圖層
    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 });
    const googleSat = L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', { maxZoom: 20 });

    // 2. 初始化地圖
    map = L.map('map', {
        center: [22.727, 120.327],
        zoom: 7,
        layers: [googleSat]
    });

    baseMaps = { "衛星地圖": googleSat, "街道地圖": osm };
    L.control.layers(baseMaps).addTo(map);

    // 3. 定義船體圖標 (使用 SVG 箭頭)
    // 我們將 SVG 包在一個 div 裡，方便之後控制旋轉
    const boatIcon = L.divIcon({
        className: 'boat-icon-container',
        html: `
            <div id="boat-direction-arrow" style="transform: rotate(0deg); transition: transform 0.2s ease-in-out;">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2L4.5 20.29L5.21 21L12 18L18.79 21L19.5 20.29L12 2Z" fill="#ff3333" stroke="white" stroke-width="1.5"/>
                </svg>
            </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 20] // 確保旋轉中心在箭頭中心
    });

    // 4. 初始化無人船標記
    boatMarker = L.marker([22.727, 120.327], { icon: boatIcon }).addTo(map);
    
    console.log("地圖與旋轉圖標已載入");
}

/**
 * 同時更新位置與船頭指向
 * @param {number} lat 緯度
 * @param {number} lng 經度
 * @param {number} heading 偏航角 (角度制 0~360)
 */
function updateBoatState(lat, lng, heading) {
    if (boatMarker) {
        // 更新位置
        boatMarker.setLatLng([lat, lng]);

        // 更新旋轉角度
        const arrow = document.getElementById('boat-direction-arrow');
        if (arrow) {
            arrow.style.transform = `rotate(${heading}deg)`;
        }
    }
}

// 為了相容你原本的 data.js 調用，保留此 function
function setCurrentPosition(lat, lng) {
    if (boatMarker) {
        boatMarker.setLatLng([lat, lng]);
    }
}

window.addEventListener('load', initMap);