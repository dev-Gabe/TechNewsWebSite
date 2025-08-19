const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./database.db');

db.run(`
    CREATE TABLE IF NOT EXISTS usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE,
        senha_hash TEXT,
        email TEXT UNIQUE,
        google_id TEXT UNIQUE,
        name TEXT,
        picture TEXT,
        criado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
        ultimo_login DATETIME
    )
`);

// Tabela para registrar tentativas de login (sistema anti-bruteforce)
db.run(`
    CREATE TABLE IF NOT EXISTS tentativas_login (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ip_address TEXT NOT NULL,
        username TEXT,
        sucesso BOOLEAN NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        user_agent TEXT
    )
`);

// Tabela para IPs bloqueados
db.run(`
    CREATE TABLE IF NOT EXISTS ips_bloqueados (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ip_address TEXT UNIQUE NOT NULL,
        bloqueado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
        tentativas_falhadas INTEGER NOT NULL,
        liberado_em DATETIME
    )
`);

module.exports = db;