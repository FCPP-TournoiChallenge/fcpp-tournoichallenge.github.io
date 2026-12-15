/* © 2026 Oussama Fertini. Tous droits réservés. Utilisation réservée au FC Pays de Palluau (voir LICENSE). */
/* Tournoi FCPP : logique pure (aucun accès à la page ni au stockage).
   Classements, départages, tirage au sort, calendrier des poules, planning, tableau final. */
(function (racine) {
  "use strict";

  /* ---------- Outils ---------- */
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function melanger(t, rnd) { t = t.slice(); rnd = rnd || Math.random; for (var i = t.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var x = t[i]; t[i] = t[j]; t[j] = x; } return t; }
  function lettre(i) { return String.fromCharCode(65 + i); }
  function estJoue(m) { return m.sa !== null && m.sa !== undefined && m.sa !== "" && m.sb !== null && m.sb !== undefined && m.sb !== ""; }

  /* Niveau d'une division : plus petit = plus fort (sert aux chapeaux du tirage). */
  var DIVISIONS = ["National", "Régional 1", "Régional 2", "Régional 3", "Départemental 1", "Départemental 2", "Départemental 3", "Départemental 4", "Départemental 5", "Autre"];
  function niveauDivision(d) { var i = DIVISIONS.indexOf(d); return i < 0 ? DIVISIONS.length : i; }

  /* ---------- Classement d'une poule ---------- */
  var CRITERES = {
    diff: "Différence de buts",
    bp: "Buts marqués",
    bc: "Buts encaissés (le moins)",
    direct: "Confrontation directe",
    victoires: "Nombre de victoires"
  };

  function lignesVides(equipes) {
    var L = {};
    equipes.forEach(function (id) { L[id] = { id: id, j: 0, g: 0, n: 0, p: 0, bp: 0, bc: 0, diff: 0, pts: 0 }; });
    return L;
  }
  function compter(L, matchs, pts) {
    matchs.forEach(function (m) {
      if (!estJoue(m) || !L[m.a] || !L[m.b]) return;
      var a = L[m.a], b = L[m.b], sa = +m.sa, sb = +m.sb;
      a.j++; b.j++; a.bp += sa; a.bc += sb; b.bp += sb; b.bc += sa;
      if (sa > sb) { a.g++; b.p++; a.pts += pts.v; b.pts += pts.d; }
      else if (sa < sb) { b.g++; a.p++; b.pts += pts.v; a.pts += pts.d; }
      else { a.n++; b.n++; a.pts += pts.n; b.pts += pts.n; }
    });
    Object.keys(L).forEach(function (k) { L[k].diff = L[k].bp - L[k].bc; });
    return L;
  }

  /* classement(equipes, matchs de la poule, {v,n,d}, ["diff","bp","direct",...]) -> lignes triées avec rang */
  function classement(equipes, matchs, pts, departage) {
    pts = pts || { v: 3, n: 1, d: 0 };
    departage = departage || ["diff", "bp", "direct"];
    var L = compter(lignesVides(equipes), matchs, pts);
    var lignes = equipes.map(function (id) { return L[id]; });

    function trierGroupe(groupe, crits) {
      if (groupe.length < 2 || !crits.length) {
        return groupe.sort(function (x, y) { return hash(x.id) - hash(y.id); }); // dernier recours : stable
      }
      var c = crits[0], reste = crits.slice(1), val;
      if (c === "direct") {
        var ids = groupe.map(function (g) { return g.id; });
        var entre = matchs.filter(function (m) { return ids.indexOf(m.a) >= 0 && ids.indexOf(m.b) >= 0; });
        var mini = compter(lignesVides(ids), entre, pts);
        val = function (g) { return mini[g.id].pts * 10000 + mini[g.id].diff * 100 + mini[g.id].bp; };
      } else if (c === "bc") {
        val = function (g) { return -g.bc; };
      } else if (c === "victoires") {
        val = function (g) { return g.g; };
      } else {
        val = function (g) { return g[c] || 0; };
      }
      groupe.sort(function (x, y) { return val(y) - val(x); });
      var out = [], i = 0;
      while (i < groupe.length) {
        var j = i; while (j + 1 < groupe.length && val(groupe[j + 1]) === val(groupe[i])) j++;
        out = out.concat(trierGroupe(groupe.slice(i, j + 1), reste));
        i = j + 1;
      }
      return out;
    }

    lignes.sort(function (x, y) { return y.pts - x.pts; });
    var res = [], i = 0;
    while (i < lignes.length) {
      var j = i; while (j + 1 < lignes.length && lignes[j + 1].pts === lignes[i].pts) j++;
      res = res.concat(trierGroupe(lignes.slice(i, j + 1), departage));
      i = j + 1;
    }
    res.forEach(function (l, k) { l.rang = k + 1; });
    return res;
  }

  /* ---------- Tirage au sort ---------- */
  /* equipes : [{id, division}] ; retourne [{nom:"A", equipes:[id...]}] et l'ordre des tirages (pour l'animation) */
  function tirage(equipes, nbPoules, chapeaux, rnd) {
    rnd = rnd || Math.random;
    nbPoules = Math.max(1, Math.min(nbPoules, equipes.length || 1));
    var poules = [];
    for (var p = 0; p < nbPoules; p++) poules.push({ nom: lettre(p), equipes: [] });
    var ordre = [];
    var liste;
    if (chapeaux) {
      var tri = melanger(equipes, rnd).sort(function (x, y) { return niveauDivision(x.division) - niveauDivision(y.division); });
      liste = [];
      for (var c = 0; c < tri.length; c += nbPoules) {
        var pot = melanger(tri.slice(c, c + nbPoules), rnd);
        liste.push(pot);
      }
      liste.forEach(function (pot, numPot) {
        var places = melanger(poules.map(function (x, i) { return i; }), rnd);
        pot.forEach(function (eq, k) {
          var pi = places[k];
          poules[pi].equipes.push(eq.id);
          ordre.push({ equipe: eq.id, poule: poules[pi].nom, chapeau: numPot + 1 });
        });
      });
    } else {
      melanger(equipes, rnd).forEach(function (eq, k) {
        var pi = k % nbPoules;
        poules[pi].equipes.push(eq.id);
        ordre.push({ equipe: eq.id, poule: poules[pi].nom, chapeau: 0 });
      });
    }
    return { poules: poules, ordre: ordre };
  }

  /* ---------- Calendrier d'une poule (méthode du cercle) ---------- */
  function tourner(ids) {
    var t = ids.slice(); if (t.length % 2) t.push(null);
    var n = t.length, tours = [];
    for (var r = 0; r < n - 1; r++) {
      var tour = [];
      for (var i = 0; i < n / 2; i++) {
        var a = t[i], b = t[n - 1 - i];
        if (a !== null && b !== null) tour.push(r % 2 ? [b, a] : [a, b]);
      }
      tours.push(tour);
      t.splice(1, 0, t.pop());
    }
    return tours;
  }

  /* Matchs de poule pour toutes les poules, tours entrelacés */
  function matchsDePoules(poules, nbRencontres) {
    var matchs = [], maxTours = 0, parPoule = {};
    poules.forEach(function (p) {
      var tours = tourner(p.equipes);
      if (nbRencontres === 2) tours = tours.concat(tours.map(function (t) { return t.map(function (x) { return [x[1], x[0]]; }); }));
      parPoule[p.nom] = tours; maxTours = Math.max(maxTours, tours.length);
    });
    for (var r = 0; r < maxTours; r++) {
      poules.forEach(function (p) {
        (parPoule[p.nom][r] || []).forEach(function (x) {
          matchs.push({ id: "P" + p.nom + (r + 1) + "-" + x[0] + "-" + x[1], phase: "poule", poule: p.nom, tour: r + 1, a: x[0], b: x[1], sa: null, sb: null });
        });
      });
    }
    return matchs;
  }

  /* ---------- Planning : terrains et horaires ---------- */
  function minutes(h) { var p = String(h || "09:00").split(":"); return (+p[0]) * 60 + (+p[1] || 0); }
  function heure(m) { m = Math.round(m); var h = Math.floor(m / 60), mm = m % 60; return (h < 10 ? "0" : "") + h + ":" + (mm < 10 ? "0" : "") + mm; }

  /* Place les matchs dans l'ordre donné sur des créneaux ; une équipe ne joue jamais deux fois dans le même créneau
     ni deux créneaux de suite si on peut l'éviter. depart = minutes. Retourne le créneau suivant libre. */
  function planifier(matchs, nbTerrains, debut, duree, pause, nomTerrain) {
    nbTerrains = Math.max(1, nbTerrains);
    var pas = duree + pause, creneau = 0, restants = matchs.slice(), dernier = {};
    var pris = function () { return {}; };
    while (restants.length) {
      var occupees = pris(), places = 0, garder = [];
      // 1er passage : équipes reposées ; 2e passage : complète si besoin
      for (var passe = 0; passe < 2 && places < nbTerrains; passe++) {
        for (var i = 0; i < restants.length && places < nbTerrains; i++) {
          var m = restants[i]; if (!m) continue;
          var ids = [m.a, m.b].filter(function (x) { return x && typeof x === "string"; });
          var libre = ids.every(function (x) { return !occupees[x]; });
          var repose = ids.every(function (x) { return dernier[x] !== creneau - 1; });
          if (libre && (passe === 1 || repose)) {
            m.terrain = (nomTerrain ? nomTerrain(places) : "Terrain " + (places + 1));
            m.heure = heure(debut + creneau * pas);
            m.creneau = creneau;
            ids.forEach(function (x) { occupees[x] = 1; dernier[x] = creneau; });
            places++; restants[i] = null;
          }
        }
      }
      restants = restants.filter(Boolean);
      creneau++;
      if (creneau > 500) break;
    }
    return debut + creneau * pas;
  }

  /* ---------- Phase finale ---------- */
  function puissance2Inf(n) { var p = 1; while (p * 2 <= n) p *= 2; return p; }
  function ordreTableau(n) { // ordre des têtes de série dans un tableau de n (1, n, ...) : 1 et 2 ne se croisent qu'en finale
    var o = [1];
    while (o.length < n) { var m = o.length * 2, s = []; o.forEach(function (x) { s.push(x); s.push(m + 1 - x); }); o = s; }
    return o;
  }
  var NOMS_TOURS = { 2: "Finale", 4: "Demi-finale", 8: "Quart de finale", 16: "Huitième de finale", 32: "Seizième de finale" };

  /* Têtes de série : tous les 1ers, puis tous les 2es... (ordre des poules). Retourne des sources {poule, rang}. */
  function qualifies(nbPoules, parPoule) {
    var t = [];
    for (var r = 1; r <= parPoule; r++) for (var p = 0; p < nbPoules; p++) t.push({ type: "poule", poule: lettre(p), rang: r });
    return t;
  }

  /* Construit les matchs du tableau final à partir des sources qualifiées. */
  function tableauFinal(sources, petiteFinale) {
    var n = puissance2Inf(sources.length);
    if (n < 2) return [];
    sources = sources.slice(0, n);
    var ordre = ordreTableau(n), matchs = [], tour = [], taille = n, num = 1;
    for (var i = 0; i < n; i += 2) {
      tour.push({ id: "F" + taille + "-" + (i / 2 + 1), phase: "finale", nomTour: NOMS_TOURS[taille] || ("Tour de " + taille), taille: taille, ordre: num++,
        srcA: sources[ordre[i] - 1], srcB: sources[ordre[i + 1] - 1], sa: null, sb: null, ta: null, tb: null });
    }
    matchs = matchs.concat(tour);
    var precedent = tour;
    while (precedent.length > 1) {
      taille = precedent.length; var suivant = [];
      for (var k = 0; k < precedent.length; k += 2) {
        suivant.push({ id: "F" + taille + "-" + (k / 2 + 1), phase: "finale", nomTour: NOMS_TOURS[taille] || ("Tour de " + taille), taille: taille, ordre: num++,
          srcA: { type: "match", id: precedent[k].id, res: "V" }, srcB: { type: "match", id: precedent[k + 1].id, res: "V" }, sa: null, sb: null, ta: null, tb: null });
      }
      if (precedent.length === 2 && petiteFinale) { // precedent = les demi-finales : leurs perdants jouent la 3e place
        matchs.push({ id: "F3-1", phase: "finale", nomTour: "Match pour la 3e place", taille: 3, ordre: 999,
          srcA: { type: "match", id: precedent[0].id, res: "P" }, srcB: { type: "match", id: precedent[1].id, res: "P" }, sa: null, sb: null, ta: null, tb: null });
      }
      matchs = matchs.concat(suivant);
      precedent = suivant;
    }
    return matchs;
  }

  /* Vainqueur / perdant d'un match (tirs au but si égalité) ; null si pas encore décidé. */
  function issue(m, a, b) {
    if (!estJoue(m) || !a || !b) return null;
    var sa = +m.sa, sb = +m.sb;
    if (sa === sb) {
      if (m.ta === null || m.ta === undefined || m.ta === "" || m.tb === null || m.tb === undefined || m.tb === "" || +m.ta === +m.tb) return null;
      sa = +m.ta; sb = +m.tb;
    }
    return sa > sb ? { V: a, P: b } : { V: b, P: a };
  }

  /* Résout les équipes de chaque match du tableau. classements = {A:[lignes], ...} ; pouleFinie = {A:true...} */
  function resoudreTableau(matchsFinale, classements, pouleFinie) {
    var parId = {}, equipes = {};
    matchsFinale.forEach(function (m) { parId[m.id] = m; });
    function src(s) {
      if (!s) return null;
      if (s.type === "poule") {
        if (pouleFinie && !pouleFinie[s.poule]) return null;
        var c = classements[s.poule]; return c && c[s.rang - 1] ? c[s.rang - 1].id : null;
      }
      var m = parId[s.id]; if (!m) return null;
      var r = resoudre(m); var is = issue(m, r.a, r.b); return is ? is[s.res] : null;
    }
    function resoudre(m) {
      if (equipes[m.id]) return equipes[m.id];
      var r = { a: src(m.srcA), b: src(m.srcB) }; equipes[m.id] = r; return r;
    }
    matchsFinale.forEach(function (m) { var r = resoudre(m); m.a = r.a; m.b = r.b; });
    return matchsFinale;
  }

  function libelleSource(s) {
    if (!s) return "?";
    if (s.type === "poule") return s.rang + (s.rang === 1 ? "er" : "e") + " poule " + s.poule;
    return (s.res === "V" ? "Vainqueur " : "Perdant ") + s.id.replace(/^F(\d+)-(\d+)$/, function (x, t, k) { return (NOMS_TOURS[+t] || "tour") + " " + k; });
  }

  racine.Logique = {
    DIVISIONS: DIVISIONS, CRITERES: CRITERES, niveauDivision: niveauDivision, estJoue: estJoue,
    classement: classement, tirage: tirage, tourner: tourner, matchsDePoules: matchsDePoules,
    planifier: planifier, minutes: minutes, heure: heure, qualifies: qualifies, tableauFinal: tableauFinal,
    resoudreTableau: resoudreTableau, issue: issue, libelleSource: libelleSource, puissance2Inf: puissance2Inf,
    melanger: melanger, lettre: lettre, hash: hash
  };
})(typeof window !== "undefined" ? window : this);
