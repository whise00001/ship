let lastDataUpdate = 0;
let lastTimestamp = null;
let telemetryChart;
const MAX_DATA_POINTS = 20;


const ROVER_MODES = {
    0: "MANUAL (手動)",
    1: "ACRO (特技)",
    3: "STEERING (轉向輔助)",
    4: "HOLD (停止)",
    5: "LOITER (定點停泊)",
    10: "AUTO (自動任務)",
    11: "RTL (返航)",
    15: "GUIDED (引導)"
};

// 更新數據連線狀態
function updateDataConnectionStatus() {
    const status = document.getElementById('data-connection-status');
    const now = Date.now();
    if (now - lastDataUpdate < 3000) {
        status.textContent = '數據連接：正常';
        status.className = 'status connected';
    } else {
        status.textContent = '數據連接：等待更新';
        status.className = 'status disconnected';
    }
}

// 更新系統數據
function updateSystemData() {
    fetch('/get_data')
        .then(response => response.json())
        .then(data => {
            console.log('接收到的數據:', data);
            // 檢查 timestamp 是否有變化
            if (data.timestamp && data.timestamp !== lastTimestamp) {
                lastTimestamp = data.timestamp;
                lastDataUpdate = Date.now();
            }
            updateDataConnectionStatus();

            // 更新姿態資訊
            if (data.attitude && data.attitude.roll !== undefined && data.attitude.pitch !== undefined && data.attitude.yaw !== undefined) {
                document.getElementById('roll').textContent = (data.attitude.roll * (180/Math.PI)).toFixed(2) + '°';
                document.getElementById('pitch').textContent = (data.attitude.pitch * (180/Math.PI)).toFixed(2) + '°';
                document.getElementById('yaw').textContent = (data.attitude.yaw * (180/Math.PI)).toFixed(2) + '°';
            }
            // 在 data.js 的 updateSystemData 函式內：

            // 更新速度與方位
            if (data.Speed_Heading && data.Speed_Heading.groundspeed !== undefined && data.Speed_Heading.heading !== undefined) {
                const currentHeading = data.Speed_Heading.heading; // 這是無人船的當前航向
                document.getElementById('heading').textContent = currentHeading.toFixed(2) + '°';
                
                // 如果 GPS 數據也存在，就一起更新到地圖
                if (data.gps && data.gps.latitude !== undefined) {
                    const lat = data.gps.latitude / 1e7;
                    const lng = data.gps.longitude / 1e7;
                    
                    // 呼叫新寫的 updateBoatState
                    if (typeof updateBoatState === 'function') {
                        updateBoatState(lat, lng, currentHeading);
                    }
                }
            }

        

            if (data.status) {
                // 1. 處理導航模式 (custom_mode)
                const modeNum = data.status.custom_mode;
                const modeName = ROVER_MODES[modeNum] || `未知 (${modeNum})`;
                document.getElementById('nav-mode').textContent = modeName;

                // 2. 處理解鎖狀態 (base_mode)
                // MAVLink 中 base_mode 的第 7 位 (128) 代表 ARMED
                const isArmed = (data.status.base_mode & 128) !== 0;
                const armElement = document.getElementById('arm-status');
                
                if (isArmed) {
                    armElement.textContent = "已解鎖 (ARMED)";
                    armElement.style.color = "#ff4d4d"; // 紅色代表危險/運作中
                    armElement.classList.add('pulse'); // 可以加個閃爍效果
                } else {
                    armElement.textContent = "未解鎖 (DISARMED)";
                    armElement.style.color = "#2ecc71"; // 綠色代表安全
                    armElement.classList.remove('pulse');
                }
            }
            

            // 更新 GPS 數據
            if (data.gps && data.gps.latitude !== undefined && data.gps.longitude !== undefined) {
                const lat = data.gps.latitude / 1e7;  // 轉換為度
                const lng = data.gps.longitude / 1e7;
                // 檢查座標是否有效
                if (!isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) {
                    if (typeof setCurrentPosition === 'function') {
                        setCurrentPosition(lat, lng);
                    }
                    document.getElementById('latitude').textContent = lat.toFixed(6);
                    document.getElementById('longitude').textContent = lng.toFixed(6);
                    // 同步更新 current-coordinates 區塊
                    document.getElementById('current-coordinates').innerHTML = `緯度: ${lat.toFixed(6)}    經度: ${lng.toFixed(6)}`;
                }
                // 更新衛星精度（原本是數量，這裡假設用 satellites_visible）
                if (data.gps.satellites_visible !== undefined) {
                    document.getElementById('satellites').textContent = data.gps.satellites_visible;
                }
            }

            // 更新時間戳記
            document.getElementById('timestamp').textContent = new Date().toLocaleTimeString();
        })
        .catch(error => {
            console.error('Error fetching data:', error);
            updateDataConnectionStatus(); // 更新連接狀態為斷開
        });
}

function initChart() {
    const ctx = document.getElementById('realtimeChart').getContext('2d');
    telemetryChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [], // 時間標籤
            datasets: [{
                label: '地面速度 (m/s)',
                borderColor: '#3498db',
                backgroundColor: 'rgba(52, 152, 219, 0.2)',
                data: [],
                fill: true,
                tension: 0.4
            }, {
                label: '衛星數量',
                borderColor: '#e67e22',
                backgroundColor: 'transparent',
                data: [],
                dash: [5, 5], // 虛線區分
                yAxisID: 'y1', // 使用右側座標軸
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { title: { display: true, text: '時間' } },
                y: { 
                    beginAtZero: true, 
                    title: { display: true, text: '速度 (m/s)' } 
                },
                y1: {
                    position: 'right',
                    beginAtZero: true,
                    grid: { drawOnChartArea: false }, // 隱藏右軸網格線
                    title: { display: true, text: '衛星數' }
                }
            },
            animation: { duration: 0 } // 關閉動畫提高即時效能
        }
    });
}

// 初始化數據更新
document.addEventListener('DOMContentLoaded', function() {
    console.log('頁面載入完成，開始初始化數據更新');
    // 立即執行一次更新
    updateSystemData();
    // 設定定時更新
    setInterval(updateSystemData, 1000);
    setInterval(updateDataConnectionStatus, 1000);
}); 

