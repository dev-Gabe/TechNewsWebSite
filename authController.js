const bcrypt = require("bcrypt");
const db = require("./database/db");
const { OAuth2Client } = require("google-auth-library");

// Configurações do sistema anti-bruteforce
const LIMITE_TENTATIVAS = 5; // Máximo de tentativas falhadas
const TEMPO_BLOQUEIO = 15 * 60 * 1000; // 15 minutos em milissegundos
const JANELA_TEMPO = 10 * 60 * 1000; // 10 minutos para contar tentativas
const DELAY_BASE = 1000; // 1 segundo de delay base
const TEMPO_LIMPEZA = 24 * 60 * 60 * 1000; // 24 horas para limpeza de registros

// Função para aplicar delay progressivo baseado no número de tentativas
function aplicarDelayProgressivo(tentativas) {
    if (tentativas <= 1) return 0;
    
    // Delay progressivo: 1s, 2s, 4s, 8s, 16s...
    const delay = DELAY_BASE * Math.pow(2, Math.min(tentativas - 1, 5));
    return new Promise(resolve => setTimeout(resolve, delay));
}

// Função para limpeza automática de registros antigos
function limparRegistrosAntigos() {
    const tempoLimite = new Date(Date.now() - TEMPO_LIMPEZA).toISOString();
    
    // Limpar tentativas antigas bem-sucedidas
    db.run(
        "DELETE FROM tentativas_login WHERE sucesso = 1 AND timestamp < ?",
        [tempoLimite],
        function(err) {
            if (err) {
                console.error("Erro ao limpar tentativas antigas:", err);
            } else if (this.changes > 0) {
                console.log(`🧹 Limpeza automática: ${this.changes} registros de tentativas bem-sucedidas removidos`);
            }
        }
    );
    
    // Limpar IPs bloqueados que já foram liberados há mais de 24h
    db.run(
        "DELETE FROM ips_bloqueados WHERE liberado_em IS NOT NULL AND liberado_em < ?",
        [tempoLimite],
        function(err) {
            if (err) {
                console.error("Erro ao limpar IPs bloqueados antigos:", err);
            } else if (this.changes > 0) {
                console.log(`🧹 Limpeza automática: ${this.changes} registros de IPs bloqueados antigos removidos`);
            }
        }
    );
}

// Executar limpeza automática a cada 6 horas
setInterval(limparRegistrosAntigos, 6 * 60 * 60 * 1000);

// Função para registrar tentativa de login
function registrarTentativaLogin(ip, username, sucesso, userAgent = "") {
    return new Promise((resolve, reject) => {
        db.run(
            "INSERT INTO tentativas_login (ip_address, username, sucesso, user_agent) VALUES (?, ?, ?, ?)",
            [ip, username, sucesso, userAgent],
            function(err) {
                if (err) {
                    console.error("Erro ao registrar tentativa de login:", err);
                    reject(err);
                } else {
                    // Log detalhado para monitoramento
                    const status = sucesso ? "✅ SUCESSO" : "❌ FALHA";
                    console.log(`${status} - Login de ${username} do IP ${ip} às ${new Date().toISOString()}`);
                    resolve(this.lastID);
                }
            }
        );
    });
}

// Função para verificar se IP está bloqueado
function verificarIpBloqueado(ip) {
    return new Promise((resolve, reject) => {
        db.get(
            `SELECT * FROM ips_bloqueados 
             WHERE ip_address = ? AND 
             (liberado_em IS NULL OR liberado_em > datetime("now"))`,
            [ip],
            (err, row) => {
                if (err) {
                    reject(err);
                } else {
                    if (row) {
                        const liberadoEm = new Date(row.liberado_em);
                        const agora = new Date();
                        const tempoRestante = Math.ceil((liberadoEm - agora) / 60000); // em minutos
                        console.log(`🚫 IP ${ip} ainda está bloqueado. Tempo restante: ${tempoRestante} minutos`);
                    }
                    resolve(!!row); // Retorna true se IP está bloqueado
                }
            }
        );
    });
}

// Função para contar tentativas falhadas recentes
function contarTentativasFalhadas(ip) {
    return new Promise((resolve, reject) => {
        // Usar datetime do SQLite para comparação correta
        db.get(
            `SELECT COUNT(*) as count FROM tentativas_login 
             WHERE ip_address = ? AND sucesso = 0 AND timestamp > datetime("now", "-10 minutes")`,
            [ip],
            (err, row) => {
                if (err) {
                    reject(err);
                } else {
                    console.log(`🔍 IP ${ip} tem ${row.count} tentativas falhadas nos últimos 10 minutos`);
                    resolve(row.count);
                }
            }
        );
    });
}

// Função para bloquear IP
function bloquearIp(ip, tentativasFalhadas) {
    return new Promise((resolve, reject) => {
        const liberadoEm = new Date(Date.now() + TEMPO_BLOQUEIO).toISOString();
        db.run(
            `INSERT OR REPLACE INTO ips_bloqueados 
             (ip_address, tentativas_falhadas, liberado_em) VALUES (?, ?, ?)`,
            [ip, tentativasFalhadas, liberadoEm],
            function(err) {
                if (err) {
                    reject(err);
                } else {
                    console.log(`🚨 ALERTA DE SEGURANÇA: IP ${ip} foi BLOQUEADO por ${TEMPO_BLOQUEIO/60000} minutos após ${tentativasFalhadas} tentativas falhadas consecutivas`);
                    console.log(`🕐 IP será liberado em: ${new Date(Date.now() + TEMPO_BLOQUEIO).toISOString()}`);
                    
                    // Aqui você pode adicionar notificações por email, webhook, etc.
                    // notificarAdministradores(ip, tentativasFalhadas);
                    
                    resolve();
                }
            }
        );
    });
}

// Função para obter estatísticas de segurança
function obterEstatisticasSeguranca() {
    return new Promise((resolve, reject) => {
        const queries = [
            "SELECT COUNT(*) as total_tentativas FROM tentativas_login WHERE timestamp > datetime(\"now\", \"-24 hours\")",
            "SELECT COUNT(*) as tentativas_falhadas FROM tentativas_login WHERE sucesso = 0 AND timestamp > datetime(\"now\", \"-24 hours\")",
            "SELECT COUNT(*) as ips_bloqueados FROM ips_bloqueados WHERE liberado_em > datetime(\"now\")",
            "SELECT COUNT(DISTINCT ip_address) as ips_unicos FROM tentativas_login WHERE timestamp > datetime(\"now\", \"-24 hours\")"
        ];
        
        Promise.all(queries.map(query => 
            new Promise((res, rej) => {
                db.get(query, (err, row) => {
                    if (err) rej(err);
                    else res(row);
                });
            })
        )).then(results => {
            resolve({
                totalTentativas: results[0].total_tentativas || 0,
                tentativasFalhadas: results[1].tentativas_falhadas || 0,
                ipsBloqueados: results[2].ips_bloqueados || 0,
                ipsUnicos: results[3].ips_unicos || 0
            });
        }).catch(reject);
    });
}

async function registrarUsuario(username, senha) {
    // Validação adicional
    if (!username || !senha) {
        throw new Error("Username e senha são obrigatórios");
    }
    if (username.length < 3) {
        throw new Error("Username deve ter pelo menos 3 caracteres");
    }
    if (senha.length < 6) {
        throw new Error("Senha deve ter pelo menos 6 caracteres");
    }

    const saltRounds = 10;
    const senhaHash = await bcrypt.hash(senha, saltRounds);
    
    return new Promise((resolve, reject) => {
        db.run(
            "INSERT INTO usuarios (username, senha_hash) VALUES (?, ?)",
            [username, senhaHash],
            function(err) {
                if (err) {
                    if (err.message.includes("UNIQUE constraint failed")) {
                        reject(new Error("Usuário já existe"));
                    } else {
                        reject(new Error("Erro ao registrar usuário"));
                    }
                } else {
                    console.log(`👤 Novo usuário registrado: ${username}`);
                    resolve("Usuário registrado com sucesso!");
                }
            }
        );
    });
}

async function validarLogin(username, senha, ip, userAgent = "") {
    try {
        // 1. Verificar se IP está bloqueado
        const ipBloqueado = await verificarIpBloqueado(ip);
        if (ipBloqueado) {
            await registrarTentativaLogin(ip, username, false, userAgent);
            throw new Error("IP bloqueado devido a múltiplas tentativas falhadas. Tente novamente mais tarde.");
        }

        // 2. Contar tentativas falhadas recentes para aplicar delay
        const tentativasFalhadasRecentes = await contarTentativasFalhadas(ip);
        if (tentativasFalhadasRecentes > 0) {
            console.log(`⏳ Aplicando delay de segurança para IP ${ip} (${tentativasFalhadasRecentes} tentativas falhadas recentes)`);
            await aplicarDelayProgressivo(tentativasFalhadasRecentes);
        }

        // 3. Validar credenciais
        const resultado = await new Promise((resolve, reject) => {
            db.get(
                "SELECT senha_hash FROM usuarios WHERE username = ?",
                [username],
                async (err, row) => {
                    if (err) {
                        reject("Erro no servidor");
                    } else if (!row) {
                        reject("Usuário não encontrado");
                    } else {
                        const senhaValida = await bcrypt.compare(senha, row.senha_hash);
                        if (senhaValida) {
                            resolve("Login bem-sucedido!");
                        } else {
                            reject("Senha incorreta");
                        }
                    }
                }
            );
        });

        // 4. Registrar tentativa bem-sucedida
        await registrarTentativaLogin(ip, username, true, userAgent);
        return resultado;

    } catch (error) {
        // 5. Registrar tentativa falhada
        await registrarTentativaLogin(ip, username, false, userAgent);
        
        // 6. Verificar se deve bloquear IP
        const tentativasFalhadas = await contarTentativasFalhadas(ip);
        if (tentativasFalhadas >= LIMITE_TENTATIVAS) {
            await bloquearIp(ip, tentativasFalhadas);
        }
        
        throw error;
    }
}

const CLIENT_ID = "939527392576-fhhfvoqs0bripn0gu777qho4smqocifd.apps.googleusercontent.com";
const client = new OAuth2Client(CLIENT_ID);

async function verifyGoogleToken(token) {
    const ticket = await client.verifyIdToken({
        idToken: token,
        audience: CLIENT_ID,
    });
    return ticket;
}

async function loginComGoogle(googleId, email, name, picture, ip, userAgent) {
    return new Promise((resolve, reject) => {
        db.get(
            "SELECT * FROM usuarios WHERE username = ?",
            [email], // Usar email como username para logins do Google
            async (err, row) => {
                if (err) {
                    console.error("Erro ao buscar usuário Google:", err);
                    await registrarTentativaLogin(ip, email, false, userAgent);
                    return reject(new Error("Erro no servidor ao tentar login com Google"));
                }

                if (row) {
                    // Usuário já existe, fazer login
                    await registrarTentativaLogin(ip, email, true, userAgent);
                    resolve("Login com Google bem-sucedido!");
                } else {
                    // Novo usuário, registrar
                    db.run(
                        "INSERT INTO usuarios (username, senha_hash) VALUES (?, ?)",
                        [email, "google_oauth"], // Senha hash pode ser um placeholder para OAuth
                        async function(err) {
                            if (err) {
                                console.error("Erro ao registrar novo usuário Google:", err);
                                await registrarTentativaLogin(ip, email, false, userAgent);
                                return reject(new Error("Erro ao registrar usuário Google"));
                            }
                            await registrarTentativaLogin(ip, email, true, userAgent);
                            resolve("Novo usuário Google registrado e logado com sucesso!");
                        }
                    );
                }
            }
        );
    });
}

module.exports = { 
    registrarUsuario, 
    validarLogin, 
    obterEstatisticasSeguranca,
    limparRegistrosAntigos,
    verifyGoogleToken,
    loginComGoogle
};

const GITHUB_CLIENT_ID = "Ov23liNeP2KsKOl04y6y";
const GITHUB_CLIENT_SECRET = "9c867c3994274f90387b48b393d89354e0f721be";

async function getGithubAccessToken(code) {
    const { default: fetch } = await import("node-fetch");
    const response = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: JSON.stringify({
            client_id: GITHUB_CLIENT_ID,
            client_secret: GITHUB_CLIENT_SECRET,
            code: code,
        }),
    });
    const data = await response.json();
    if (data.error) {
        throw new Error(data.error_description || "Erro ao obter token de acesso do GitHub");
    }
    return data;
}

async function getGithubUser(accessToken) {
    const { default: fetch } = await import("node-fetch");
    const response = await fetch("https://api.github.com/user", {
        headers: {
            Authorization: `token ${accessToken}`,
        },
    });
    const data = await response.json();
    if (data.message) {
        throw new Error(data.message || "Erro ao obter dados do usuário do GitHub");
    }
    return data;
}

module.exports.getGithubAccessToken = getGithubAccessToken;
module.exports.getGithubUser = getGithubUser;


