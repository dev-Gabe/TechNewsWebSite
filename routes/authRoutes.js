const express = require("express");
const path = require("path");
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
    res.sendFile(path.join(__dirname, "..", "views", "partials", "login.html"));
});

// Rota GET para página de registro
router.get("/register", (req, res) => {
    res.sendFile(path.join(__dirname, "..", "views", "partials", "register.html"));
});

// Rota POST para lidar com o login (exemplo básico)
router.post("/login", (req, res) => {
    const { username, password } = req.body;
    if (username === "user" && password === "pass") {
        req.session.user = { username: username };
        res.redirect("/profile");
    } else {
        res.send("Login falhou. Usuário ou senha inválidos.");
    }
});

// Rota POST para lidar com o registro (exemplo básico)
router.post("/register", (req, res) => {
    const { username, password } = req.body;
    req.session.user = { username: username };
    res.redirect("/profile");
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


