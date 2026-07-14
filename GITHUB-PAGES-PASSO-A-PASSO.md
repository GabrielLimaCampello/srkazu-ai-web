# Publicar o SrKazu AI gratuitamente no GitHub Pages

## Recomendação importante

Crie um **novo repositório** para esta versão, em vez de usar o antigo projeto Node.js.

Nome sugerido:

```text
srkazu-ai-web
```

A versão WebGPU não usa `server.js`, `package.json`, Docker, Render ou variáveis `.env`.

## 1. Criar o repositório

1. No GitHub, clique em `New repository`.
2. Em `Repository name`, digite `srkazu-ai-web`.
3. Escolha `Public`.
4. Não marque opções para criar README, licença ou `.gitignore`.
5. Clique em `Create repository`.

Na conta gratuita mostrada anteriormente, o repositório precisa ser público para habilitar o GitHub Pages.

## 2. Enviar os arquivos

1. Abra o ZIP desta edição e extraia a pasta.
2. Dentro do novo repositório, clique em `uploading an existing file` ou `Add file` → `Upload files`.
3. Arraste **o conteúdo da pasta**, incluindo:

```text
assets/
icons/
.nojekyll
.gitignore
index.html
styles.css
app.js
webllm-worker.js
sw.js
manifest.webmanifest
README.md
GITHUB-PAGES-PASSO-A-PASSO.md
abrir-local.bat
LICENSE.txt
```

4. Confirme que `index.html` aparece na raiz do repositório, e não dentro de outra pasta.
5. Clique em `Commit changes`.

## 3. Ativar o GitHub Pages

1. Abra `Settings` no repositório.
2. No menu lateral, clique em `Pages`.
3. Em `Build and deployment`, em `Source`, escolha `Deploy from a branch`.
4. Em `Branch`, escolha `main`.
5. Na pasta, escolha `/(root)`.
6. Clique em `Save`.

Aguarde alguns minutos. O GitHub mostrará o endereço publicado.

Formato esperado:

```text
https://GabrielLimaCampello.github.io/srkazu-ai-web/
```

## 4. Abrir e carregar a IA

1. Abra o endereço no Chrome ou Edge atualizado.
2. Crie uma senha local opcional.
3. Clique em `Carregar IA`.
4. Selecione um modelo.
5. Aguarde até aparecer `IA pronta`.

O primeiro download é grande. Depois, o navegador tenta reutilizar o modelo armazenado em cache.

## 5. Instalar como aplicativo

### No PC

Use o ícone de instalação na barra de endereço do Chrome ou Edge, ou o botão `Instalar aplicativo` no menu lateral quando ele aparecer.

### No iPhone

Abra no Safari, toque em `Compartilhar` e escolha `Adicionar à Tela de Início`.

A instalação no iPhone não garante que o modelo local consiga carregar; a memória do aparelho e o suporte do navegador podem ser insuficientes. O PC é o ambiente principal.

## Solução de problemas

### A página mostra 404

- Confirme que `index.html` está na raiz.
- Confirme que Pages usa `main` e `/(root)`.
- Aguarde alguns minutos e atualize.

### WebGPU não disponível

- Use Chrome ou Edge atualizado.
- Ative aceleração de hardware nas configurações do navegador.
- Atualize o driver da placa de vídeo.
- Evite abrir dentro do navegador embutido de outros aplicativos.

### O modelo fecha ou dá erro de memória

- Escolha um modelo leve.
- Feche jogos e abas pesadas.
- Reinicie o navegador.
- Evite anexos muito grandes.

### O site continua mostrando uma versão antiga

1. Altere `CACHE_NAME` em `sw.js`.
2. Envie a alteração ao GitHub.
3. No navegador, limpe os dados do site ou desinstale e instale novamente o PWA.

### Esqueci a senha local

A senha não é recuperável. Limpe os dados do site no navegador. Isso também apaga o histórico local e pode remover o modelo em cache.
