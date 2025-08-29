const express = require("express");
const router = express.Router();
const path = require("path");
const passport = require("passport");
const GitHubStrategy = require("passport-github2").Strategy;
const GoogleStrategy = require("passport-google-oauth20").Strategy;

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

// Configuração do Passport para Google
passport.use(new GoogleStrategy({
    clientID: "939527392576-fhhfvoqs0bripn0gu777qho4smqocifd.apps.googleusercontent.com",
    clientSecret: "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", // Substitua pelo seu Client Secret do Google
    callbackURL: "http://localhost:3000/auth/google/callback"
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

// Função auxiliar para obter o IP do cliente (se necessário, pode ser removida se não usada)
function getClientIp(req) {
    return req.headers["x-forwarded-for"] ||
           req.connection.remoteAddress ||
           req.socket.remoteAddress ||
           req.connection.socket.remoteAddress ||
           req.ip ||
           "127.0.0.1";
}

// Rota GET para página de login
router.get("/login", (req, res) => {
    res.sendFile(path.join(__dirname, "views", "partials", "login.html"));
});

// Rota GET para página de registro
router.get("/register", (req, res) => {
    res.sendFile(path.join(__dirname, "views", "partials", "register.html"));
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

// Rotas de autenticação Google
router.get("/google", passport.authenticate("google", { scope: ["profile", "email"] }));


router.get("/google/callback", 
  passport.authenticate("google", { failureRedirect: "/auth/login" }),
  function(req, res) {
    req.session.user = { username: req.user.displayName, profileImage: req.user.photos[0].value };
    res.redirect("/profile");
  });

// Rota de logout
router.get("/logout", (req, res) => {
    req.logout(function(err) {
        if (err) { return next(err); }
        req.session.destroy(err => {
            if (err) {
                return res.redirect("/profile");
            }
            res.clearCookie("connect.sid");
            res.redirect("/auth/login");
        });
    });
});

module.exports = router;


