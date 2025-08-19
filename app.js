const express = require('express');
const path = require('path');
const authRoutes = require('./routes/authRoutes');

const app = express();
const port = 3000;

// Middlewares
app.use(express.json()); // Para parsing de JSON
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Rotas
app.use('/auth', authRoutes);

// Rota GET para a página de login
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'partials', 'login.html'));
});

app.get('/register', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'partials', 'register.html'));
});

// Rota para dashboard (após login bem-sucedido)
app.get('/dashboard', (req, res) => {
    res.send(`
        <!DOCTYPE html>
        <html lang="pt-br">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Dashboard</title>
            <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
        </head>
        <body>
            <div class="container mt-5">
                <div class="row justify-content-center">
                    <div class="col-md-8">
                        <div class="card">
                            <div class="card-header bg-success text-white">
                                <h3 class="mb-0">Dashboard - Login Realizado com Sucesso!</h3>
                            </div>
                            <div class="card-body">
                                <h5>Bem-vindo ao sistema!</h5>
                                <p>Você fez login com sucesso usando o Google OAuth.</p>
                                <a href="/login" class="btn btn-primary">Voltar ao Login</a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </body>
        </html>
    `);
});

app.listen(port, () => {
    console.log(`Servidor rodando em http://localhost:${port}/login`);
});