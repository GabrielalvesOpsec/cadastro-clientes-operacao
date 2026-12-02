# Relatório de Investigação, Correções e Melhorias — Cadastro de Clientes (Operação)

- **Sistema:** Cadastro de Clientes (Operação) — React + Vite (`client/`), Node 22 + Express (`server/`), MongoDB 7 (`mongo`).
- **Ambiente de execução e testes:** Docker Compose (`docker compose up --build`), base restaurada automaticamente a partir de `dados/base-operacao/clientes.bson` (**161 clientes** originais), acessível em `http://localhost:3000`.
- **Repositório da Solução:** `https://github.com/GabrielalvesOpsec/cadastro-clientes-operacao` (base original: `guilhermetog/cadastro-clientes-operacao`).
- **Ambiente Publicado em Produção (Azure App Service + MongoDB Atlas):** `https://cadastro-clientes-gabriel-27315.azurewebsites.net` (HTTPS, desktop e celular, imagem GHCR `ghcr.io/gabrielalvesopsec/cadastro-clientes-operacao:latest`, 161 clientes restaurados, zero credenciais no repositório, validado em produção com HTTP 200 em `/api/saude`, busca `"Silva"` = 29 resultados, headers de segurança ativos e bloqueio NoSQLi HTTP 400).
- **Regras preservadas do sistema:**
  - Apenas `nome` é obrigatório; `telefone`, `email` e `endereco` são opcionais.
  - Lista paginada (`20` por página) e ordenada alfabeticamente por nome (collation PT-BR).
  - Busca por nome e importação CSV aceitando `nome`, `telefone`, `email` e `endereço`.
  - Nenhuma regra unilateral de unicidade/duplicidade foi imposta, respeitando a diretriz do `README.md`.

---

## 1. Investigação dos Relatos da Operação

### Relato 1 — Botão desconhecido ao lado de "+ Novo cliente"
- **Reproduzi?** Sim. Ao subir o sistema original em `http://localhost:3000`, havia um botão cinza apenas com um ícone de seta para cima (`↑`) entre o campo de busca e `+ Novo cliente`, sem texto, *tooltip* (`title`) ou instrução. Ao clicar, abria imediatamente o seletor de arquivos do sistema operacional.
- **O que era esperado e o que aconteceu:** Era esperado um comando autoexplicativo que deixasse clara sua função, formato aceito e colunas antes do envio. Na prática, o ícone isolado gerava dúvida (podendo ser confundido com exportar/compartilhar) e disparava o upload sem orientação prévia.
- **Causa:** Em `client/src/App.jsx`, o botão de importação renderizava apenas um `<svg>` sem rótulo nem `title`, acionando diretamente um `<input type="file" hidden>` que enviava a planilha imediatamente e exibia `window.alert`.
- **Ação:**
  - Substituído o ícone isolado pelo botão explícito **`Importar CSV`** (ícone + texto + `title` descritivo) com cor semântica distinta do cadastro unitário.
  - Criado o componente `client/src/ModalImportar.jsx` informando formatos aceitos (`.csv` UTF-8 ou Excel/Windows-1252, separador `;` ou `,`, até 5 MB), tags das colunas (`nome` obrigatória; `telefone`, `email`, `endereço` opcionais), botão para baixar planilha modelo (`modelo-clientes.csv`), trava contra duplo envio (`Importando...`) e banner de feedback inline.
- **Resposta à Operação:** *"Obrigado pelo retorno! Esse botão serve para importar planilhas CSV de novos clientes. Renomeamos ele para **Importar CSV** e adicionamos uma janela com as instruções das colunas aceitas e opção para baixar uma planilha modelo antes de enviar o arquivo."*

---

### Relato 2 — Busca por "Silva" retorna apenas 3 clientes (de ~30 na base)
- **Reproduzi?** Sim. Na base original existem **29** clientes com "Silva" no nome. Ao pesquisar `Silva` na página 1, apareciam apenas 3 registros (*Beatriz Silva*, *Bruno Silva* e *Camila da Silva*), o contador permanecia em `161 cadastrados` e a paginação seguia em `Página 1 de 9`. Avançar manualmente pelas páginas mostrava outros "Silva" espalhados nas páginas seguintes — e buscar um nome de outra página (como `marcos` na página 4) exibia `Nenhum cliente encontrado.` enquanto os registros existiam na página 5.
- **O que era esperado e o que aconteceu:** Era esperado que a pesquisa filtrasse toda a base no banco de dados, voltasse para a página 1 e exibisse os 29 resultados devidamente paginados (20 na página 1 e 9 na página 2). Na prática, filtrava apenas os 20 registros já carregados na página visível.
- **Causa:**
  1. Em `client/src/App.jsx`, a filtragem acontecia em memória no front-end (`dados.itens.filter(...)`) **após** a paginação do servidor.
  2. Em `server/src/rotas.js`, `GET /api/clientes` não recebia parâmetro de busca.
  3. Limitação do MongoDB: `.collation({ locale: 'pt', strength: 1 })` ordena corretamente em português, mas **não se aplica a `$regex`** — portanto, buscar `"katia"` com regex literal não encontraria `"Kátia"`.
- **Ação:**
  - Implementada busca *server-side* em `GET /api/clientes?pagina=...&busca=...` filtrando por `nome` no MongoDB **antes** de `.sort()`, `.skip()` e `.limit(20)` e recalculando `total`, `totalGeral` e `paginas`.
  - Criada `criarRegexBusca` (`server/src/utilitarios.js`) escapando metacaracteres de regex (prevenindo crash/ReDoS) e expandindo vogais/cedilha (`a` → `[aáàâãä]`, `c` → `[cç]`, etc.) para busca insensível a maiúsculas e acentos.
  - No front-end (`client/src/api.js` e `client/src/App.jsx`), adicionados debounce de `120 ms`, cancelamento via `AbortController`, reset automático para página 1, sincronização na URL (`?busca=...&pagina=...`), contador contextual (`29 encontrados de 161 cadastrados`), botão `Limpar busca` e ocultação da paginação quando `total === 0`.
- **Resposta à Operação:** *"Identificamos e corrigimos o problema! A busca estava filtrando apenas os 20 clientes da página atual em vez de consultar a base inteira. Agora a pesquisa consulta todos os cadastros no servidor (inclusive ignorando acentos e maiúsculas/minúsculas), trazendo todos os 29 clientes 'Silva' paginados a partir da página 1."*

---

### Relato 3 — Planilha de abril com símbolo estranho (``) e endereço em branco
- **Reproduzi?** Sim. Ao importar `dados/clientes-abril.csv` (40 clientes), o sistema retornava `40 clientes importados. 0 linhas ignoradas.`, porém nomes acentuados apareciam com `` (ex.: `Eduardo Ktia Machado Andrade`, `Letcia Yasmin Santana`) e **todos os 40 endereços ficavam em branco**. Já `dados/clientes-marco.csv` era importado corretamente.
- **O que era esperado e o que aconteceu:** Era esperado que acentos e endereços fossem importados íntegros, como ocorrera em março.
- **Causa:**
  1. Inspeção binária (`file` / `TextDecoder`) comprovou que `dados/clientes-marco.csv` está em **UTF-8**, enquanto `dados/clientes-abril.csv` está em **ISO-8859-1 / Windows-1252** (padrão comum de exportação CSV do Excel em PT-BR).
  2. Em `server/src/rotas.js`, o upload sempre decodificava o buffer com `.toString('utf8')`. Bytes inválidos em UTF-8 viravam `U+FFFD` (``).
  3. Entre os cabeçalhos (`nome;telefone;email;endereço`), apenas `endereço` possuía cedilha (`ç`). Decodificado como UTF-8, virava `endereo`, falhando o mapeamento de coluna e gravando endereço vazio para todas as linhas.
- **Ação:**
  - Criada `decodificarCsv(buffer)` (`server/src/utilitarios.js`): tenta UTF-8 estrito (`new TextDecoder('utf-8', { fatal: true })`), faz fallback automático para `windows-1252` quando necessário e remove eventual BOM (`\uFEFF`).
  - Criada `normalizarCabecalho` removendo acentos, espaços e maiúsculas (`endereço` / `endereco` / `Endereço` mapeiam corretamente para `endereco`).
  - Mantida a regra de que apenas `nome` é obrigatório; adicionada validação de formato `.csv` e presença da coluna `nome` (HTTP 400 claro em caso de planilha inválida).
- **Resposta à Operação:** *"Encontramos a causa: a planilha de abril foi salva no formato Windows-1252 (padrão do Excel), enquanto o sistema lia apenas em UTF-8. Isso corrompia os acentos e impedia o reconhecimento da coluna 'endereço'. Atualizamos o importador para detectar os dois formatos automaticamente. (Para os 40 registros importados antes da correção, podemos limpar e reimportar a planilha de abril caso desejem.)"*

---

### Relato 4 — Página com tela cortada e sumiço dos botões Editar/Excluir
- **Reproduzi?** Sim. Na página 4 (onde aparece a cliente *Fernanda Ribeiro Campos*), a tabela estourava horizontalmente para a direita, o endereço aparecia cortado e os botões `Editar` e `Excluir` sumiam de todas as linhas da página.
- **O que era esperado e o que aconteceu:** Era esperado que textos longos quebrassem ou se ajustassem sem esconder os botões de ação.
- **Causa:** Em `client/src/styles.css`, `th, td` aplicava `white-space: nowrap` e `table` aplicava `overflow: hidden` sem container com rolagem horizontal. O endereço da cliente *Fernanda Ribeiro Campos* possui **325 caracteres** (instruções de entrega), expandindo a coluna para além da largura da tela e empurrando a coluna de ações para fora da área visível de toda a página.
- **Ação:**
  - Envolvida a tabela em `<div className="tabela-container">` (`overflow-x: auto`).
  - Removido `white-space: nowrap` global; definida quebra controlada em `td.col-endereco` (`max-width: 440px; white-space: normal; overflow-wrap: anywhere; word-break: break-word;`), mantendo o endereço completo legível (Opção A) e a coluna `Ações` sempre visível em desktop/notebook; em telas móveis (`<= 720px`), cada linha converte-se em um card vertical sem rolagem horizontal.
- **Resposta à Operação:** *"Identificamos a causa: havia um cadastro nessa página com um endereço bem extenso, e a tabela não quebrava linha, empurrando os botões Editar e Excluir para fora da tela. Ajustamos o layout para quebrar endereços longos corretamente e manter as ações sempre visíveis em qualquer tela."*

---

### Relato 5 — Cliente duplicado ("Marcos Vinícius Duarte")
- **Reproduzi?** Sim. Na base restaurada (`dados/base-operacao/clientes.bson`), buscando por `Marcos Vinícius`, aparecem dois registros consecutivos com dados idênticos (`(13) 99731-4402`, `marcos.duarte@gmail.com`, `Rua Marechal Deodoro, 482 - Gonzaga, Santos/SP`).
- **O que era esperado e o que aconteceu:** A Operação estranhou encontrar dois registros idênticos sem lembrar de tê-lo cadastrado manualmente duas vezes.
- **Causa (investigação forense nos dados e código):**
  - São dois documentos físicos distintos no MongoDB com UUIDs diferentes (`b88474d5-3180-48b9-8b09-e1d56ef6dee3` e `5db0716f-fe20-420a-babc-6332953f4ffc`), portanto **não é bug de renderização no front-end**.
  - Não há duplicação automática no salvamento: `POST /api/clientes` grava um registro por chamada e `ModalCliente.jsx` já desabilita o botão `Salvar` durante o envio (`disabled={salvando}`).
  - Cruzando `clientes.bson` (161 registros) com `dados/clientes-marco.csv` (149 registros): todos os 149 clientes da planilha de março estão no backup (além de 11 registros externos à planilha e 1 cópia extra do Marcos), e **Marcos Vinícius Duarte é exatamente a linha 150 (última linha) de `clientes-marco.csv`**. Ou seja, ele já constava na base (ou havia sido cadastrado manualmente) e entrou novamente na importação de março (`insertMany`), já que não existe regra de unicidade.
- **Ação (por que NÃO criei trava `UNIQUE` nem apaguei o registro):**
  - O `README.md` define explicitamente que *"A Operação ainda não definiu nenhuma regra de unicidade ou duplicidade de clientes"* e `email`/`telefone` são opcionais (um índice `UNIQUE` quebraria com valores vazios ou bloquearia homônimos sem critério aprovado).
  - Não excluí o registro do backup por decisão unilateral para não alterar dados de negócio sem aval da Operação.
  - Garanti no código que o novo modal de importação (`ModalImportar.jsx`) também bloqueie duplo envio (`disabled={importando}`).
- **Resposta à Operação:** *"Confirmamos na base que existem dois cadastros separados do Marcos Vinícius Duarte com os mesmos dados — um deles veio na última linha da planilha de março e o outro já existia na base. Não é falha de tela nem duplicação ao salvar. Como ainda não há uma regra definida sobre o que caracteriza duplicidade (e-mail, telefone ou apenas alerta na importação), não removemos nenhum cadastro por conta própria. Podemos excluir a cópia excedente se confirmarem e alinhar a regra de deduplicação desejada antes de aplicar qualquer bloqueio automático."*

---

## 2. Outros Problemas Encontrados Além dos Relatos

1. **Quebra da tela (crash) com caracteres especiais + vulnerabilidade XSS na busca (`client/src/App.jsx`):**
   - `new RegExp(busca, 'i')` sem escape lançava `SyntaxError` ao digitar `(`, `[` ou `\`, derrubando a aplicação React.
   - `Destaque` usava `dangerouslySetInnerHTML`, permitindo XSS se um nome contivesse tags HTML.
   - **Correção:** escape completo de metacaracteres de regex no front e no back e reescrita de `Destaque` usando apenas JSX seguro (`<mark>`).
2. **Estado da busca ausente na URL e estado vazio contraditório (`client/src/App.jsx`):**
   - Atualizar a página (`F5`) perdia filtro e página, e a barra de paginação continuava visível quando havia `0` resultados.
   - **Correção:** sincronização via query string (`?busca=...&pagina=...`), suporte a `popstate` e ocultação da paginação quando `dados.total === 0`.
3. **Paginação fora do intervalo após exclusão (`server/src/rotas.js`):**
   - Excluir o único item da última página mantinha a interface presa em `Página 9 de 8` exibindo `Nenhum cliente encontrado.`.
   - **Correção:** ajuste automático de página no back-end (`pagina = Math.min(paginaSolicitada, paginas)`) e sincronização no front-end.
4. **Risco de NoSQL Injection, HTTP 500 em upload inválido e headers HTTP (`server/src/rotas.js`, `server/src/index.js`):**
   - Validação de `typeof req.query.busca === 'string'` (retornando HTTP 400 para objetos como `?busca[$ne]=`).
   - Validação de arquivo `.csv` e tratamento HTTP 400 para `LIMIT_FILE_SIZE` (>5 MB), `MulterError` e JSON malformado.
   - Desativado `X-Powered-By` e adicionados `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` e `Referrer-Policy`.
5. **Porta incorreta no `README.md`:**
   - Linha 33 indicava `http://localhost:8080`, enquanto `docker-compose.yml` expõe a porta `3000`.
   - **Correção:** atualizado `README.md` para `http://localhost:3000`.

---

## 3. Refinamento Visual, Responsividade Mobile e UX

- **Design System semântico (`client/index.html`, `client/src/styles.css`, `client/src/App.jsx`):**
  - Tipografia `Plus Jakarta Sans` + `Inter` com `font-variant-numeric: tabular-nums` em telefones, badges e paginação.
  - Diferenciação clara por cor entre **Novo cliente** (azul primário `#2563eb`), **Importar CSV** (teal `#0f766e`) e pílulas de ação (**Editar** em azul suave / **Excluir** em vermelho suave).
  - Grade sutil horizontal/vertical, linhas zebradas, *hover*, avatares de iniciais, `—` discreto para campos opcionais vazios e barra de busca com lupa e botão `×` interno.
- **Sinalização visual de registros fora do padrão (`client/src/App.jsx`, `client/src/styles.css`, `client/src/ModalCliente.jsx`):**
  - Registros existentes que não atendam às novas regras de validação são destacados na listagem com tarja lateral vermelha (`.linha-invalida`), selo **`Fora do padrão`** com tooltip explicativo e destaque pontilhado no campo divergente, permitindo correção imediata ao abrir `Editar` sem apagar nenhum dado legado.
- **Confirmação de exclusão e modais acessíveis (`client/src/ModalExcluir.jsx`, `client/src/ModalCliente.jsx`, `client/src/ModalImportar.jsx`):**
  - Substituído `window.confirm()` por `ModalExcluir.jsx` com resumo do cliente, trava contra duplo clique (`Excluindo...`) e suporte à tecla `Escape`.
  - `ModalCliente.jsx` ganhou `<textarea rows={3}>` com contador `X/500` para endereços extensos e indicação de obrigatório/opcional.
- **Layout responsivo para celular (`<= 720px`):**
  - Abaixo de `720px`, cada linha da tabela converte-se automaticamente em um card vertical com rótulos `data-label` e botões de ação em largura total, eliminando rolagem horizontal no celular.

---

## 4. Otimizações de Performance, Índice no MongoDB e Pesquisa Fluida

1. **Índice composto com collation PT-BR (`server/src/db.js`):**
   - Criado automaticamente na conexão o índice `idx_nome_pt` (`{ nome: 1, _id: 1 }`, `collation: { locale: 'pt', strength: 1 }`).
   - **Comparativo real (`explain("executionStats")` sobre a base original de 161 clientes):**
     - **Antes (`_id_` apenas):** listagem e busca executavam `COLLSCAN` + `SORT` em memória (`docsExamined: 161`).
     - **Depois (`idx_nome_pt`):** plano `LIMIT -> FETCH -> IXSCAN` sem `SORT` em memória; listagem examinou apenas **`20`** documentos/chaves (`docsExamined: 20`, `keysExamined: 20`) e busca paginada por `"Silva"` parou antecipadamente após os 20 primeiros resultados na posição **`119`** de `161` (`execMs: 0`).
2. **Consultas paralelas (`server/src/rotas.js`):**
   - `GET /api/clientes` usa `Promise.all` + `estimatedDocumentCount()` (1 rodada ao banco em vez de 3 sequenciais).
3. **Cache HTTP (`server/src/index.js`):**
   - `/assets/*` servidos com `Cache-Control: public, max-age=31536000, immutable` e `index.html` com `Cache-Control: no-cache`.
4. **Pesquisa sem *flicker* (`client/src/api.js`, `client/src/App.jsx`):**
   - Debounce de `120 ms`, `AbortController` para cancelar buscas antigas e manutenção das linhas atuais na tela durante buscas/paginações rápidas.

---

## 5. Validação de Formulários, Padronização da Base e Testes Automatizados

1. **Regras compartilhadas Front + Back (`client/src/validacao.js`, `server/src/validacao.js`):**
   - **Nome (obrigatório):** 2 a 200 caracteres, ao menos uma letra (`\p{L}`), colapsando espaços extras.
   - **Telefone (opcional):** máscara progressiva no front limitada a 11 dígitos (`(DD) XXXX-XXXX` ou `(DD) XXXXX-XXXX`); back-end exige apenas dígitos válidos, 10 ou 11 números, DDD válido (`[1-9][1-9]`), dígito `9` em celulares de 11 dígitos e bloqueia sequências repetidas (`99999999`).
   - **E-mail (opcional):** normalização para minúsculas, até 254 caracteres, formato completo com TLD de pelo menos 2 letras, sem espaços nem `..`.
   - **Endereço (opcional):** até 500 caracteres (comportando com folga o endereço de 325 caracteres do Relato 4).
   - **UX e API:** validação `onBlur` e no envio com mensagens por campo e foco automático no primeiro erro; `POST`/`PUT` retornam HTTP 400 `{ erro, erros }`; importação CSV contabiliza eventuais linhas inválidas em `ignorados`.
2. **Padronização segura de base existente (`server/scripts/padronizar-base.js`):**
   - Script `npm run padronizar` formata registros válidos existentes sem máscara/em maiúsculas e reporta registros inválidos para revisão manual, sem excluir nenhum dado.
3. **Suíte de testes automatizados (`server/test/`):**
   - Executada via `npm test` (`node --test test/*.test.js`), cobrindo regras de validação (`validacao.test.js`), busca sem acento, encoding UTF-8/BOM/Windows-1252 e todas as **189** linhas de `clientes-marco.csv` (149) e `clientes-abril.csv` (40) em `utilitarios-e-csv.test.js`.

---

## 6. Recomendações Futuras (Segurança, LGPD e Evolução — Fora do Escopo Atual)

Mantendo o sistema aberto e compatível com o backup `clientes.bson` para a avaliação pública, ficam recomendadas para evolução em produção:
1. **Autenticação, RBAC e Revogação Imediata:** login com Argon2id/bcrypt, perfis `master` e `operacao`, e sessões revogáveis (ou `tokenVersion`) para derrubar acessos vazados em segundos.
2. **Segurança de Infraestrutura e LGPD:** HTTPS/TLS no servidor, TLS + *Encryption-at-Rest* (AES-256) no MongoDB Atlas, usuário dedicado com privilégio mínimo (`readWrite` apenas no banco da app), rotação de credenciais via variáveis de ambiente/Key Vault e eventual criptografia em nível de aplicação apenas para campos não pesquisáveis (`telefone`, `email`, `endereco`).
3. **Governança de Duplicidade (Relato 5):** definir com a Operação a regra oficial de deduplicação/alerta no cadastro e na importação CSV.

---

## 7. Resumo das Diferenças Aplicadas (Consolidado por Arquivo)

| Arquivo | O que foi alterado | Motivo |
|---|---|---|
| `server/src/db.js` | Criação automática do índice composto `idx_nome_pt` (`{ nome: 1, _id: 1 }`, collation `pt` strength 1) | Eliminar `COLLSCAN` + `SORT` em memória na listagem/busca |
| `server/src/index.js` | Desabilitado `x-powered-by`, adicionados headers HTTP (`nosniff`, `DENY`, `Referrer-Policy`), cache imutável em `/assets` e HTTP 400 para Multer/JSON | Segurança básica, cache eficiente de bundle e erros HTTP corretos |
| `server/src/validacao.js` | Regras compartilhadas de normalização e validação (`nome`, `telefone`, `email`, `endereco`) com retorno detalhado por campo (`erros`) | Garantir integridade dos dados na API e importação CSV |
| `server/src/utilitarios.js` | Extraídos `criarRegexBusca`, `normalizarCabecalho` e `decodificarCsv` | Reutilização e testabilidade unitária isolada |
| `server/src/rotas.js` | Busca server-side (`?busca=`) com regex escapada e acentuação flexível, `Promise.all` + `estimatedDocumentCount()`, anti-NoSQL Injection, clamp de paginação e uso de `normalizarCliente`/`validarCliente` | Correção dos Relatos 2 e 3 + problemas extras (URL/paginação), redução de latência, proteção contra injeção e validação no servidor |
| `server/scripts/padronizar-base.js` | Novo script CLI (`npm run padronizar`) para normalizar registros válidos e listar inválidos | Padronização segura de base legada |
| `server/package.json` e `server/test/*.test.js` | Scripts `npm test` e `npm run padronizar` + testes unitários de validação, busca e planilhas | Garantia contínua de regressão das regras e parsers |
| `client/index.html` | Adicionadas fontes `Inter` e `Plus Jakarta Sans` e título `Cadastro de Clientes — Operação` | Tipografia de alta legibilidade para tabelas |
| `client/src/api.js` | `listar(pagina, busca, { signal })` com `AbortSignal` e propagação de `err.erros` por campo | Cancelar buscas antigas e exibir erros de API por campo |
| `client/src/validacao.js` | Máscara progressiva de telefone (até 11 dígitos) e validação espelhada de formulário | Prevenir digitação fora do padrão e feedback imediato |
| `client/src/ModalCliente.jsx` | Máscara no telefone (preservando inválidos legados), validação inicial/`onBlur`/envio, erros por campo, foco automático, contador `X/500`, `Escape` e `<textarea>` | Prevenir dados inválidos no cadastro/edição e facilitar correção de legados |
| `client/src/ModalExcluir.jsx` | Novo modal de confirmação de exclusão com resumo do cliente, `Escape` e trava `Excluindo...` | Substituir `window.confirm()` com identidade visual consistente |
| `client/src/ModalImportar.jsx` | Novo modal de importação com tags de colunas, download de modelo `.csv`, `.dropzone`, estado `importando` e fechamento por `Escape` | Correção do Relato 1 e prevenção de duplo envio na importação |
| `client/src/App.jsx` | Cabeçalho com marca e badges, debounce 120 ms + `AbortController`, busca com lupa/`×`, botão `Importar CSV`, tarja/selo `Fora do padrão`, avatares, `CampoTexto` (`—`), `Destaque` sem XSS, `ModalExcluir`, rodapé `Exibindo X–Y de Z` e URL sync | Correção dos Relatos 1, 2 e 4 + problemas extras (URL/estado vazio), retrabalho UI/UX e fluidez na pesquisa |
| `client/src/styles.css` | Design system com tokens CSS (`:root`), paleta semântica, zebra/grade sutil, `.linha-invalida`, `.tabela-atualizando`, quebra de `col-endereco` (`max-width: 440px`), layout mobile em cards (`<= 720px`) e estilos de modais | Correção definitiva do Relato 4, responsividade mobile e clareza visual |
| `Dockerfile`, `.github/workflows/ci-docker.yml` e `scripts/deploy-azure.sh` | CI (testes + build), publicação de imagem no GHCR e deploy automatizado na Azure (Linux B1, HTTPS, Always On) | Entrega contínua e aplicação acessível online sem credenciais no código |
| `README.md` | Documentação autoral, porta corrigida para `3000`, guia de deploy e link público da Azure | Alinhar documentação com ambiente local e produção |
| `RELATORIO.md` e `docs/DOCUMENTACAO_COMPLETA_QA.pdf` | Relatório completo e PDF visual atualizado com entregas em nuvem e evidências | Documentação completa solicitada pelo desafio |
