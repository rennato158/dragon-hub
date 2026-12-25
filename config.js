/* Configuração do DRAGON HUB.
   FIREBASE: Console do Firebase > Configurações do projeto > Seus apps > Config (cole o objeto inteiro).
   BOOTSTRAP: e-mail do primeiro administrador (o mesmo que está em firestore.rules).
   DRIVE_CLIENT / DRIVE_FOLDER: opcionais, só para ligar os vídeos do Google Drive e baixar cortes
   (ID do cliente OAuth "Aplicativo da Web" do Google Cloud e ID da pasta do Drive com os vídeos). */
window.DRAGON_HUB_CONFIG = {
  FIREBASE: {
    apiKey: "AIzaSyCrcIv8R-Y9QXwRbWNzTq5HlcgyBzLI9Y8",
    authDomain: "dragon-hub-20fa0.firebaseapp.com",
    projectId: "dragon-hub-20fa0",
    appId: "1:757840120419:web:637530b6f2fece6e5a8656",
  },
  BOOTSTRAP: "rennato158@gmail.com",
  DRIVE_CLIENT: "",
  DRIVE_FOLDER: "",
};
