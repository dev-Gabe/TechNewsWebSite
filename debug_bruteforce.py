#!/usr/bin/env python3
"""
Script de debug para verificar o sistema anti-bruteforce
"""

import requests
import time
import json

BASE_URL = "http://localhost:3000/auth"

def debug_bruteforce():
    """Debug do sistema de bloqueio"""
    print("🔍 Debug do sistema anti-bruteforce...")
    
    data = {
        "username": "testuser2",
        "senha": "senhaerrada"
    }
    
    # Registrar usuário primeiro
    reg_data = {
        "username": "testuser2",
        "senha": "password123"
    }
    
    print("Registrando usuário testuser2...")
    response = requests.post(f"{BASE_URL}/registrar", json=reg_data)
    print(f"Registro: {response.json()}")
    
    print("\nIniciando tentativas de login com senha errada...")
    
    for i in range(8):  # Mais que o limite de 5
        print(f"\n--- Tentativa {i+1} ---")
        start_time = time.time()
        
        response = requests.post(f"{BASE_URL}/login", json=data)
        
        end_time = time.time()
        delay = end_time - start_time
        
        print(f"Status: {response.status_code}")
        print(f"Resposta: {response.json()}")
        print(f"Delay: {delay:.2f}s")
        
        # Verificar estatísticas após cada tentativa
        stats_response = requests.get(f"{BASE_URL}/stats")
        if stats_response.status_code == 200:
            stats = stats_response.json()['data']
            print(f"Stats - Total: {stats['totalTentativas']}, Falhadas: {stats['tentativasFalhadas']}, Bloqueados: {stats['ipsBloqueados']}")
        
        if "bloqueado" in response.json().get("error", "").lower():
            print("🚫 IP BLOQUEADO DETECTADO!")
            break
        
        time.sleep(1)  # Pausa entre tentativas

if __name__ == "__main__":
    debug_bruteforce()

