"""
app.py
功能：
1. /get_data     ─ 回傳 Redis 中最新的 telemetry JSON
2. /video_feed   ─ USB 攝像頭 MJPEG 串流（/mjpeg 同功能，給 Mission Planner）
3. Socket.IO     ─ 即時推送 attitude / telemetry
4. Google Maps   ─ 前端互動
"""

from flask import Flask, Response, jsonify, render_template
from flask_socketio import SocketIO
from flask import request 
import redis, json, time, cv2, os
from dotenv import load_dotenv
import numpy

# ── 基本初始化 ────────────────────────────────────
app = Flask(__name__, static_folder="static", template_folder="templates")
socketio = SocketIO(app, cors_allowed_origins="*")  # 預設 threading mode

# ── Redis ────────────────────────────────────────
r = redis.Redis(host="localhost", port=6379, decode_responses=True)

# ── Google Maps API KEY ──────────────────────────
load_dotenv()
GOOGLE_MAPS_API_KEY = os.getenv("GOOGLE_MAPS_API_KEY", "")

# ── USB 攝像頭設定 (0)─────────────────────────────
cap = cv2.VideoCapture(3)
cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
cap.set(cv2.CAP_PROP_FPS, 30)

def generate_mjpeg():
    """
    產生 MJPEG byte stream：
    1) boundary 統一用 frame
    2) Content-Length = JPEG buffer 真實長度
    3) 讀不到畫面時 sleep → 不中斷整條串流
    """
    # while True:
    #     ok, frame = cap.read()
    #     if not ok:
    #         socketio.sleep(0.1)   # 暫等再重讀
    #         continue

    #     ok, buffer = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 90])
    #     if not ok:
    #         continue

    #     jpg_bytes = buffer.tobytes()
    #     yield (b"--frame\r\n"
    #            b"Content-Type: image/jpeg\r\n"
    #            b"Content-Length: " + str(len(jpg_bytes)).encode() + b"\r\n\r\n" +
    #            jpg_bytes + b"\r\n")
    #     socketio.sleep(1/30)      # ≈ 30 FPS

# ── Redis → Socket.IO 背景橋接 ───────────────────
def redis_bridge():
    while True:
        raw = r.get("telemetry")
        if raw:
            try:
                packet = json.loads(raw)

                # 推整包給需要者
                socketio.emit("telemetry", packet)

                # 只推姿態給 HUD
                att = packet.get("attitude", {})
                socketio.emit("attitude", {
                    "roll":  att.get("roll"),
                    "pitch": att.get("pitch"),
                    "yaw":   att.get("yaw")
                })
            except json.JSONDecodeError:
                pass
        socketio.sleep(0.05)     # 20 Hz

socketio.start_background_task(redis_bridge)

# ── 路由 ─────────────────────────────────────────
@app.route("/")
def index():
    return render_template("index.html", api_key=GOOGLE_MAPS_API_KEY)

@app.route("/video_feed")
def video_feed():
    return Response(generate_mjpeg(),
                    mimetype="multipart/x-mixed-replace; boundary=frame")

@app.route("/mjpeg")
def mjpeg():
    return Response(generate_mjpeg(),
                    mimetype="multipart/x-mixed-replace; boundary=frame")

@app.route("/get_data")
def get_data():
    data = r.get("telemetry")
    return jsonify(json.loads(data)) if data else jsonify({})

@app.route("/send_command", methods=["POST"])
def send_command():
    cmd = request.json.get("command")
    
    # 這裡需要存取你的 MAVLink 連線物件 (conn)
    # 建議將 mavlink 連線改為全域變數或透過特定函式取得
    try:
        from getMAVLink import conn # 假設你的連線物件叫 conn
        
        if cmd == "ARM":
            conn.mav.command_long_send(
                conn.target_system, conn.target_component,
                mavutil.mavlink.MAV_CMD_COMPONENT_ARM_DISARM,
                0, 1, 0, 0, 0, 0, 0, 0)
        elif cmd == "DISARM":
            conn.mav.command_long_send(
                conn.target_system, conn.target_component,
                mavutil.mavlink.MAV_CMD_COMPONENT_ARM_DISARM,
                0, 0, 0, 0, 0, 0, 0, 0)
        elif cmd == "RTL":
            # 切換模式為 RTL (ArduRover 通常是模式 6)
            conn.set_mode('RTL') 
            
        return jsonify({"status": "success", "message": f"Command {cmd} sent"})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

# ── 入口 ─────────────────────────────────────────
if __name__ == "__main__":
    socketio.run(app, host="0.0.0.0", port=5000, debug=True)
