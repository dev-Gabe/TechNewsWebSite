const express = require("express");
const path = require("path");
const session = require("express-session");
const authRoutes = require("./routes/authRoutes");
const passport = require("passport");

const app = express();
const port = 3000;

// Configuração de sessão
app.use(session({
    secret: "tech-news-secret-key-2025",
    resave: false,
    saveUninitialized: false,
    cookie: { 
        secure: false, // Para desenvolvimento local
        maxAge: 24 * 60 * 60 * 1000 // 24 horas
    }
}));

// Inicializa o Passport e restaura o estado de autenticação, se houver, da sessão.
app.use(passport.initialize());
app.use(passport.session());

// Middleware de log para todas as requisições
app.use((req, res, next) => {
    console.log(`Requisição recebida: ${req.method} ${req.url}`);
    next();
});

// Middlewares
app.use(express.json()); // Para parsing de JSON
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// Rotas de autenticação
app.use("/auth", authRoutes);

// Rota principal para o portal de notícias
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "views", "index.html"));
});

// Rota para a página de perfil do usuário
app.get("/profile", (req, res) => {
    const isLoggedIn = !!req.session.user;
    const username = req.session.user ? req.session.user.username : "Usuário";
    const profileImage = req.session.user && req.session.user.profileImage ? 
        req.session.user.profileImage : 
        "https://via.placeholder.com/150x150/007bff/ffffff?text=User";
    
    res.send(`
        <!DOCTYPE html>
        <html lang="pt-br">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Perfil do Usuário - TechNews</title>
            <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
            <link rel="stylesheet" href="/css/style.css">
        </head>
        <body>
            <nav class="navbar navbar-expand-lg navbar-dark bg-dark">
                <div class="container-fluid">
                    <a class="navbar-brand" href="/">TechNews</a>
                    <div class="collapse navbar-collapse">
                        <ul class="navbar-nav me-auto mb-2 mb-lg-0">
                            <li class="nav-item">
                                <a class="nav-link" href="/">Home</a>
                            </li>
                            <li class="nav-item">
                                <a class="nav-link active" href="/profile">Perfil</a>
                            </li>
                            ${isLoggedIn ? 
                                "<li class=\"nav-item\"><button class=\"nav-link btn btn-link\" onclick=\"logout()\">Sair</button></li>" : 
                                "<li class=\"nav-item\"><a class=\"nav-link\" href=\"/auth/login\">Login</a></li>"
                            }
                        </ul>
                    </div>
                </div>
            </nav>
            
            <div class="container mt-5">
                <div class="row justify-content-center">
                    <div class="col-md-8">
                        <div class="card">
                            <div class="card-header bg-primary text-white">
                                <h3 class="mb-0">Perfil do Usuário</h3>
                            </div>
                            <div class="card-body">
                                <div class="row">
                                    <div class="col-md-4 text-center">
                                        <img id="profileImage" src="${profileImage}" class="rounded-circle mb-3" alt="Avatar do usuário" style="width: 150px; height: 150px; object-fit: cover;">
                                        ${isLoggedIn ? `
                                        <input type="file" id="imageUpload" accept="image/*" style="display: none;" onchange="uploadProfileImage()">
                                        <button class="btn btn-sm btn-outline-primary mb-3" onclick="document.getElementById(\'imageUpload\').click()">Alterar Foto</button>
                                        ` : ""}
                                        <h5>${username}</h5>
                                        <p class="text-muted">Leitor ativo</p>
                                    </div>
                                    <div class="col-md-8">
                                        <h5>Informações do Perfil</h5>
                                        <hr>
                                        <p><strong>Usuário:</strong> ${username}</p>
                                        <p><strong>Membro desde:</strong> Janeiro 2025</p>
                                        <p><strong>Notícias lidas:</strong> 42</p>
                                        <p><strong>Categorias favoritas:</strong> Inteligência Artificial, Smartphones</p>
                                        
                                        <h5 class="mt-4">Estatísticas</h5>
                                        <hr>
                                        <div class="row">
                                            <div class="col-sm-6">
                                                <div class="card bg-light">
                                                    <div class="card-body text-center">
                                                        <h4 class="text-primary">42</h4>
                                                        <p class="mb-0">Notícias Lidas</p>
                                                    </div>
                                                </div>
                                            </div>
                                            <div class="col-sm-6">
                                                <div class="card bg-light">
                                                    <div class="card-body text-center">
                                                        <h4 class="text-success">15</h4>
                                                        <p class="mb-0">Notícias Compartilhadas</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        
                                        <div class="mt-3">
                                            <a href="/" class="btn btn-primary">Voltar para a Página Inicial</a>
                                            <button class="btn btn-outline-secondary">Editar Perfil</button>
                                            ${isLoggedIn ? "<button class=\"btn btn-outline-danger\" onclick=\"logout()\">Sair da Conta</button>" : ""}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            <div id="alert-container" class="position-fixed top-0 end-0 p-3" style="z-index: 1050;"></div>
            
            <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
            <script src="/js/script.js"></script>
        </body>
        </html>
    `);
});

// Removendo as rotas de login e registro diretas, pois serão tratadas pelo authRoutes ou redirecionadas
app.get("/login", (req, res) => {
    res.redirect("/auth/login");
});

app.get("/register", (req, res) => {
    res.redirect("/auth/register");
});

app.listen(port, () => {
    console.log(`Servidor rodando em http://localhost:${port}/`);
});


