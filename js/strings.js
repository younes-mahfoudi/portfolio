// Every word drawn in 3D or written on a button, in both languages.
// The rest of the copy lives in the pages themselves: index.html (French) and en/index.html (English).
const STRINGS = {
  en: {
    modeText: '<span class="long">Text version</span><span class="short">Text</span>', mode3d: '<span class="long">3D version</span><span class="short">3D</span>',
    moods: ["Bloom", "Stained glass", "Neon", "Breathing"],
    noFilm: "No film", filmsToTry: "Eight films to try", takePhoto: "Take a photo",
    days: ["Thursday 24", "Friday 25", "Saturday 26", "Sunday 27", "Monday 28", "Tuesday 29", "Wednesday 30"], to: "to", meters: (cm) => String(cm / 100),
    voiceNote: "Fictional profile, synthetic voice", playVoice: "Play the voice", stopVoice: "Stop the voice",
    faceWaiting: "Waiting for you to listen", faceComing: "The face is coming out", faceImaginary: "An imaginary face",
    riders: ["Alone", "Two sharing", "Three sharing"], price: (euros) => `€${euros}`, perPerson: "per person", addRider: "Add a passenger", emptyCar: "Empty the car",
    // The departures board has 22 columns; the status takes the last 6
    boarded: "ABOARD", waiting: "QUEUED",
    board: (status, price) => [`10:05 LISBON    ${status(0)}`, `10:20 MARRAKECH ${status(1)}`, `10:35 ROME      ${status(2)}`, `PRICE PER PERSON   €${price}`],
    agents: ["Analysis", "Code", "Review"], mcpServer: "MCP server", lineRunning: "The line is running", bugsFixed: (n) => `${n} ${n > 1 ? "bugs" : "bug"} fixed`,
    columns: ["To do", "In progress", "Shipped"], goodbye: "SEE YOU SOON",
    lightsOn: "The house lights are on", lightsOff: "The house lights are off", turnOn: "Turn the lights on", turnOff: "Turn the lights off",
  },
  fr: {
    modeText: '<span class="long">Version texte</span><span class="short">Texte</span>', mode3d: '<span class="long">Version 3D</span><span class="short">3D</span>',
    moods: ["Éclosion", "Vitrail", "Néon", "Respiration"],
    noFilm: "Sans pellicule", filmsToTry: "Huit pellicules à essayer", takePhoto: "Photographier",
    days: ["Jeudi 24", "Vendredi 25", "Samedi 26", "Dimanche 27", "Lundi 28", "Mardi 29", "Mercredi 30"], to: "à", meters: (cm) => String(cm / 100).replace(".", ","),
    voiceNote: "Profil fictif, voix synthétique", playVoice: "Écouter la voix", stopVoice: "Arrêter la voix",
    faceWaiting: "Il attend votre écoute", faceComing: "Le visage sort du mur", faceImaginary: "Visage imaginaire",
    riders: ["Seul", "À deux", "À trois"], price: (euros) => `${euros} €`, perPerson: "par personne", addRider: "Ajouter un passager", emptyCar: "Vider la voiture",
    boarded: "À BORD", waiting: "ATTEND",
    board: (status, price) => [`10:05 LISBONNE  ${status(0)}`, `10:20 MARRAKECH ${status(1)}`, `10:35 ROME      ${status(2)}`, `PRIX PAR PERSONNE  ${price}€`],
    agents: ["Analyse", "Code", "Relecture"], mcpServer: "Serveur MCP", lineRunning: "La chaîne tourne", bugsFixed: (n) => `${n} ${n > 1 ? "bugs corrigés" : "bug corrigé"}`,
    columns: ["À faire", "En cours", "Livré"], goodbye: "À BIENTÔT",
    lightsOn: "La maison est allumée", lightsOff: "La maison est éteinte", turnOn: "Allumer la maison", turnOff: "Éteindre la maison",
  },
};
export const lang = document.documentElement.lang === "fr" ? "fr" : "en";
export const text = STRINGS[lang];
