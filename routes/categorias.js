const express = require('express');
const router = express.Router();
const bd = require('../conexao');

// rota para listar categorias
router.get('/listar', async (req, res) => {
    try {
     let mensagem = req.query.mensagem;
        if(!req.session.user || !req.session.user.usuario){
            mensagem = 'Você precisa estar logado para acessar esta página.'
            return res.redirect(`/usuarios/login?mensagem=${mensagem}`)
        }
        const resultado = await bd.query('SELECT id_categoria, nome FROM categorias');
        res.render('categoria', {
            categorias: resultado.rows,
            mensagem: mensagem
        });
    } catch(err) {
        console.error(err);
        res.status(500).send('Erro no servidor ao listar categorias.');
    }
});

// rota para pesquisar categorias
router.post('/pesquisar', async (req, res) => {
    try {
        const { pesquisa } = req.body;
        const resultado = await bd.query(
            'SELECT id_categoria, nome FROM categorias WHERE nome ILIKE $1',
            [`%${pesquisa}%`]
        );
        res.render('categoria', {
            categorias: resultado.rows,
            mensagem: ""
        });
    } catch (err) {
        res.status(500).send('Erro no servidor ao listar categorias');
    }
});

// rota para abrir a tela de nova categoria
router.get('/nova_categoria', (req, res) => {
    res.render('nova_categoria');
});

// Rota para incluir a categoria no banco de dados
router.post('/cadastro', async (req, res) => {
    const { nome } = req.body;
    try {
        await bd.query('INSERT INTO categorias (nome) VALUES ($1)', [nome]);
        const mensagem = 'Categoria criada com sucesso!';
        res.redirect(`/categorias/listar?mensagem=${mensagem}`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Erro ao cadastrar categoria');
    }
});

// rota para abrir a tela de alteracao
router.get('/alterar/:id_categoria', async (req, res) => {
    const { id_categoria } = req.params;
    try {
        const resultado = await bd.query('SELECT * FROM categorias WHERE id_categoria = $1', [id_categoria]);
        
        if (resultado.rows.length > 0) {
            res.render('alterar_categoria', { categoria: resultado.rows[0] });
        } else {
            res.status(404).send('Categoria não encontrada');
        }
    } catch (err) {
        console.error(err);
        res.status(500).send('Erro ao abrir a página de alteração');
    }
});

// rota para salvar a alteracao
router.post('/alterar/:id_categoria', async (req, res) => {
    const { id_categoria } = req.params;
    const { nome } = req.body;
    try {
        await bd.query('UPDATE categorias SET nome = $1 WHERE id_categoria = $2', [nome, id_categoria]);
        const mensagem = 'Categoria alterada com sucesso!';
        res.redirect(`/categorias/listar?mensagem=${mensagem}`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Erro ao alterar categoria');
    }
});

// rota para excluir a categoria
router.post('/excluir/:id_categoria', async (req, res) => {
    const { id_categoria } = req.params;
    try {
        await bd.query('DELETE FROM categorias WHERE id_categoria = $1', [id_categoria]);
        const mensagem = 'Categoria excluída com sucesso!';
        res.redirect(`/categorias/listar?mensagem=${mensagem}`);
    } catch (err) {
        console.error(err);
        
        // Código 23503 no Postgres significa "foreign_key_violation"
        if (err.code === '23503') {
            res.status(400).send('Erro: Não é possível excluir esta categoria porque existem produtos vinculados a ela. Exclua ou altere os produtos primeiro.');
        } else {
            res.status(500).send('Erro interno ao excluir categoria');
        }
    }
});

module.exports = router;