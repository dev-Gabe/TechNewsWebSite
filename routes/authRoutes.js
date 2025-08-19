const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { OAuth2Client } = require('google-auth-library');

// Configuração do Google OAuth
const client = new OAuth2Client('878093863166-s3ourco04e8nopjrkjivhs8l5hqpfl0h.apps.googleusercontent.com');

// Middleware para capturar IP real do cliente
function obterIpReal(req) {
    return req.headers['x-forwarded-for'] || 
           req.headers['x-real-ip'] || 
           req.connection.remoteAddress || 
           req.socket.remoteAddress ||
           (req.connection.socket ? req.connection.socket.remoteAddress : null) ||
           req.ip ||
           '127.0.0.1';
}

// Rota POST para registro
router.post('/registrar', async (req, res) => {
    const { username, senha } = req.body;
    try {
        await authController.registrarUsuario(username, senha);
        res.json({ 
            success: true,
            message: 'Usuário registrado com sucesso!',
            
        });
      } catch (erro) {
        res.status(400).json({
            success: false,
            error: erro.message || 'Erro ao registrar usuário'
        });
    }
});

// Rota POST para login
router.post('/login', async (req, res) => {
    const { username, senha } = req.body;
    const ip = obterIpReal(req);
    const userAgent = req.headers['user-agent'] || '';
    
    try {
        const mensagem = await authController.validarLogin(username, senha, ip, userAgent);
        res.json({ 
            success: true,
            message: mensagem 
        });
    } catch (erro) {
        res.status(401).json({
            success: false,
            error: erro.message || 'Credenciais inválidas'
        });
    }
});

// Rota POST para login com Google
router.post('/google', async (req, res) => {
    const { credential } = req.body;
    const ip = obterIpReal(req);
    const userAgent = req.headers['user-agent'] || '';
    
    try {
        // Verificar o token JWT do Google
        const ticket = await client.verifyIdToken({
            idToken: credential,
            audience: '878093863166-s3ourco04e8nopjrkjivhs8l5hqpfl0h.apps.googleusercontent.com'
        });
        
        const payload = ticket.getPayload();
        const { sub: googleId, email, name, picture } = payload;
        
        // Processar login com Google (você pode adaptar conforme sua lógica)
        const mensagem = await authController.loginComGoogle(googleId, email, name, picture, ip, userAgent);
        
        res.json({ 
            success: true,
            message: mensagem,
            user: {
                email: email,
                name: name,
                picture: picture
            }
        });
    } catch (erro) {
        console.error('Erro no login com Google:', erro);
        res.status(401).json({
            success: false,
            error: 'Token inválido ou erro na autenticação'
        });
    }
});

// Rota GET para estatísticas de segurança (para administradores)
router.get('/stats', async (req, res) => {
    try {
        const stats = await authController.obterEstatisticasSeguranca();
        res.json({
            success: true,
            data: stats,
            timestamp: new Date().toISOString()
        });
    } catch (erro) {
        res.status(500).json({
            success: false,
            error: 'Erro ao obter estatísticas'
        });
    }
});

module.exports = router;