"""Central MySQL connection settings, configurable through environment variables."""
import os
import mysql.connector
from mysql.connector import Error

def get_db():
    return mysql.connector.connect(
        host=os.getenv('DB_HOST','127.0.0.1'),
        port=int(os.getenv('DB_PORT','3306')),
        user=os.getenv('DB_USER','root'),
        password=os.getenv('DB_PASSWORD',''),
        database=os.getenv('DB_NAME','dacn1'),
        charset='utf8mb4',
        autocommit=False,
        connection_timeout=8,
    )

def get_cursor():
    conn=get_db()
    return conn, conn.cursor(dictionary=True)
