
const express = require('express');
const router = express.Router();
const bd = require('../conexao');

router.get('/', async (req, res) => {
    try {
        const mensagem = req.query.mensagem;

        // Busca o total de livros em estoque
        const resultProdutos = await bd.query(
            'SELECT SUM(estoque) AS total_estoque FROM produtos'
        );

        const totalEstoque = Number(
            resultProdutos.rows[0].total_estoque || 0
        );

        // Busca o total de categorias
        const resultCategorias = await bd.query(
            'SELECT COUNT(*) AS total_categorias FROM categorias'
        );

        const totalCategorias = Number(
            resultCategorias.rows[0].total_categorias || 0
        );

        // Busca o total de livros abaixo do estoque mínimo
        const resultEstoqueMinimo = await bd.query(
            'SELECT COUNT(*) AS produtos_abaixo_minimo FROM produtos WHERE estoque < estoque_minimo'
        );

        const produtosAbaixoMinimo = Number(
            resultEstoqueMinimo.rows[0].produtos_abaixo_minimo || 0
        );

        // Busca os autores cadastrados
        const resultAutores = await bd.query(
            'SELECT COUNT(DISTINCT(autor)) AS autor FROM produtos'
        );

        const autores = resultAutores.rows.map(row => row.autor);

        // Busca a quantidade de livros por categoria
        const resultValorPorCategoria = await bd.query(`
            SELECT
                c.nome,
                SUM(p.estoque) AS quantidade
            FROM produtos p
            JOIN categorias c ON p.id_categoria = c.id_categoria
            GROUP BY c.nome
            ORDER BY c.nome
        `);

        const categoriasData = resultValorPorCategoria.rows.map(row => ({
            label: row.nome,
            value: Number(row.quantidade) || 0
        }));

        // Busca os 5 livros com maior estoque
        const resultEstoquePorProduto = await bd.query(
            'SELECT nome, estoque FROM produtos ORDER BY estoque DESC LIMIT 5'
        );

        const produtosData = resultEstoquePorProduto.rows.map(row => ({
            label: row.nome,
            value: Number(row.estoque) || 0
        }));

        // Consulta livros abaixo do estoque mínimo
        const resultProdutosAbaixoMinimo = await bd.query(`
            SELECT
                p.id_produto,
                p.nome AS nome_produto,
                p.autor,
                p.estoque,
                p.estoque_minimo,
                p.imagem,
                c.nome AS nome_categoria
            FROM produtos p
            JOIN categorias c ON p.id_categoria = c.id_categoria
            WHERE p.estoque < p.estoque_minimo
            ORDER BY p.estoque ASC
        `);

        const produtosAbaixoMinimoList =
            resultProdutosAbaixoMinimo.rows;

        // Cria um único objeto data com todas as informações
        const data = {
            totalEstoque: totalEstoque,
            totalCategorias: totalCategorias,
            produtosAbaixoMinimo: produtosAbaixoMinimo,
            produtosAbaixoMinimoList: produtosAbaixoMinimoList,
            autores: autores,

            categorias: {
                labels: categoriasData.map(item => item.label),
                values: categoriasData.map(item => item.value)
            },

            produtos: {
                labels: produtosData.map(item => item.label),
                values: produtosData.map(item => item.value)
            }
        };

        res.render('painel', { mensagem, data });

    } catch (err) {
        console.error('Erro ao carregar dados do painel:', err);
        res.status(500).send('Erro ao carregar dados do painel.');
    }
});

module.exports = router;
