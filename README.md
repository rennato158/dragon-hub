# DRAGON HUB

Centro de Inteligência Atlético Clube Goianiense: player de vídeo + lances do XML de tagueamento
(Sportscode/Nacsport), individuais por atleta, playlists, conversas, avisos, usuários e grupos.
Mesmas funções do Dimas HUB, com a identidade do DRAGON (preto, branco e vermelho).

- `index.html` — o app inteiro.
- `config.js` — dados do projeto Firebase, e-mail do primeiro administrador e (opcional) Google Drive.
- `firestore.rules` — regras de acesso do Firestore (publicar no Console do Firebase).
- `adversarios.js` / `adversarios.css` — aba **Adversários** (competições, equipes, elencos e fichas dos atletas adversários),
  incorporada do app DRAGON Adversários. Os dados ficam na coleção `adversarios` do Firestore.
- `assets/modelo-adversarios.xlsx` — planilha padrão para importar equipes e atletas na aba Adversários
  (Adversários > Importar planilha).
- `assets/jspdf.umd.min.js`, `assets/relatorio-fundo.jpg`, `assets/saira-condensed-800.ttf` — biblioteca (jsPDF, licença MIT),
  fundo e fonte do PDF da provável escalação (Adversários > equipe > Provável escalação).
- `glossario.js` — glossário que mostra em português os descritores das XML (Wyscout). Correções da comissão
  ficam em `settings/glossario` no Firestore.
- `assets/` — ícones, logotipos, capa padrão e o recorte de MP4 (`cut.js`).

Dados e imagens (fotos, escudos, capas) ficam no Firestore; o login é pelo Firebase Authentication
(Google e e-mail/senha).

## Ligar o Firebase

1. Crie um projeto no Console do Firebase e adicione um app da Web.
2. Authentication > Método de login: ative **Google** e **E-mail/senha**.
   Em Configurações > Domínios autorizados, inclua `rennato158.github.io`.
3. Firestore Database: crie o banco e cole o conteúdo de `firestore.rules` em Regras.
4. Cole a configuração do app em `config.js` (campo `FIREBASE`).
5. Entre com o e-mail de `BOOTSTRAP`: o primeiro acesso cria o cadastro de administrador.

Publicado via GitHub Pages.
