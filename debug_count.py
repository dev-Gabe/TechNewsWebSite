#!/usr/bin/env python3
"""
Debug da contagem de tentativas
"""

import sqlite3
from datetime import datetime, timedelta

def debug_count():
    """Debug da contagem"""
    try:
        conn = sqlite3.connect('database.db')
        cursor = conn.cursor()
        
        # Simular a query do Node.js
        janela_tempo = 10 * 60 * 1000  # 10 minutos em ms
        tempo_limite = datetime.now() - timedelta(milliseconds=janela_tempo)
        tempo_limite_iso = tempo_limite.isoformat()
        
        print(f"🔍 Debug da contagem de tentativas")
        print(f"Tempo limite: {tempo_limite_iso}")
        print(f"Agora: {datetime.now().isoformat()}")
        
        # Query exata do Node.js
        cursor.execute("""
            SELECT COUNT(*) as count FROM tentativas_login 
            WHERE ip_address = ? AND sucesso = 0 AND timestamp > ?
        """, ["::1", tempo_limite_iso])
        
        result = cursor.fetchone()
        print(f"Contagem de tentativas falhadas para IP ::1: {result[0]}")
        
        # Verificar todas as tentativas do IP
        cursor.execute("""
            SELECT timestamp, sucesso FROM tentativas_login 
            WHERE ip_address = ? 
            ORDER BY timestamp DESC
        """, ["::1"])
        
        tentativas = cursor.fetchall()
        print(f"\nTodas as tentativas do IP ::1:")
        for i, (timestamp, sucesso) in enumerate(tentativas[:10]):
            status = "✅" if sucesso else "❌"
            print(f"  {i+1}. {status} {timestamp}")
        
        # Verificar formato de timestamp
        cursor.execute("""
            SELECT timestamp FROM tentativas_login 
            WHERE ip_address = ? AND sucesso = 0
            ORDER BY timestamp DESC LIMIT 1
        """, ["::1"])
        
        ultimo_timestamp = cursor.fetchone()
        if ultimo_timestamp:
            print(f"\nÚltimo timestamp: {ultimo_timestamp[0]}")
            print(f"Tipo: {type(ultimo_timestamp[0])}")
        
        conn.close()
        
    except Exception as e:
        print(f"❌ Erro: {e}")

if __name__ == "__main__":
    debug_count()

