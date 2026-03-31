document.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("hud");
    const ctx    = canvas.getContext("2d");
    let centerX  = canvas.width  / 2;
    let centerY  = canvas.height / 2;

    function resizeCanvas() {
        centerX = canvas.width  / 2;
        centerY = canvas.height / 2;
    }
    window.addEventListener("resize", resizeCanvas);

    function drawHUD(roll, pitch, yaw) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.save();

        ctx.translate(centerX, centerY);
        ctx.rotate(-roll);
        // 限制 pitch 偏移量，避免超出畫布
        const maxPitch = 0.6; // 約 ±34 度
        const limitedPitch = Math.max(Math.min(pitch, maxPitch), -maxPitch);
        const pitchOffset = limitedPitch * centerY;
        ctx.translate(0, pitchOffset);

        // 計算對角線長度，確保填滿畫布
        const diag = Math.sqrt(canvas.width * canvas.width + canvas.height * canvas.height);
        const halfDiag = diag / 2;

        // 天空
        ctx.fillStyle = "#2c82ff";
        ctx.fillRect(-halfDiag, -halfDiag, diag, halfDiag);

        // 水面/地面
        ctx.fillStyle = "#3e9e9e";
        ctx.fillRect(-halfDiag, 0, diag, halfDiag);

        ctx.strokeStyle = "#00ffcc";                     // 水平線
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-200, 0);
        ctx.lineTo( 200, 0);
        ctx.stroke();

        ctx.restore();

        ctx.strokeStyle = "#ffffff";                     // 準心
        ctx.beginPath();
        ctx.moveTo(centerX - 10, centerY);
        ctx.lineTo(centerX + 10, centerY);
        ctx.moveTo(centerX, centerY - 10);
        ctx.lineTo(centerX, centerY + 10);
        ctx.stroke();

        const yawDeg = ((yaw * 180 / Math.PI) + 360) % 360;
        ctx.fillStyle = "#ffcc00";
        ctx.font = "16px Arial";
        ctx.textAlign = "left";
        ctx.fillText(`Yaw: ${yawDeg.toFixed(1)}°`, 10, 20);
    }

    /* Socket.IO */
    const socket = io();

    socket.on("attitude", ({ roll, pitch, yaw }) => {
        drawHUD(roll, pitch, yaw);

        document.getElementById("roll").textContent  = (roll  * 180 / Math.PI).toFixed(1);
        document.getElementById("pitch").textContent = (pitch * 180 / Math.PI).toFixed(1);
         document.getElementById("yaw").textContent  =(((yaw   * 180 / Math.PI)+360) % 360 ).toFixed(1);
    });
});
