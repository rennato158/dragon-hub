/* Configuração do DRAGON HUB.
   FIREBASE: Console do Firebase > Configurações do projeto > Seus apps > Config (cole o objeto inteiro).
   BOOTSTRAP: e-mail do primeiro administrador (o mesmo que está em firestore.rules).
   DRIVE_CLIENT / DRIVE_FOLDER: opcionais, só para ligar os vídeos do Google Drive e baixar cortes
   (ID do cliente OAuth "Aplicativo da Web" do Google Cloud e ID da pasta do Drive com os vídeos). */
window.DRAGON_HUB_CONFIG = {
  FIREBASE: {
    apiKey: "",
    authDomain: "",
    projectId: "",
    appId: "",
  },
  BOOTSTRAP: "rennato158@gmail.com",
  DRIVE_CLIENT: "",
  DRIVE_FOLDER: "",
};
