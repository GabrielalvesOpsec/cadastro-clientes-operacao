# Cadastro de Clientes (Operação)

Sistema interno, simples, usado pela equipe de Operação para manter a base de clientes: listar, buscar por nome, cadastrar, editar, excluir e importar clientes a partir de uma planilha CSV.

Você acabou de entrar na equipe de suporte e qualidade deste sistema. A Operação mandou alguns relatos de problemas. **Seu trabalho é cuidar deles, do começo ao fim.**

> O uso de IA é permitido e esperado. O que importa é o resultado e o que você sabe explicar sobre ele.

---

## O que se espera de você

1. **Subir o ambiente** na sua máquina, seguindo este README.
2. **Investigar cada relato da Operação** (seção abaixo). Os relatos vêm de pessoas ocupadas, escritos do jeito que chegam: podem estar incompletos ou imprecisos. Reproduza o que foi descrito antes de agir.
3. **Registrar o que encontrou** em um relatório (formato sugerido mais abaixo).
4. **Corrigir o que for problema do sistema.**
5. **Publicar a versão corrigida** em um servidor público (gratuito, de sua escolha) e **apresentar** o resultado: o que a Operação relatou, o que você encontrou, o que mudou e o que você respondeu à Operação.

Se encontrar outros problemas além dos relatados, registre-os também.

---

## Como subir o ambiente

### Com Docker (recomendado)

Pré-requisito: Docker com Docker Compose.

```bash
docker compose up --build
```

Quando aparecer `Servidor no ar na porta 3000`, abra **http://localhost:3000**.

Na primeira subida, o sistema restaura sozinho o backup da base da Operação (`dados/base-operacao/clientes.bson`) se a base estiver vazia. O MongoDB também fica acessível em `mongodb://localhost:27017` (banco `operacao`, coleção `clientes`), caso queira inspecionar os dados com o Compass ou outra ferramenta.

Para começar do zero (descarta a base local e restaura o backup de novo):

```bash
docker compose down -v
docker compose up --build
```

### Sem Docker

Pré-requisitos: Node 20 ou superior e um MongoDB acessível.

```bash
# terminal 1 – servidor (porta 3000)
cd server
cp .env.example .env      # ajuste MONGODB_URI se necessário
npm install
npm run restaurar         # carrega o backup da base, se a coleção estiver vazia
npm run dev

# terminal 2 – front-end (porta 5173)
cd client
npm install
npm run dev
```

Abra http://localhost:5173.

---

## Como o sistema está organizado

```
client/   front-end (React + Vite)
server/   API (Node + Express + MongoDB)
dados/    planilhas CSV de exemplo e o backup da base da Operação
docs/     prints enviados pela Operação
```

Em produção, o servidor entrega o front já compilado (`npm run build` dentro de `client`) e lê estas variáveis de ambiente:

| Variável | Para que serve | Padrão |
|---|---|---|
| `MONGODB_URI` | endereço do MongoDB | `mongodb://localhost:27017` |
| `MONGODB_DB` | nome do banco | `operacao` |
| `PORT` | porta do servidor | `3000` |

## Regras do sistema

- O **nome** é obrigatório. Telefone, e-mail e endereço são opcionais.
- A lista é paginada (20 por página) e ordenada por nome.
- A busca é por nome.
- A importação aceita planilhas CSV com as colunas `nome`, `telefone`, `email` e `endereço`. Há duas planilhas de exemplo em `dados/`.
- A Operação ainda não definiu nenhuma regra de unicidade ou duplicidade de clientes.

---

## Relatos da Operação

### Relato 1

> **Operação** — 08:41
> Bom dia! Apareceu um botão novo do lado do "Novo cliente" e ninguém aqui sabe pra que serve 😅 A gente clicou e abriu uma janela do Windows pedindo um arquivo. Dava pra deixar mais claro?

![relato 1](docs/relatos/relato-1.jpg)

### Relato 2

> **Operação** — 09:15
> Fui procurar as Silva pra uma campanha e só apareceram 3. Mas eu sei que tem bem mais que isso na base, uns 30 pelo menos. A busca tá pegando só uma parte?

![relato 2](docs/relatos/relato-2.jpg)

### Relato 3

> **Operação** — 10:02
> Importei a planilha de abril (a que está na pasta dados) e deu ruim: uns nomes ficaram com um símbolo estranho e o endereço de todo mundo que eu importei ficou em branco. A de março tinha entrado normal.

![relato 3](docs/relatos/relato-3.jpg)

### Relato 4

> **Operação** — 11:30
> Em uma das páginas da lista a tela fica toda cortada e sumiu o Editar/Excluir de todo mundo. Não sei dizer o que causa, só sei que acontece ali.

![relato 4](docs/relatos/relato-4.jpg)

### Relato 5

> **Operação** — 14:12
> O sistema duplicou um cliente! O Marcos Vinícius Duarte aparece duas vezes na lista, tudo igual. Não lembro de ter cadastrado ele de novo.

![relato 5](docs/relatos/relato-5.jpg)

---

## Relatório (formato sugerido)

Para cada relato, em poucas linhas:

- **Reproduzi?** Como (passos) e o que vi.
- **O que era esperado e o que aconteceu.**
- **Causa:** o que descobri e como descobri.
- **Ação:** o que corrigi, ou por que não corrigi.
- **Resposta à Operação:** o que eu diria a quem reportou.

Não precisa seguir à risca. Clareza vale mais do que formato.

## Entrega

- Um repositório seu (público) com o código corrigido e o relatório.
- O endereço da versão publicada.
- Uma apresentação curta do trabalho.

---

## Documentação da Entrega

- **Relatório completo (Markdown):** [`RELATORIO.md`](RELATORIO.md)
- **Documentação completa com evidências (PDF):** [`docs/DOCUMENTACAO_COMPLETA_QA.pdf`](docs/DOCUMENTACAO_COMPLETA_QA.pdf)
- **Testes unitários (`server/`):** `npm test`
- **Padronização segura da base (`server/`):** `npm run padronizar`
