#!/usr/bin/env python3
"""
Script para verificar o banco de dados SQLite
"""

import sqlite3
import json
from datetime import datetime

def check_database():
    """Verifica o conteúdo do banco de dados"""
    try:
        conn = sqlite3.connect('database.db')
        cursor = conn.cursor()
        
        print("🔍 Verificando banco de dados...")
        
        # Verificar tentativas de login
        print("\n📊 Tentativas de login:")
        cursor.execute("""
            SELECT ip_address, username, sucesso, timestamp 
            FROM tentativas_login 
            ORDER BY timestamp DESC 
            LIMIT 10
        """)
        
        tentativas = cursor.fetchall()
        for tentativa in tentativas:
            ip, username, sucesso, timestamp = tentativa
            status = "✅ SUCESSO" if sucesso else "❌ FALHA"
            print(f"  {status} - {username} do IP {ip} em {timestamp}")
        
        # Contar tentativas falhadas por IP
        print("\n📈 Contagem de tentativas falhadas por IP:")
        cursor.execute("""
            SELECT ip_address, COUNT(*) as count
            FROM tentativas_login 
            WHERE sucesso = 0 
            GROUP BY ip_address
        """)
        
        contagens = cursor.fetchall()
        for ip, count in contagens:
            print(f"  IP {ip}: {count} tentativas falhadas")
        
        # Verificar IPs bloqueados
        print("\n🚫 IPs bloqueados:")
        cursor.execute("""
            SELECT ip_address, tentativas_falhadas, bloqueado_em, liberado_em
            FROM ips_bloqueados
        """)
        
        bloqueados = cursor.fetchall()
        if bloqueados:
            for ip, tentativas, bloqueado_em, liberado_em in bloqueados:
                print(f"  IP {ip}: {tentativas} tentativas, bloqueado em {bloqueado_em}, liberado em {liberado_em}")
        else:
            print("  Nenhum IP bloqueado encontrado")
        
        # Verificar tentativas recentes (últimos 10 minutos)
        print("\n⏰ Tentativas falhadas recentes (últimos 10 minutos) por IP:")
        cursor.execute("""
            SELECT ip_address, COUNT(*) as count
            FROM tentativas_login 
            WHERE sucesso = 0 
            AND timestamp > datetime('now', '-10 minutes')
            GROUP BY ip_address
        """)
        
        recentes = cursor.fetchall()
        for ip, count in recentes:
            print(f"  IP {ip}: {count} tentativas falhadas recentes")
            if count >= 5:
                print(f"    ⚠️  Este IP deveria estar bloqueado!")
        
        conn.close()
        
    except Exception as e:
        print(f"❌ Erro ao verificar banco: {e}")

if __name__ == "__main__":
    check_database()

