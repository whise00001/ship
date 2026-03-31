"""
save_mysql.py
每 5 秒讀取 Redis 鍵 'telemetry'，
若有資料（合法 JSON 字串），寫入 MP_data.telemetry.frame
"""

import time, json, logging
import redis, mysql.connector
import os
from dotenv import load_dotenv

save_time = 5
logging.basicConfig(level=logging.INFO,
                    format="%(asctime)s %(levelname)s: %(message)s")

# ───────── Redis 連線 ─────────
r = redis.Redis(host='localhost', port=6379, decode_responses=True)

# ───────── MySQL 連線 ─────────
load_dotenv()
DB_HOST = os.getenv("DB_HOST")
DB_USER = os.getenv("DB_USER")
DB_PASSWORD = os.getenv("DB_PASSWORD")
DB_NAME = os.getenv("DB_NAME")

db = mysql.connector.connect(
    host = DB_HOST,
    user = DB_USER,
    password = DB_PASSWORD,       # ← 你的 root 密碼
    database = DB_NAME,
    use_pure = True              # 確保兼容 caching_sha2_password
)
cur = db.cursor()
logging.info("MySQL connected OK")

# ───────── 主迴圈 ─────────
# 登入MySQL，並且設定想要存入資料的間隔時間
while True:
    pkt = r.get('telemetry')
    if pkt:
        try:
            json.loads(pkt)  # 驗證是合法 JSON
            cur.execute("INSERT INTO telemetry (frame) VALUES (%s)", (pkt,))
            db.commit()
            logging.info("sync OK")
        except Exception as e:
            logging.warning("skip invalid JSON: %s", e)

    time.sleep(save_time) #每隔幾秒重複做一次 ，存入最新資料
