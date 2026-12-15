/* © 2026 Oussama Fertini. Tous droits réservés. Utilisation réservée au FC Pays de Palluau (voir LICENSE). */
/* Tournoi FCPP : listes fixes et stockage. */
(function (racine) {
  "use strict";

  var DEPARTEMENTS = [["01","Ain"],["02","Aisne"],["03","Allier"],["04","Alpes-de-Haute-Provence"],["05","Hautes-Alpes"],["06","Alpes-Maritimes"],["07","Ardèche"],["08","Ardennes"],["09","Ariège"],["10","Aube"],["11","Aude"],["12","Aveyron"],["13","Bouches-du-Rhône"],["14","Calvados"],["15","Cantal"],["16","Charente"],["17","Charente-Maritime"],["18","Cher"],["19","Corrèze"],["2A","Corse-du-Sud"],["2B","Haute-Corse"],["21","Côte-d'Or"],["22","Côtes-d'Armor"],["23","Creuse"],["24","Dordogne"],["25","Doubs"],["26","Drôme"],["27","Eure"],["28","Eure-et-Loir"],["29","Finistère"],["30","Gard"],["31","Haute-Garonne"],["32","Gers"],["33","Gironde"],["34","Hérault"],["35","Ille-et-Vilaine"],["36","Indre"],["37","Indre-et-Loire"],["38","Isère"],["39","Jura"],["40","Landes"],["41","Loir-et-Cher"],["42","Loire"],["43","Haute-Loire"],["44","Loire-Atlantique"],["45","Loiret"],["46","Lot"],["47","Lot-et-Garonne"],["48","Lozère"],["49","Maine-et-Loire"],["50","Manche"],["51","Marne"],["52","Haute-Marne"],["53","Mayenne"],["54","Meurthe-et-Moselle"],["55","Meuse"],["56","Morbihan"],["57","Moselle"],["58","Nièvre"],["59","Nord"],["60","Oise"],["61","Orne"],["62","Pas-de-Calais"],["63","Puy-de-Dôme"],["64","Pyrénées-Atlantiques"],["65","Hautes-Pyrénées"],["66","Pyrénées-Orientales"],["67","Bas-Rhin"],["68","Haut-Rhin"],["69","Rhône"],["70","Haute-Saône"],["71","Saône-et-Loire"],["72","Sarthe"],["73","Savoie"],["74","Haute-Savoie"],["75","Paris"],["76","Seine-Maritime"],["77","Seine-et-Marne"],["78","Yvelines"],["79","Deux-Sèvres"],["80","Somme"],["81","Tarn"],["82","Tarn-et-Garonne"],["83","Var"],["84","Vaucluse"],["85","Vendée"],["86","Vienne"],["87","Haute-Vienne"],["88","Vosges"],["89","Yonne"],["90","Territoire de Belfort"],["91","Essonne"],["92","Hauts-de-Seine"],["93","Seine-Saint-Denis"],["94","Val-de-Marne"],["95","Val-d'Oise"],["971","Guadeloupe"],["972","Martinique"],["973","Guyane"],["974","La Réunion"],["976","Mayotte"]];

  var CATEGORIES = ["U7", "U9", "U11", "U13", "U15", "U17", "U18", "Séniors", "Vétérans", "Féminines U13", "Féminines U15", "Féminines séniors", "Loisirs"];

  /* Réglages par défaut d'un tournoi (les 6 questions du bureau deviennent des réglages). */
  function tournoiParDefaut(categorie) {
    return {
      id: "t" + Date.now().toString(36) + Math.floor(Math.random() * 1000),
      nom: "FCPP Tournoi Challenge " + (categorie || "U11"), categorie: categorie || "U11", date: "", lieu: "Stade de Palluau",
      anneesNaissance: "", inscriptionsOuvertes: true, dateLimite: "", description: "",
      maxEquipes: 16, maxParClub: 1, minJoueurs: 7, maxJoueurs: 12, licenceObligatoire: true,
      nbPoules: 4, qualifiesParPoule: 2, rencontres: 1, phaseFinale: true, petiteFinale: true, chapeaux: true,
      points: { v: 3, n: 1, d: 0 }, departage: ["diff", "bp", "direct", "bc"],
      planning: true, nbTerrains: 4, nomsTerrains: "", heureDebut: "09:30", dureeMatch: 12, pause: 3, pauseAvantFinales: 15,
      frais: 0, paiement: "sur place", lienPaiement: "", infosPaiement: "",
      poules: [], matchs: [], tirageOrdre: []
    };
  }

  function etatVide() {
    return { version: 1, organisateur: { nom: "FC Pays de Palluau", sigle: "FCPP", logo: "assets/logo.png", evenement: "FCPP Tournoi Challenge", contact: "", motDePasse: "fcpp2027" },
      tournois: [], equipes: [] };
  }

  /* ---------- Stockage ----------
     Démo : le navigateur (localStorage). Version réelle : même interface branchée sur la base partagée
     (voir README) ; le reste du site ne change pas. */
  var CLE = "tournoi-fcpp-v2";
  var Stockage = {
    mode: "local",
    charger: function () {
      try { var s = localStorage.getItem(CLE); if (s) return JSON.parse(s); } catch (e) {}
      return etatVide();
    },
    enregistrer: function (etat) {
      try { localStorage.setItem(CLE, JSON.stringify(etat)); return true; }
      catch (e) { return false; }
    },
    effacer: function () { try { localStorage.removeItem(CLE); } catch (e) {} }
  };

  /* ---------- Données d'exemple (clubs et joueurs inventés) ---------- */
  var CLUBS_EX = ["AS des Marais", "FC du Bocage", "ES du Littoral", "US de la Vallée", "Stade des Dunes", "AJ des Collines", "FC des Trois Ponts", "Olympique du Lac",
    "AS de la Forêt", "US du Moulin", "Entente des Prés", "FC de l'Estuaire", "SC des Rochers", "AS du Pont-Neuf", "Étoile des Landes", "FC des Vignes", "US des Salines", "AS des Iles"];
  var COMMUNES_EX = ["Saint-Exemple", "Bourg-Démo", "Port-Essai", "Villeneuve-Test", "Les Prés-Fictifs", "La Commune-Modèle"];
  var PRENOMS = ["Lucas", "Hugo", "Léo", "Gabriel", "Arthur", "Louis", "Jules", "Adam", "Nathan", "Tom", "Paul", "Noah", "Sacha", "Mathis", "Ethan", "Timéo", "Liam", "Rayan", "Nolan", "Maël"];
  var NOMS = ["Martin", "Bernard", "Petit", "Durand", "Leroy", "Moreau", "Simon", "Laurent", "Michel", "Garcia", "Roux", "Fournier", "Girard", "Morel", "Mercier", "Blanc"];
  var COULEURS = ["#e4572e", "#17bebb", "#2e86ab", "#76b041", "#f4a259", "#8f2d56", "#3d348b", "#d1495b", "#00798c", "#edae49", "#5f0f40", "#0b6e4f"];

  function logoInitiales(nom, coul) {
    var c = document.createElement("canvas"); c.width = c.height = 120; var x = c.getContext("2d");
    x.fillStyle = coul; x.beginPath(); x.moveTo(60, 4); x.lineTo(112, 22); x.lineTo(104, 84); x.lineTo(60, 116); x.lineTo(16, 84); x.lineTo(8, 22); x.closePath(); x.fill();
    x.strokeStyle = "rgba(255,255,255,.85)"; x.lineWidth = 5; x.stroke();
    var ini = nom.replace(/^(AS|FC|ES|US|SC|AJ)\s+/, "").split(/[\s'-]+/).filter(function (w) { return w.length > 2; }).slice(-2).map(function (w) { return w[0]; }).join("").toUpperCase();
    x.fillStyle = "#fff"; x.font = "bold 40px Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(ini || "?", 60, 60);
    return c.toDataURL("image/png");
  }

  function exemple() {
    var e = etatVide(), divs = racine.Logique.DIVISIONS.slice(1, 9);
    [["U11", "2016 - 2017", 14], ["U13", "2014 - 2015", 12], ["U15", "2012 - 2013", 10]].forEach(function (c, ti) {
      var t = tournoiParDefaut(c[0]); t.id = "t" + c[0].toLowerCase(); t.nom = "FCPP Tournoi Challenge " + c[0]; t.anneesNaissance = c[1];
      t.date = "2027-06-0" + (5 + (ti === 2 ? 1 : 0)); t.description = "FCPP Tournoi Challenge " + c[0] + ", organisé par le FC Pays de Palluau.";
      if (ti === 2) { t.nbPoules = 2; t.qualifiesParPoule = 2; }
      e.tournois.push(t);
      for (var k = 0; k < c[2]; k++) {
        var nom = CLUBS_EX[(k + ti * 3) % CLUBS_EX.length], joueurs = [];
        for (var j = 0; j < 9; j++) joueurs.push({ prenom: PRENOMS[(k * 3 + j) % PRENOMS.length], nom: NOMS[(k + j * 5) % NOMS.length], licence: String(2500000000 + k * 100 + j), annee: c[1].slice(0, 4) });
        e.equipes.push({ id: "e" + c[0] + "-" + k, tournoi: t.id, club: nom, logo: logoInitiales(nom, COULEURS[k % COULEURS.length]),
          departement: "85", commune: COMMUNES_EX[k % COMMUNES_EX.length], division: divs[k % divs.length],
          responsable: { nom: "Responsable " + (k + 1), tel: "06 00 00 00 " + (k < 10 ? "0" : "") + k, email: "contact" + k + "@exemple.fr" },
          joueurs: joueurs, statut: k < c[2] - 2 ? "acceptee" : "attente", date: new Date(2027, 2, 1 + k).toISOString(), message: "" });
      }
    });
    return e;
  }

  racine.Donnees = { DEPARTEMENTS: DEPARTEMENTS, CATEGORIES: CATEGORIES, tournoiParDefaut: tournoiParDefaut, etatVide: etatVide,
    Stockage: Stockage, exemple: exemple, logoInitiales: logoInitiales };
})(window);
