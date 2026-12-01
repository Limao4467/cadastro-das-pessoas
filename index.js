const express = require('express');
const fs = require('fs');
const path = require('path');
const { engine } = require('express-handlebars');

const app = express();
const port = 3000;
const dataFile = path.join(__dirname, 'dados.json');

const defaultData = [{
  nome: 'Maria Silva',
  gmail: 'maria.silva@gmail.com',
  senha: '123456',
  idade: 25,
  cidade: 'São Paulo'
}];

function readData() {
  try {
    const file = fs.readFileSync(dataFile, 'utf8');
    const data = JSON.parse(file);

    if (Array.isArray(data)) return data;

    if (data && typeof data === 'object') {
      const migrated = [data];
      saveData(migrated);
      return migrated;
    }
  } catch (error) {
    // Recria o arquivo com um cadastro inicial.
  }

  saveData(defaultData);
  return [...defaultData];
}

function saveData(data) {
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
}

function getPessoa(body) {
  return {
    nome: (body.nome || '').trim(),
    gmail: (body.gmail || '').trim().toLowerCase(),
    senha: body.senha || '',
    idade: Number(body.idade) || 0,
    cidade: (body.cidade || '').trim()
  };
}

function gmailJaExiste(pessoas, gmail, indexIgnorado = -1) {
  const gmailNormalizado = gmail.trim().toLowerCase();
  return pessoas.some((pessoa, index) =>
    index !== indexIgnorado &&
    pessoa.gmail.trim().toLowerCase() === gmailNormalizado
  );
}

app.engine('handlebars', engine({ defaultLayout: false }));
app.set('view engine', 'handlebars');
app.set('views', __dirname);

app.use(express.urlencoded({ extended: true }));
app.use('/bootstrap', express.static(path.join(__dirname, 'node_modules/bootstrap/dist')));
app.use(express.static(__dirname));

let contaLogada = null;

app.get('/', (req, res) => {
  const pessoas = readData();
  const mensagem = req.query.erro || req.query.aviso || '';

  if (contaLogada !== null && pessoas[contaLogada]) {
    res.render('pessoal', {
      modoConta: true,
      contaLogada: pessoas[contaLogada],
      indiceConta: contaLogada,
      pessoas,
      mensagem
    });
  } else {
    contaLogada = null;
    res.render('pessoal', {
      modoLogin: true,
      pessoas,
      mensagem
    });
  }
});

app.post('/login', (req, res) => {
  const pessoas = readData();
  const gmail = (req.body.gmail || '').trim().toLowerCase();
  const senha = req.body.senha || '';
  const index = pessoas.findIndex(pessoa =>
    pessoa.gmail.trim().toLowerCase() === gmail && pessoa.senha === senha
  );

  if (index === -1) {
    return res.redirect('/?erro=Gmail%20ou%20senha%20incorretos');
  }

  contaLogada = index;
  res.redirect('/');
});

app.post('/logout', (req, res) => {
  contaLogada = null;
  res.redirect('/');
});

app.post('/salvar', (req, res) => {
  const pessoas = readData();
  const pessoa = getPessoa(req.body);

  if (gmailJaExiste(pessoas, pessoa.gmail)) {
    return res.redirect('/?erro=Este%20Gmail%20já%20está%20cadastrado');
  }

  pessoas.push(pessoa);
  saveData(pessoas);
  contaLogada = pessoas.length - 1;
  res.redirect('/');
});

app.post('/editar/:index', (req, res) => {
  const pessoas = readData();
  const index = Number(req.params.index);

  if (Number.isInteger(index) && pessoas[index]) {
    const pessoa = getPessoa(req.body);

    if (gmailJaExiste(pessoas, pessoa.gmail, index)) {
      return res.redirect('/?erro=Este%20Gmail%20já%20pertence%20a%20outra%20conta');
    }

    pessoas[index] = pessoa;
    saveData(pessoas);
  }

  res.redirect('/');
});

app.post('/excluir/:index', (req, res) => {
  const pessoas = readData();
  const index = Number(req.params.index);

  if (Number.isInteger(index) && pessoas[index]) {
    pessoas.splice(index, 1);
    saveData(pessoas);
  }

  res.redirect('/');
});

app.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}`);
});

