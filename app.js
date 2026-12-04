const express = require('express');
const session = require('express-session');
const expressLayouts = require('express-ejs-layouts');
require('dotenv').config();

const rota_usuario = require('./routes/usuarios');
const rota_categoria = require('./routes/categorias');
const rota_produto = require('./routes/produtos');
const rota_movimentacao = require('./routes/movimentacoes');
const rota_painel = require('./routes/painel');

const app = express();
const port = 3000;

// Configurações de layout, view engine e arquivos estáticos
app.use(expressLayouts);
app.set('layout', 'layouts/principal');
app.set('view engine', 'ejs');
app.use(express.static('public'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 1. A sessão DEVE vir antes das rotas
app.use(
  session({
    secret: process.env.SESSION_KEY || 'chave_padrao_armazem',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 900000 }
  })
);

// 2. Disponibiliza usuarioLogado para o principal.ejs e todas as views
app.use((req, res, next) => {
  res.locals.usuarioLogado = req.session.user || null;
  next();
});

// 3. Rotas
app.use('/usuarios', rota_usuario);
app.use('/categorias', rota_categoria);
app.use('/produtos', rota_produto);
app.use('/movimentacoes', rota_movimentacao);
app.use('/painel', rota_painel);

app.get('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) {
      return res.send('Erro ao encerrar a sessão.');
    }
    res.redirect('/usuarios/login');
  });
});


app.get('/', (req, res) => {
  if (req.session.user) {
    res.redirect('/painel');
  } else {
    res.render('index', {
      mensagem: 'Bem-vindo ao Armazém Minecraft!',
      //,
      layout:false
    });
  }
});


app.listen(port, () => {
  console.log(`Servidor executando em: http://localhost:${port}`);
});
