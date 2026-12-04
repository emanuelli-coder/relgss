const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const  bd = require('../conexao');

//rota de login
router.get('/login', (req, res) =>{
    res.render('login', {
        mensagem: req.query.mensagem || null });
});

router.post('/login', async (req, res) => {
   const { usuario, senha } = req.body;

   try {
    const resultado = await bd.query('SELECT * FROM usuarios WHERE usuario = $1', [usuario]);
    const usuarioSel = resultado.rows[0];
    if(usuarioSel && bcrypt.compareSync(senha, usuarioSel.senha)){
       
        req.session.user = {
            id_usuario: usuarioSel.id_usuario,
            usuario: usuarioSel.usuario
        };
        res.redirect('/painel');

    }else{
        res.status(401).render('login', { mensagem: 'Usuário ou senha inválido.'});
    }
   }catch (err){
    console.error(err);
    res.status(500).send('Erro no servidor');
   }
});
router.get('/', (req, res) => {
    res.render('index', { mensagem: '' });
});

// Rota para a página de cadastro (HTML)
router.get('/novo_usuario', (req, res) => {
res.render('novo_usuario');
});
// Rota para processar o cadastro
router.post('/cadastro', async (req, res) => {
const { usuario, nome, senha } = req.body;
// Criptografar a senha antes de salvar no banco de dados
const saltRounds = 10; // Número de rodadas de hash
const senhaCripto = await bcrypt.hash(senha, saltRounds);
try {
    // Inserir o novo usuário no banco de dados
    console.log(usuario + " " + nome + " " + senha + " " + senhaCripto)
    await bd.query('INSERT INTO usuarios (usuario, nome, senha) VALUES ($1, $2, $3)', [usuario, nome, senhaCripto]);
    res.render('login', { mensagem: 'Usuário criado com sucesso!!!' });
} catch (err) {
    console.error(err);
    res.status(500).send('Erro ao cadastrar usuário');
}
});

router.post('/cadastro', async (req, res) => {
    const { usuario, nome, senha } = req.body;
    //criptografar a senha antes de salvar o usuario
    const saltRounds = 10;
    const senhaCripto = await bcrypt.hash(senha, saltRounds);
    try{
        //inserir o novo usuario
        await bd.query('INSERT INTO usuarios(usuario, nome, senha) VALUES ($1, $2, $3)', [usuario, nome, senha]);
        res.render('login', { mensagem: 'Usuário criado com sucesso!'})
    }catch (err){
        console.error(err);
        res.send(500).send('Erro ao cadastrar o usuário');
    }
});
//rota para listar usuarios
router.get('/listar', async (req, res) => {
    try {
        let mensagem = req.query.mensagem;
       
        if(!req.session.user || !req.session.user.usuario){
            mensagem = 'Você precisa estar logado para acessar essa pagina'
            return res.redirect(`/usuarios/login?mensagem=${mensagem}`);
        }
        const resultado = await bd.query('SELECT id_usuario, nome, usuario FROM usuarios');

        res.render('usuario', {
            usuarios: resultado.rows,
            mensagem: mensagem
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Erro no servidor na rota de listar usuários.');
    }
});

//rota para pesquisar
router.post('/pesquisar', async (req, res)=>{
    try{
    const {pesquisar} = req.body;

    const resultado = await bd.query(
        'SELECT id_usuario, nome, usuario FROM usuarios WHERE nome ILIKE $1',[`%${pesquisar}%`]
    );

    res.render('usuario',{
        usuarios: resultado.rows,
        mensagem:""
    });
    } catch(err){
      res.status(500).sand('Erro no servidor ao listar usuarios');
    }
});

//rota para abrir a pagina de alterações
router.get('/alterar/:id_usuario', async (req, res) => {
    const { id_usuario } = req.params;
    try{
        const resultado = await bd.query('SELECT id_usuario, nome, usuario FROM usuarios WHERE id_usuario = $1', [id_usuario]);

        if(resultado.rows.length > 0) {
            res.render('alterar_usuario', { usuario: resultado.rows[0] });
        }else{
            res.status(404).send('Usuário não encontrado');
        }

    }catch (err){
        console.error(err);
        res.status(500).send('Erro ao abrir a página da alteração');
    }
});

router.post('/alterar/:id_usuario', async (req, res) =>{
    const {id_usuario} = req.params;
    const {nome, usuario, senha}= req.body;
   
    try{
        if (senha){
            const saltRounds = 10;
            const senhaCripto = await bcrypt.hash(senha, saltRounds);
            await bd.query('UPDATE usuarios SET nome=$1, usuario=$2,senha=$3 WHERE  id_usuario=$4' , [nome,usuario,senhaCripto,id_usuario]);
        }else{
            await bd.query('UPDATE usuarios SET nome= $1, usuarios= $2 WHERE id_usuario = $3',[nome, usuario,id_usuario]);

        };
        const resultado = await bd.query('SELECT id_usuario,nome,usuarios from usuarios');
        const mensagem = "Usuário altereado com sucesso!";
        res.redirect(`/usuarios/listar?mensagem=${mensagem}`)

    } catch(err){
        console.error(err);
        res.status(500).send('Erro ao alterer usuários');
    }
});

//rota de excluir usuario
router.post('/excluir/:id_usuario', async(req,res)=>{
    const {id_usuario} = req.params;
    try{
        await bd.query('DELETE FROM usuarios WHERE id_usuario =$1', [id_usuario] );

    const mensagem = 'Usuário excluido com sucesso';
    res.redirect(`/usuarios/listar?mensagem=${mensagem}`);

    }catch(err){
        console.error('Erro ao excluir o usuario:', err);
        res.status(500).send('Erro no servidor ao excluir usuario.');

    }
});

module.exports = router;