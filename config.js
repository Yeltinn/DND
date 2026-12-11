// =====================================================================
//  The Four Nations: your group's settings
//
//  This is the only file you edit. Every page reads its settings from
//  here, so when a newer version of the pages comes along you replace
//  the .html files and keep this one exactly as it is.
//
//  Keep the quotes and commas just as they are. Only change the text
//  inside the quotes.
// =====================================================================

window.FN_CONFIG = {

  // 1. Firebase: Firebase console → ⚙ Project settings → Your apps →
  //    "SDK setup and configuration" → Config. Copy each value across.
  firebaseConfig: {
    apiKey: "AIzaSyC2R8YNRj8uquc1tQrXAn61jS7RguuCs8I",
    authDomain: "dungeons-and-dragons-calendar.firebaseapp.com",
    projectId: "dungeons-and-dragons-calendar",
    storageBucket: "dungeons-and-dragons-calendar.firebasestorage.app",
    messagingSenderId: "40367480079",
    appId: "1:40367480079:web:a24a908a439219ffa5727a"
  },

  // 2. The party: everyone who plays, spelled the way they should appear.
  //    Each name once. Not "DM" (that's kept for the DM), and no slashes.
  ROSTER: ["Ren", "Altaan", "Juzou", "Yanchu", "Me Homaa"],

  // 3. Google Calendar sync (optional). Leave as "PASTE_ME" to skip it.
  //    Ends in .apps.googleusercontent.com (README, Part 3).
  GOOGLE_CLIENT_ID: "96734225390-diksniiead0sajo2sa7rfshorbpgb9gp.apps.googleusercontent.com",

  // 4. One shared calendar every DM syncs to (optional). Usually ends in
  //    @group.calendar.google.com (README, Part 3).
  SHARED_CALENDAR_ID: "459591e625e806366386649d9078bd558b8adb92765909bbbae64b8ba48ecc7b@group.calendar.google.com"

};
