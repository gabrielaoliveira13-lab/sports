
const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const bd = require('../conexao');

// Renderiza formulário de Login
router.get('/login', (req, res) => {
    res.render('login', { mensagem: '' });
});

// Processa o Login
router.post('/login', async (req, res) => {
    const { usuario, senha } = req.body;

    if (!usuario || !senha) {
        return res.render('login', {
            mensagem: 'Preencha todos os campos.'
        });
    }

    try {
        const resultado = await bd.query(
            'SELECT * FROM usuarios WHERE usuario = $1',
            [usuario]
        );

        const usuarioSel = resultado.rows[0];

        if (usuarioSel && await bcrypt.compare(senha, usuarioSel.senha)) {
            req.session.user = {
                id_usuario: usuarioSel.id_usuario,
                usuario: usuarioSel.usuario
            };

            return res.redirect('/painel');
        } else {
            return res.render('login', {
                mensagem: 'Usuário ou senha inválidos.'
            });
        }

    } catch (err) {
        console.error('Erro no login:', err);

        res.render('login', {
            mensagem: 'Erro no servidor ao tentar realizar login.'
        });
    }
});

// Renderiza formulário de Cadastro
router.get(['/novo_usuario', '/cadastro'], (req, res) => {
    res.render('novo_usuario', { mensagem: '' });
});

// Processa o Cadastro de Usuário
// Aceita os dois endereços
router.post(['/novo_usuario', '/cadastro'], async (req, res) => {
    const { usuario, nome, senha } = req.body;

    if (!usuario || !nome || !senha) {
        return res.render('novo_usuario', {
            mensagem: 'Todos os campos são obrigatórios.'
        });
    }

    try {
        // Verifica se o usuário já existe
        const usuarioExistente = await bd.query(
            'SELECT id_usuario FROM usuarios WHERE usuario = $1',
            [usuario]
        );

        if (usuarioExistente.rows.length > 0) {
            return res.render('novo_usuario', {
                mensagem: 'Este nome de usuário já está cadastrado.'
            });
        }

        // Criptografa a senha
        const senhaCripto = await bcrypt.hash(senha, 10);

        // Insere no banco de dados
        await bd.query(
            'INSERT INTO usuarios (usuario, nome, senha) VALUES ($1, $2, $3)',
            [usuario, nome, senhaCripto]
        );

        return res.render('login', {
            mensagem: 'Usuário cadastrado com sucesso! Faça login.'
        });

    } catch (err) {
        console.error('Erro ao cadastrar:', err);

        res.render('novo_usuario', {
            mensagem: 'Erro ao cadastrar usuário: ' + err.message
        });
    }
});

// Listar Usuários
router.get('/listar', async (req, res) => {
    try {
        let mensagem = req.query.mensagem;

        if (!req.session.user || !req.session.user.usuario) {
            mensagem = 'Você precisa estar logado para acessar esta página.';
            return res.redirect(
                `/usuarios/login?mensagem=${encodeURIComponent(mensagem)}`
            );
        }

        const resultado = await bd.query(
            'SELECT id_usuario, nome, usuario FROM usuarios ORDER BY id_usuario ASC'
        );

        res.render('usuario', {
            usuarios: resultado.rows,
            mensagem
        });

    } catch (err) {
        console.error('Erro ao listar:', err);

        res.render('usuario', {
            usuarios: [],
            mensagem: 'Erro ao carregar lista de usuários.'
        });
    }
});

// Pesquisar Usuário
router.post('/pesquisar', async (req, res) => {
    const { pesquisa } = req.body;
    const termo = pesquisa ? `%${pesquisa}%` : '%';

    try {
        const resultado = await bd.query(
            `SELECT id_usuario, nome, usuario
             FROM usuarios
             WHERE nome ILIKE $1 OR usuario ILIKE $1
             ORDER BY id_usuario ASC`,
            [termo]
        );

        res.render('usuario', {
            usuarios: resultado.rows,
            mensagem: ''
        });

    } catch (err) {
        console.error('Erro na pesquisa:', err);

        res.render('usuario', {
            usuarios: [],
            mensagem: 'Erro ao pesquisar.'
        });
    }
});

// Exibir formulário de Edição
router.get('/alterar/:id_usuario', async (req, res) => {
    const { id_usuario } = req.params;

    try {
        const resultado = await bd.query(
            'SELECT id_usuario, nome, usuario FROM usuarios WHERE id_usuario = $1',
            [id_usuario]
        );

        if (resultado.rows.length > 0) {
            res.render('alterar_usuario', {
                usuario: resultado.rows[0],
                mensagem: ''
            });
        } else {
            res.redirect(
                '/usuarios/listar?mensagem=' +
                encodeURIComponent('Usuário não encontrado.')
            );
        }

    } catch (err) {
        console.error('Erro ao carregar edição:', err);
        res.redirect('/usuarios/listar');
    }
});

// Processar Edição de Usuário
router.post('/alterar/:id_usuario', async (req, res) => {
    const { id_usuario } = req.params;
    const { nome, usuario, senha } = req.body;

    try {
        if (senha && senha.trim() !== '') {
            const senhaCripto = await bcrypt.hash(senha, 10);

            await bd.query(
                'UPDATE usuarios SET nome = $1, usuario = $2, senha = $3 WHERE id_usuario = $4',
                [nome, usuario, senhaCripto, id_usuario]
            );

        } else {
            await bd.query(
                'UPDATE usuarios SET nome = $1, usuario = $2 WHERE id_usuario = $3',
                [nome, usuario, id_usuario]
            );
        }

        res.redirect(
            '/usuarios/listar?mensagem=' +
            encodeURIComponent('Usuário alterado com sucesso!')
        );

    } catch (err) {
        console.error('Erro ao alterar:', err);

        res.render('alterar_usuario', {
            usuario: { id_usuario, nome, usuario },
            mensagem: 'Erro ao alterar usuário: ' + err.message
        });
    }
});

// Remover Usuário
router.post('/excluir/:id_usuario', async (req, res) => {
    const { id_usuario } = req.params;

    try {
        await bd.query(
            'DELETE FROM usuarios WHERE id_usuario = $1',
            [id_usuario]
        );

        res.redirect(
            '/usuarios/listar?mensagem=' +
            encodeURIComponent('Usuário removido com sucesso!')
        );

    } catch (err) {
        console.error('Erro ao excluir:', err);

        res.redirect(
            '/usuarios/listar?mensagem=' +
            encodeURIComponent('Erro ao excluir usuário.')
        );
    }
});

module.exports = router;
