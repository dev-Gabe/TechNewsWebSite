const bcrypt = require('bcrypt');
const db = require('../database/db');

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
        'DELETE FROM tentativas_login WHERE sucesso = 1 AND timestamp < ?',
        [tempoLimite],
        function(err) {
            if (err) {
                console.error('Erro ao limpar tentativas antigas:', err);
            } else if (this.changes > 0) {
                console.log(`🧹 Limpeza automática: ${this.changes} registros de tentativas bem-sucedidas removidos`);
            }
        }
    );
    
    // Limpar IPs bloqueados que já foram liberados há mais de 24h
    db.run(
        'DELETE FROM ips_bloqueados WHERE liberado_em IS NOT NULL AND liberado_em < ?',
        [tempoLimite],
        function(err) {
            if (err) {
                console.error('Erro ao limpar IPs bloqueados antigos:', err);
            } else if (this.changes > 0) {
                console.log(`🧹 Limpeza automática: ${this.changes} registros de IPs bloqueados antigos removidos`);
            }
        }
    );
}

// Executar limpeza automática a cada 6 horas
setInterval(limparRegistrosAntigos, 6 * 60 * 60 * 1000);

// Função para registrar tentativa de login
function registrarTentativaLogin(ip, username, sucesso, userAgent = '') {
    return new Promise((resolve, reject) => {
        db.run(
            'INSERT INTO tentativas_login (ip_address, username, sucesso, user_agent) VALUES (?, ?, ?, ?)',
            [ip, username, sucesso, userAgent],
            function(err) {
                if (err) {
                    console.error('Erro ao registrar tentativa de login:', err);
                    reject(err);
                } else {
                    // Log detalhado para monitoramento
                    const status = sucesso ? '✅ SUCESSO' : '❌ FALHA';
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
             (liberado_em IS NULL OR liberado_em > datetime('now'))`,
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
             WHERE ip_address = ? AND sucesso = 0 AND timestamp > datetime('now', '-10 minutes')`,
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
            'SELECT COUNT(*) as total_tentativas FROM tentativas_login WHERE timestamp > datetime("now", "-24 hours")',
            'SELECT COUNT(*) as tentativas_falhadas FROM tentativas_login WHERE sucesso = 0 AND timestamp > datetime("now", "-24 hours")',
            'SELECT COUNT(*) as ips_bloqueados FROM ips_bloqueados WHERE liberado_em > datetime("now")',
            'SELECT COUNT(DISTINCT ip_address) as ips_unicos FROM tentativas_login WHERE timestamp > datetime("now", "-24 hours")'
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
        throw new Error('Username e senha são obrigatórios');
    }
    if (username.length < 3) {
        throw new Error('Username deve ter pelo menos 3 caracteres');
    }
    if (senha.length < 6) {
        throw new Error('Senha deve ter pelo menos 6 caracteres');
    }

    const saltRounds = 10;
    const senhaHash = await bcrypt.hash(senha, saltRounds);
    
    return new Promise((resolve, reject) => {
        db.run(
            'INSERT INTO usuarios (username, senha_hash) VALUES (?, ?)',
            [username, senhaHash],
            function(err) {
                if (err) {
                    if (err.message.includes('UNIQUE constraint failed')) {
                        reject(new Error('Usuário já existe'));
                    } else {
                        reject(new Error('Erro ao registrar usuário'));
                    }
                } else {
                    console.log(`👤 Novo usuário registrado: ${username}`);
                    resolve('Usuário registrado com sucesso!');
                }
            }
        );
    });
}

async function validarLogin(username, senha, ip, userAgent = '') {
    try {
        // 1. Verificar se IP está bloqueado
        const ipBloqueado = await verificarIpBloqueado(ip);
        if (ipBloqueado) {
            await registrarTentativaLogin(ip, username, false, userAgent);
            throw new Error('IP bloqueado devido a múltiplas tentativas falhadas. Tente novamente mais tarde.');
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
                'SELECT senha_hash FROM usuarios WHERE username = ?',
                [username],
                async (err, row) => {
                    if (err) {
                        reject('Erro no servidor');
                    } else if (!row) {
                        reject('Usuário não encontrado');
                    } else {
                        const senhaValida = await bcrypt.compare(senha, row.senha_hash);
                        if (senhaValida) {
                            resolve('Login bem-sucedido!');
                        } else {
                            reject('Senha incorreta');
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

module.exports = { 
    registrarUsuario, 
    validarLogin, 
    obterEstatisticasSeguranca,
    limparRegistrosAntigos,
    loginComGoogle,
    liberarIp
};
// Função para processar login com Google
async function loginComGoogle(googleId, email, name, picture, ip, userAgent) {
    try {
        // 1. Verificar se o IP está bloqueado
        const ipBloqueado = await verificarIpBloqueado(ip);
        if (ipBloqueado) {
            throw new Error(`IP bloqueado até ${ipBloqueado.bloqueado_ate}. Motivo: Muitas tentativas falhadas.`);
        }

        // 2. Verificar se o usuário já existe na base de dados
        const usuarioExistente = await new Promise((resolve, reject) => {
            db.get(
                'SELECT * FROM usuarios WHERE email = ? OR google_id = ?',
                [email, googleId],
                (err, row) => {
                    if (err) reject(err);
                    else resolve(row);
                }
            );
        });

        if (usuarioExistente) {
            // Atualizar informações do Google se necessário
            await new Promise((resolve, reject) => {
                db.run(
                    'UPDATE usuarios SET google_id = ?, name = ?, picture = ?, ultimo_login = CURRENT_TIMESTAMP WHERE email = ?',
                    [googleId, name, picture, email],
                    function(err) {
                        if (err) reject(err);
                        else resolve();
                    }
                );
            });
        } else {
            // Criar novo usuário com dados do Google
            await new Promise((resolve, reject) => {
                db.run(
                    'INSERT INTO usuarios (username, email, google_id, name, picture, criado_em, ultimo_login) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)',
                    [email.split('@')[0], email, googleId, name, picture],
                    function(err) {
                        if (err) reject(err);
                        else resolve();
                    }
                );
            });
        }

        // 3. Registrar tentativa bem-sucedida
        await registrarTentativaLogin(ip, email, true, userAgent);

        // 4. Liberar IP se estava com tentativas falhadas
        await liberarIp(ip);

        return `Login com Google realizado com sucesso! Bem-vindo, ${name}!`;

    } catch (error) {
        console.error('Erro no login com Google:', error);
        
        // Registrar tentativa falhada apenas se não for erro de IP bloqueado
        if (!error.message.includes('IP bloqueado')) {
            await registrarTentativaLogin(ip, email, false, userAgent);
        }
        
        throw error;
    }
}



// Função para liberar IP
function liberarIp(ip) {
    return new Promise((resolve, reject) => {
        db.run(
            `UPDATE ips_bloqueados SET liberado_em = CURRENT_TIMESTAMP WHERE ip_address = ?`,
            [ip],
            function(err) {
                if (err) {
                    reject(err);
                } else {
                    if (this.changes > 0) {
                        console.log(`🔓 IP ${ip} liberado.`);
                    } else {
                        console.log(`IP ${ip} não estava bloqueado ou já foi liberado.`);
                    }
                    resolve();
                }
            }
        );
    });
}

