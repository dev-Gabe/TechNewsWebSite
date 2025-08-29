const express = require("express");
const path = require("path");
const multer = require("multer");
const fs = require("fs");
const router = express.Router();
const authController = require("../authController"); // Caminho corrigido
const passport = require("passport");
const GitHubStrategy = require("passport-github2").Strategy;

// Configuração do Passport para GitHub
passport.use(new GitHubStrategy({
    clientID: "Ov23liNeP2KsKOl04y6y",
    clientSecret: "9c867c3994274f90387b48b393d89354e0f721be",
    callbackURL: "http://localhost:3000/auth/github/callback"
  },
  function(accessToken, refreshToken, profile, done) {
    return done(null, profile);
  }
));

passport.serializeUser(function(user, done) {
  done(null, user);
});

passport.deserializeUser(function(obj, done) {
  done(null, obj);
});

// Rota GET para página de login
router.get("/login", (req, res) => {
    res.sendFile(path.join(__dirname, "..", "public", "auth", "login.html"));
});

// Rota GET para página de registro
router.get("/register", (req, res) => {
    res.sendFile(path.join(__dirname, "..", "public", "auth", "register.html"));
});

// Rota POST para lidar com o login
router.post("/login", async (req, res) => {
    const { username, senha } = req.body;
    try {
        const resultado = await authController.validarLogin(username, senha, req.ip, req.headers["user-agent"]);
        req.session.user = { username: username };
        res.json({ success: true, message: resultado });
    } catch (error) {
        console.error("Erro ao fazer login:", error);
        res.status(401).json({ success: false, error: error.message || "Credenciais inválidas" });
    }
});

// Rota POST para lidar com o registro (exemplo básico)
router.post("/register", (req, res) => {
    const { username, password } = req.body;
    req.session.user = { username: username };
    res.redirect("/profile");
});

// Rota POST para registrar (chamada pelo JavaScript)
router.post("/registrar", async (req, res) => {
    const { username, senha } = req.body;
    try {
        const resultado = await authController.registrarUsuario(username, senha);
        req.session.user = { username: username };
        res.json({ success: true, message: resultado });
    } catch (error) {
        console.error("Erro ao registrar usuário:", error);
        res.status(400).json({ success: false, error: error.message });
    }
});

// Rotas de autenticação GitHub
router.get("/github", passport.authenticate("github", { scope: [ "user:email" ] }));

router.get("/github/callback", 
  passport.authenticate("github", { failureRedirect: "/auth/login" }),
  function(req, res) {
    req.session.user = { username: req.user.username, profileImage: req.user.photos[0].value };
    res.redirect("/profile");
  });

// Rota POST para login com Google
router.post("/google", async (req, res) => {
    const { credential } = req.body;
    try {
        const ticket = await authController.verifyGoogleToken(credential);
        const payload = ticket.getPayload();
        const { email, name, picture, sub } = payload;
        
        // Usar o loginComGoogle para lidar com o registro/login do usuário
        await authController.loginComGoogle(sub, email, name, picture, req.ip, req.headers["user-agent"]);

        req.session.user = { username: name, profileImage: picture };
        res.json({ success: true, message: "Login com Google bem-sucedido!" });

    } catch (error) {
        console.error("Erro no login com Google:", error);
        res.status(401).json({ success: false, error: "Token inválido ou erro na autenticação" });
    }
});

// Configuração do multer para upload de imagens
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = path.join(__dirname, '..', 'public', 'uploads', 'profile-images');
        // Criar diretório se não existir
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        // Gerar nome único para o arquivo
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const extension = path.extname(file.originalname);
        cb(null, 'profile-' + uniqueSuffix + extension);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB
    },
    fileFilter: function (req, file, cb) {
        // Verificar se é uma imagem
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Apenas arquivos de imagem são permitidos!'), false);
        }
    }
});

// Rota POST para upload de imagem de perfil
router.post("/upload-profile-image", upload.single('profileImage'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, error: 'Nenhum arquivo foi enviado' });
        }

        // Construir URL da imagem
        const imageUrl = `/uploads/profile-images/${req.file.filename}`;
        
        // Atualizar a sessão do usuário com a nova imagem
        if (req.session.user) {
            req.session.user.profileImage = imageUrl;
        }

        res.json({ 
            success: true, 
            message: 'Imagem de perfil atualizada com sucesso!',
            imageUrl: imageUrl
        });
    } catch (error) {
        console.error('Erro no upload da imagem:', error);
        res.status(500).json({ success: false, error: 'Erro interno do servidor' });
    }
});

// Rota de logout
router.post("/logout", (req, res) => { // Alterado de GET para POST
    req.logout(function(err) {
        if (err) { return next(err); }
        req.session.destroy(err => {
            if (err) {
                return res.redirect("/profile");
            }
            res.clearCookie("connect.sid");
            res.json({ success: true, message: "Logout realizado com sucesso!" }); // Retorna JSON para o frontend
        });
    });
});

module.exports = router;


