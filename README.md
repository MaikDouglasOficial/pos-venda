# Pós-Venda Fácil

Aplicativo estático de pós-venda pelo WhatsApp para a **LOJAS NOSSO LAR PARAÍSO**. Funciona direto no navegador, sem servidor, e pode ser publicado no GitHub Pages.

Versão publicada: [https://maikdouglasoficial.github.io/pos-venda/](https://maikdouglasoficial.github.io/pos-venda/)

## Como usar no GitHub Pages

1. No repositório, abra **Settings → Pages**.
2. Em **Build and deployment**, escolha **Deploy from a branch**.
3. Branch: `main` · pasta: `/ (root)`.
4. Abra `https://maikdouglasoficial.github.io/pos-venda/`.

Os arquivos usam caminhos relativos (`./styles.css`, `./script.js`, `./manifest.json`), então o app também abre em `http://localhost:8080/` se você servir a pasta localmente.

Os dados ficam no `localStorage` deste aparelho. Use **Ajustes → Exportar JSON** para guardar um backup.

## Como testar localmente

Na pasta do projeto:

```bash
python3 -m http.server 8080
```

Depois acesse `http://localhost:8080/`.

Para simular o subcaminho do GitHub Pages:

```bash
mkdir -p /tmp/pages-root
ln -sfn "$(pwd)" /tmp/pages-root/pos-venda
python3 -m http.server 8081 --directory /tmp/pages-root
```

Acesse `http://localhost:8081/pos-venda/`.

## O que o app faz

- Abre direto na tela **Para hoje**, sem login.
- Fila do dia: vendas de ontem, crediário terminando, próximo contato vencido ou de hoje, e clientes com 1 ano ou mais.
- Envio e cópia de mensagens com modelos editáveis (`{nome}` e `{produto}`).
- Cadastro, edição e exclusão de clientes e de envios.
- Status de acompanhamento: Enviado, Respondeu, Comprou de novo, Sem retorno.
- Anotações e data de próximo contato.
- Backup em JSON, importação e exportação CSV.
- Datas no fuso do aparelho, máscara de WhatsApp e sugestão de produtos já usados.

## Servidor opcional (Docker / Coolify)

Os arquivos `app-server.js`, `Dockerfile` e `api/` continuam no repositório para quem ainda quiser subir o backend antigo. O GitHub Pages ignora esse servidor e entrega só os arquivos estáticos. O app atual **não chama** `/api/login`, `/api/register`, `/api/verify` nem `/api/history`.

Se ainda usar o Node:

```bash
npm install
npm start
```

A página inicial do servidor agora é `index.html`.

## Observações

- O envio abre o WhatsApp Web ou o aplicativo instalado.
- O histórico fica no navegador usado. Trocar de celular ou limpar os dados apaga a carteira, a menos que exista um backup JSON.
- No celular, use **Adicionar à tela inicial** para abrir como aplicativo.
