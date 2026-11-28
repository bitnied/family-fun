# Publicar no GitHub + GitHub Pages

O repositório já está inicializado com um commit pronto. Falta só criar o repo remoto e dar push.

## 1. Criar o repositório

Vá em **https://github.com/new** e crie:

- **Repository name:** `multiplayer-games`
- **Visibility:** **Public** — o GitHub Pages só é gratuito em repositório público. (Se você tiver GitHub Pro, pode ser privado.)
- **NÃO** marque "Add a README", "Add .gitignore" nem "Choose a license" — o repo local já tem tudo e essas opções criam conflito no primeiro push.

## 2. Dar push

No Terminal do Mac:

```bash
cd ~/Library/Mobile\ Documents/com~apple~CloudDocs/Projetos/Multiplayer\ Games

# confira que o commit está lá
git log --oneline

# aponte para o seu repo (troque SEU_USUARIO)
git remote add origin https://github.com/SEU_USUARIO/multiplayer-games.git
git push -u origin main
```

Se o Git pedir senha, **não é a senha da conta** — o GitHub exige um token:
1. Vá em https://github.com/settings/tokens → *Generate new token (classic)*
2. Marque o escopo **`repo`**
3. Gere, copie, e cole no lugar da senha quando o Git pedir

(Ou instale o GitHub CLI: `brew install gh && gh auth login` — aí o push funciona sem token na mão.)

## 3. Ativar o GitHub Pages

No repositório: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

O workflow `.github/workflows/pages.yml` já está no repo. Ele valida o `games.json`, regera o `index.html` e publica. O primeiro deploy leva 1–2 minutos; acompanhe na aba **Actions**.

**Seu site:** `https://SEU_USUARIO.github.io/multiplayer-games/`

## 4. Ajustar o link no README

Edite a linha `➡️ Site:` no `README.md` com a URL real e faça mais um push.

## Cuidado: iCloud + Git

Esta pasta está dentro do iCloud Drive. Funciona, mas vale saber:

- O iCloud pode "descarregar" arquivos pouco usados (viram *placeholders*). Se o Git reclamar de arquivo faltando, force o download com `brew install --cask cyberduck` … ou mais simples: **Finder → clique direito na pasta → Baixar Agora**.
- Nunca abra a mesma pasta em duas máquinas ao mesmo tempo enquanto roda `git` — dá conflito de sincronização no `.git/index`.
- Se isso incomodar, mova o projeto para fora do iCloud (`~/Projetos/multiplayer-games`) — o GitHub já é o seu backup.

## Depois do push

Atualizar o site vira:

```bash
python3 scripts/render.py
git add -A && git commit -m "catálogo: <o que mudou>" && git push
```

O Pages atualiza sozinho.
