const express = require('express');
const session = require('express-session');
require('dotenv').config();
const rota_usuario = require('./routes/usuarios');
const rota_categoria = require('./routes/categorias');
const rota_produto = require('./routes/produtos');
const rota_movimentacao = require('./routes/movimentacoes');
const rota_painel = require('./routes/painel');
const expressLayouts = require('express-ejs-layouts');

const app = express();
const port = 3000;
//
const session = require('express-session');
const PgStore = require('connect-pg-simple')(session);
const bd = require('../conexao');

app.set('trust proxy', 1);

app.use(session({
  store: new PgStore({
    pool: bd,
    tableName: 'session',
    pruneSessionInterval: false
  }),
  secret: process.env.SESSION_KEY,
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 900000,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.VERCEL === '1'
  }
}));


// Definir o layout padrão
app.use(expressLayouts);
app.set('layout', 'layouts/principal');

// Configurar o motor de templates EJS
app.set('view engine', 'ejs');

// Configurar pasta para arquivos estáticos
app.use(express.static('public'));

// Utilizar dados em formato JSON e formulários
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configurar sessão ANTES das rotas
app.use(
  session({
    secret: process.env.SESSION_KEY,
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 900000 }
  })
);

app.use((req, res, next) => {
  res.locals.usuarioLogado = req.session.user || null;
  next();
});

// Rotas
app.use('/usuarios', rota_usuario);
app.use('/categorias', rota_categoria);
app.use('/produtos', rota_produto);
app.use('/movimentacoes', rota_movimentacao);
app.use('/painel', rota_painel);

app.get('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) {
      return res.send('Erro ao encerrar a sessão');
    }
    res.redirect('/usuarios/login');
  });
});

// Página inicial
app.get('/', (req, res) => {
  if (req.session.user) {
    res.redirect('/painel');
  } else {
    res.render('index', {
      mensagem: 'Bem-Vindo ao Armazém Minecraft!'
    });
  }
});

//app.listen(port, () => {
  //console.log(`Servidor executando em: http://localhost:${port}`);
//});

if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`Servidor executando em: http://localhost:${port}`);
  });
}

module.exports = app;