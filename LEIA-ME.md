# Horas no Exordion – passo a passo

1. **Twitch**: entre em https://dev.twitch.tv/console, faça login, clique em "Register Your Application".
   Nome qualquer, URL de redirecionamento `http://localhost`, categoria "Website Integration".
   Depois copie o **Client ID** e gere um **Client Secret**.
2. **GitHub**: crie um repositório (pode ser público) e envie todos estes arquivos, incluindo a pasta `.github`.
3. No repositório: *Settings > Secrets and variables > Actions > New repository secret*.
   Crie `TWITCH_CLIENT_ID` e `TWITCH_CLIENT_SECRET` com os valores do passo 1.
4. *Settings > Pages*: em "Branch" escolha `main` e a pasta `/ (root)`. O site fica em `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.
5. Aba *Actions > Atualizar VODs > Run workflow* para a primeira atualização. Depois disso roda sozinho a cada 30 minutos.

Observações
- Só entram VODs cujo título contém "exordion" (em qualquer combinação de maiúsculas e minúsculas).
- Cada VOD conta no dia em que a live começou (horário de Brasília), mesmo que passe da meia-noite.
- Para mudar a palavra do filtro, edite `PALAVRA` em `scripts/fetch-vods.mjs`.
- O Client Secret nunca vai dentro dos arquivos: fica só nos Secrets do GitHub.
