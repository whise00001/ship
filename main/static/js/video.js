document.addEventListener('DOMContentLoaded', function() {
    const video = document.getElementById('video-stream');
    const status = document.getElementById('video-connection-status');

    function setVideoStatus(connected) {
        if (connected) {
            status.textContent = '影像連接：正常';
            status.className = 'status connected';
        } else {
            status.textContent = '影像連接：等待更新';
            status.className = 'status disconnected';
        }
    }

    // 當影像載入成功
    video.onload = function() {
        setVideoStatus(true);
    };

    // 當影像載入失敗
    video.onerror = function() {
        setVideoStatus(false);
    };

    // 初始狀態
    setVideoStatus(false);
});