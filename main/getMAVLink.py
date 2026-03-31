from pymavlink import mavutil

def connect_mavlink():
    """連接 MAVLink 並回傳連線物件"""
    connection = mavutil.mavlink_connection('udp:127.0.0.1:14551')  # 端口要記得修改
    print("MAVLink 連線成功，等待訊息...")
    return connection