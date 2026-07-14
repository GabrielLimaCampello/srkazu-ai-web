# SrKazu AI — WebGPU GitHub Edition

Assistente criativo que roda **diretamente no navegador**, sem servidor Node.js, sem chave da OpenAI e sem mensalidade de hospedagem.

A IA é executada localmente por WebGPU usando o projeto WebLLM. O GitHub Pages hospeda somente a interface estática.

## Recursos incluídos

- Chat com resposta em streaming.
- Modelo local selecionável conforme a memória da GPU.
- Histórico salvo no navegador.
- Exportação e importação de backup em JSON.
- Senha local opcional.
- Modos: Geral, Letra, Suno, FL Studio, Capa, Lançamento e Mensagem.
- Memória pessoal editável e armazenada localmente.
- Análise local de TXT, Markdown, JSON, CSV, MIDI, ZIP e cabeçalho FLP.
- Interface responsiva e instalável como PWA.
- Identidade visual SrKazu.

## Limitações reais

- A qualidade depende do modelo local e normalmente será inferior aos modelos mais avançados do ChatGPT.
- O primeiro carregamento baixa de aproximadamente 1 GB a vários GB, conforme o modelo.
- Chrome ou Edge atualizado em um PC com WebGPU é o ambiente recomendado.
- Celulares podem não ter memória suficiente para carregar o modelo.
- O modelo não acessa internet, contas, Spotify, YouTube, Gmail ou arquivos externos.
- O modelo textual não enxerga imagens. Imagens anexadas fornecem apenas nome, tipo e tamanho.
- A análise FLP valida apenas o cabeçalho básico. O navegador não executa FL Studio nem plugins.
- A senha local protege apenas o histórico naquele navegador. Ela **não torna o endereço público do GitHub Pages privado**.
- Se o repositório for público, qualquer pessoa pode visualizar o código. Conversas e memória local não são enviadas ao repositório.

## Publicar no GitHub Pages

Leia `GITHUB-PAGES-PASSO-A-PASSO.md`.

Resumo:

1. Crie um novo repositório público, por exemplo `srkazu-ai-web`.
2. Envie **todos os arquivos e pastas desta pasta**, sem enviar a pasta externa.
3. Abra `Settings` → `Pages`.
4. Em `Build and deployment`, selecione `Deploy from a branch`.
5. Escolha a branch `main` e a pasta `/(root)`.
6. Salve e aguarde a publicação.

O endereço terá o formato:

```text
https://SEU-USUARIO.github.io/srkazu-ai-web/
```

## Primeiro uso

1. Abra o endereço pelo Chrome ou Edge no PC.
2. Crie uma senha local ou prossiga sem senha.
3. Clique em **Carregar IA**.
4. Comece pelo modelo marcado como equilibrado. Se faltar memória, escolha um modelo leve.
5. Aguarde o download e a compilação. Não feche a aba.
6. Quando aparecer **IA pronta**, envie uma mensagem.

Os pesos ficam no cache do navegador. Limpar os dados do site poderá exigir novo download.

## Testar no computador antes de publicar

Não abra `index.html` diretamente, pois módulos JavaScript e WebGPU precisam de um servidor local.

No Windows, clique duas vezes em:

```text
abrir-local.bat
```

Isso usa o Python para abrir:

```text
http://localhost:8080
```

## Privacidade

As conversas, a memória pessoal e a senha ficam no armazenamento local do navegador. A página baixa a biblioteca WebLLM e os modelos de serviços externos mantidos pelos respectivos projetos.

Não adicione senhas, documentos privados ou chaves de API diretamente nos arquivos do repositório público.

## Atualização do aplicativo

Ao alterar arquivos do site, atualize também a constante `CACHE_NAME` em `sw.js`. Isso força o PWA a abandonar o cache antigo.

## Dependências carregadas por CDN

- `@mlc-ai/web-llm@0.2.84`
- `@tonejs/midi@2.0.28`
- `jszip@3.10.1`

Os modelos disponíveis são lidos dinamicamente da configuração oficial do WebLLM. Cada modelo pode ter sua própria licença.
