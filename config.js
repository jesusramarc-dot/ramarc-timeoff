/* Ramarc Time Off - settings. Fill these in during setup (see the setup guide). */
var RAMARC_CONFIG = {
  // Apps Script web app URL (Deploy > Manage deployments > Web app URL, ends in /exec)
  API_URL: 'PASTE_APPS_SCRIPT_URL_HERE',

  // Firebase > Project settings > General > Your apps > Web app > SDK setup and configuration ("Config")
  FIREBASE: {
    apiKey: 'PASTE',
    authDomain: 'PASTE.firebaseapp.com',
    projectId: 'PASTE',
    storageBucket: 'PASTE.appspot.com',
    messagingSenderId: 'PASTE',
    appId: 'PASTE'
  },

  // Firebase > Project settings > Cloud Messaging > Web Push certificates > Key pair
  VAPID_KEY: 'PASTE',

  COMPANY: 'Ramarc Foods',
  APP_NAME: 'Ramarc Time Off'
};
