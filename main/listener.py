import json, time
import redis
from colorama import Fore, Style
from getMAVLink import connect_mavlink
from pymavlink import mavutil
from typing import Dict, Any
from datetime import datetime, timezone, timedelta

# ───────── Redis 連線 ─────────
r = redis.Redis(host='localhost', port=6379, decode_responses=True)

# ───────── 全域封包容器 ─────────
telemetry: Dict[str, Any] = {
    "gps":            {},    # lat lon satellites
    "attitude":       {},    # roll pitch yaw
    "Speed_Heading":  {},     # 速度 heading 
    "status":         {},
    "proximity": []
}

# ───────── 過濾器函式 ─────────
def filter_and_update(msg:mavutil.mavlink.MAVLink_message):
    """MAVLink message，更新 telemetry dict，並彩色列印"""

    t = msg.get_type()# 取得訊息種類

    # 更新時間
    taiwan_tz = timezone(timedelta(hours=8))
    now = datetime.now(taiwan_tz)
    telemetry["timestamp"] = now.strftime("%Y-%m-%d %H:%M:%S")

    if t == 'GPS_RAW_INT':
        telemetry["gps"] = {
            'latitude': msg.lat,
            'longitude': msg.lon,
            'satellites_visible': msg.satellites_visible,
        }
        # print(f"{Fore.GREEN}GPS 數據: {telemetry['gps']}{Style.RESET_ALL}")

    elif t == 'ATTITUDE':
        telemetry["attitude"] = {
            'roll': msg.roll, 
            'pitch': msg.pitch, 
            'yaw': msg.yaw
        }   
        print(f"{Fore.CYAN}三項姿態數據: {telemetry['attitude']}{Style.RESET_ALL}")

    elif t == 'VFR_HUD':
        telemetry["Speed_Heading"] = {
            'groundspeed': msg.groundspeed, #速度
            'heading': msg.heading, #航向（方向）
        }
        # print(f"{Fore.YELLOW}速度、方位: {telemetry['Speed_Heading']}{Style.RESET_ALL}")
    
    elif t == 'HEARTBEAT':
        # 儲存飛控模式 (Base Mode) 和武裝狀態 (System Status)
        telemetry["status"] = {
            'system_status': msg.system_status, # 飛控系統目前的狀況
            'base_mode': msg.base_mode, # 主要反映硬體底層的狀態，而不是航行模式。
            'custom_mode': msg.custom_mode # 模式名稱 (Mode) 0:manual 5:LOITER 10:AUTO
        }
        
    elif t == 'OBSTACLE_DISTANCE':
        # distances 是一個包含 72 個點的陣列，單位通常是公分
        # 我們將其轉成公尺方便網頁顯示
        raw_distances = msg.distances 
        # 65535 或 0 通常代表無數據，這裡做簡單處理
        processed_distances = [d if d < 65535 else 2000 for d in raw_distances] 
        
        telemetry["proximity"] = processed_distances

        print(f"{Fore.MAGENTA}避障數據更新，最近距離: {min(processed_distances)} cm{Style.RESET_ALL}")
    
    # 每次更新後，序列化成 JSON 寫進 Redis
    r.set('telemetry', json.dumps(telemetry))

# ───────── 主程式 ─────────
def main():
    conn = connect_mavlink()   # UDP 127.0.0.1:14551
    while True:
        try:
            msg = conn.recv_match(blocking=True, timeout=1.0)
            if msg:
                filter_and_update(msg)
        except Exception as e:
            print("接收/解析錯誤:", e)
            time.sleep(1)

if __name__ == "__main__":
    main()

