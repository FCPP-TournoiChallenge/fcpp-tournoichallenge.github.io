/* © 2026 Oussama Fertini. Tous droits réservés. Utilisation réservée au FC Pays de Palluau (voir LICENSE). */
/* Tournoi FCPP : synchronisation avec Supabase.
   Le site garde l'état en mémoire (S) ; après chaque modification, synchroniser(S) envoie seulement
   ce qui a changé, au plus juste : un score = un match (fonction saisir_match), une inscription = fonction inscrire. */
(function (racine) {
  "use strict";
  var cfg = racine.CONFIG_SUPABASE || {};
  var lib = racine.supabase;
  var actif = !!(cfg.url && cfg.cle && lib && lib.createClient);
  var sb = actif ? lib.createClient(cfg.url, cfg.cle) : null;
  var instant = { reglages: "", tournois: {}, versions: {}, pub: {}, prive: {} };
  var organisateur = false, admin = false, utilisateur = null;
  var DOMAINE = "fcpp.invalid"; // comptes créés par identifiant : identifiant@fcpp.invalid (voir supabase/functions/organisateurs)
  var CHAMPS_SCORE = ["sa", "sb", "ta", "tb", "buts", "cartons"];

  function err(r) { if (r && r.error) throw new Error(r.error.message || String(r.error)); return r ? r.data : null; }
  /* Les équipes de la phase finale sont recalculées à l'affichage : on ne les stocke pas. */
  function propre(t) { return JSON.parse(JSON.stringify(t, function (k, v) { return v; }), function (k, v) { if (v && v.phase === "finale") { delete v.a; delete v.b; } return v; }); }
  function jTournoi(t) { return JSON.stringify(propre(t)); }
  function partiePub(e) { return { id: e.id, tournoi_id: e.tournoi, club: e.club, logo: e.logo || null, departement: e.departement, commune: e.commune, division: e.division, statut: e.statut }; }
  function partiePrive(e) { return { id: e.id, responsable: e.responsable || {}, joueurs: e.joueurs || [], message: e.message || null }; }
  function reglagesPublics(o) { return { nom: o.nom, evenement: o.evenement, sigle: o.sigle, logo: o.logo, contact: o.contact || "" }; }

  async function estOrganisateur() {
    var s = await sb.auth.getSession(); utilisateur = s && s.data && s.data.session ? s.data.session.user : null;
    if (!utilisateur) { organisateur = false; admin = false; return false; }
    var r = await sb.from("organisateurs").select("user_id, role").eq("user_id", utilisateur.id).maybeSingle();
    organisateur = !r.error && !!r.data; admin = organisateur && r.data.role === "admin"; return organisateur;
  }

  async function charger() {
    await estOrganisateur();
    var rg = err(await sb.from("reglages").select("*"));
    var tr = err(await sb.from("tournois").select("*"));
    var eq = err(await sb.from("equipes").select("*"));
    var pv = organisateur ? err(await sb.from("equipes_prive").select("*")) : [];
    var prive = {}; (pv || []).forEach(function (p) { prive[p.id] = p; });
    var org = Object.assign({ nom: "FC Pays de Palluau", evenement: "FCPP Tournoi Challenge", sigle: "FCPP", logo: "assets/logo.png" }, rg && rg[0] ? rg[0].data : {});
    var S = { version: 1, organisateur: org, tournois: [], equipes: [] };
    instant = { reglages: JSON.stringify(reglagesPublics(org)), tournois: {}, versions: {}, pub: {}, prive: {} };
    // Ordre stable : date, puis âge de la catégorie (U11 avant U13), puis identifiant.
    var age = function (t) { var m = /(\d+)/.exec(t.categorie || ""); return m ? +m[1] : 99; };
    (tr || []).sort(function (a, b) {
      var da = a.data.date || "9999", db = b.data.date || "9999";
      if (da !== db) return da < db ? -1 : 1;
      if (age(a.data) !== age(b.data)) return age(a.data) - age(b.data);
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    }).forEach(function (r) {
      var t = r.data; t.id = r.id; S.tournois.push(t); instant.tournois[r.id] = jTournoi(t); instant.versions[r.id] = r.version;
    });
    (eq || []).sort(function (a, b) { return a.cree_le < b.cree_le ? -1 : 1; }).forEach(function (r) {
      var p = prive[r.id] || {};
      var e = { id: r.id, tournoi: r.tournoi_id, club: r.club, logo: r.logo || "", departement: r.departement, commune: r.commune, division: r.division, statut: r.statut, date: r.cree_le,
        responsable: p.responsable || {}, joueurs: p.joueurs || [], message: p.message || "" };
      S.equipes.push(e); instant.pub[r.id] = JSON.stringify(partiePub(e)); if (prive[r.id]) instant.prive[r.id] = JSON.stringify(partiePrive(e));
    });
    return S;
  }

  /* Compare un tournoi à son dernier état connu : null (identique), "scores" (seuls des scores ont changé) ou "tout". */
  function natureChangement(avant, apres) {
    if (avant === apres) return null;
    var a = JSON.parse(avant), b = JSON.parse(apres), ma = a.matchs || [], mb = b.matchs || [];
    delete a.matchs; delete b.matchs;
    if (JSON.stringify(a) !== JSON.stringify(b) || ma.length !== mb.length) return { type: "tout" };
    var changes = [];
    for (var i = 0; i < ma.length; i++) {
      if (ma[i].id !== mb[i].id) return { type: "tout" };
      var cles = Object.keys(Object.assign({}, ma[i], mb[i])), diff = {};
      for (var k = 0; k < cles.length; k++) {
        var c = cles[k]; if (JSON.stringify(ma[i][c]) === JSON.stringify(mb[i][c])) continue;
        if (CHAMPS_SCORE.indexOf(c) < 0) return { type: "tout" };
        diff[c] = mb[i][c] === undefined ? null : mb[i][c];
      }
      if (Object.keys(diff).length) changes.push({ id: mb[i].id, valeurs: diff });
    }
    return changes.length ? { type: "scores", changes: changes } : null;
  }

  async function synchroniser(S) {
    var conflits = [];
    // Réglages du club
    if (organisateur) {
      var jr = JSON.stringify(reglagesPublics(S.organisateur));
      if (jr !== instant.reglages) { err(await sb.from("reglages").update({ data: JSON.parse(jr), maj: new Date().toISOString() }).eq("id", 1)); instant.reglages = jr; }
    }
    // Tournois
    var vus = {};
    for (var i = 0; i < S.tournois.length; i++) {
      var t = S.tournois[i], j = jTournoi(t); vus[t.id] = 1;
      if (!(t.id in instant.tournois)) {
        if (!organisateur) continue;
        err(await sb.from("tournois").insert({ id: t.id, data: JSON.parse(j), version: 1 }));
        instant.tournois[t.id] = j; instant.versions[t.id] = 1; continue;
      }
      var nat = natureChangement(instant.tournois[t.id], j);
      if (!nat || !organisateur) continue;
      if (nat.type === "scores") {
        var v = instant.versions[t.id];
        for (var k = 0; k < nat.changes.length; k++) v = err(await sb.rpc("saisir_match", { p_tournoi: t.id, p_match: nat.changes[k].id, p_valeurs: nat.changes[k].valeurs }));
        instant.tournois[t.id] = j; instant.versions[t.id] = v;
      } else {
        var r = err(await sb.from("tournois").update({ data: JSON.parse(j), version: instant.versions[t.id] + 1, maj: new Date().toISOString() }).eq("id", t.id).eq("version", instant.versions[t.id]).select("id"));
        if (!r || !r.length) { conflits.push(t.nom); continue; }
        instant.tournois[t.id] = j; instant.versions[t.id]++;
      }
    }
    if (organisateur) for (var id in instant.tournois) if (!vus[id]) { err(await sb.from("tournois").delete().eq("id", id)); delete instant.tournois[id]; delete instant.versions[id]; }
    // Équipes
    var vuesE = {};
    for (var n = 0; n < S.equipes.length; n++) {
      var e = S.equipes[n], jp = JSON.stringify(partiePub(e)), jv = JSON.stringify(partiePrive(e)); vuesE[e.id] = 1;
      if (!(e.id in instant.pub)) {
        // nouvelle équipe : inscription par la fonction du serveur (contrôles côté base)
        var nouvelId = err(await sb.rpc("inscrire", { p: { id: e.id, tournoi: e.tournoi, club: e.club, logo: e.logo || "", departement: e.departement, commune: e.commune, division: e.division,
          responsable: e.responsable, joueurs: e.joueurs, message: e.message || "" } }));
        if (nouvelId && nouvelId !== e.id) e.id = nouvelId;
        instant.pub[e.id] = JSON.stringify(partiePub(e)); instant.prive[e.id] = JSON.stringify(partiePrive(e)); continue;
      }
      if (!organisateur) continue;
      if (jp !== instant.pub[e.id]) { var p = partiePub(e); delete p.id; err(await sb.from("equipes").update(p).eq("id", e.id)); instant.pub[e.id] = jp; }
      if (instant.prive[e.id] !== undefined && jv !== instant.prive[e.id]) { var q = partiePrive(e); delete q.id; err(await sb.from("equipes_prive").update(q).eq("id", e.id)); instant.prive[e.id] = jv; }
    }
    if (organisateur) for (var ide in instant.pub) if (!vuesE[ide]) { err(await sb.from("equipes").delete().eq("id", ide)); delete instant.pub[ide]; delete instant.prive[ide]; }
    return { conflits: conflits };
  }

  /* Temps réel : appelle rappel() quand une donnée change (après un petit délai pour regrouper). */
  function ecouter(rappel) {
    var minuterie = null, declencher = function () { clearTimeout(minuterie); minuterie = setTimeout(rappel, 400); };
    sb.channel("tournoi-fcpp")
      .on("postgres_changes", { event: "*", schema: "public", table: "tournois" }, declencher)
      .on("postgres_changes", { event: "*", schema: "public", table: "equipes" }, declencher)
      .on("postgres_changes", { event: "*", schema: "public", table: "reglages" }, declencher)
      .subscribe();
  }

  /* Connexion par identifiant (comptes créés depuis le site) ou par adresse e-mail (premier administrateur). */
  async function connexion(identifiant, mdp) {
    var id = String(identifiant || "").trim();
    var email = id.indexOf("@") >= 0 ? id : id.toLowerCase() + "@" + DOMAINE;
    var r = await sb.auth.signInWithPassword({ email: email, password: mdp });
    if (r.error) return { ok: false, erreur: "Identifiant ou mot de passe incorrect." };
    if (!(await estOrganisateur())) { await sb.auth.signOut(); return { ok: false, erreur: "Ce compte n'est pas autorisé à organiser les tournois." }; }
    return { ok: true };
  }
  async function deconnexion() { await sb.auth.signOut(); organisateur = false; admin = false; utilisateur = null; }

  /* Gestion des comptes organisateurs (administrateur seulement) : fonction Edge « organisateurs ». */
  async function comptes(action, donnees) {
    var r = await sb.functions.invoke("organisateurs", { body: Object.assign({ action: action }, donnees || {}) });
    if (r.error) {
      var msg = r.error.message;
      try { var j = await r.error.context.json(); if (j && j.erreur) msg = j.erreur; } catch (e) {}
      throw new Error(msg);
    }
    return r.data;
  }
  function nomConnecte() {
    if (!utilisateur) return "";
    var m = utilisateur.user_metadata || {};
    return m.identifiant || (utilisateur.email || "").replace("@" + DOMAINE, "");
  }

  racine.Distant = { actif: actif, charger: charger, synchroniser: synchroniser, ecouter: ecouter, connexion: connexion, deconnexion: deconnexion,
    estOrganisateur: function () { return organisateur; }, estAdmin: function () { return admin; }, email: nomConnecte, comptes: comptes,
    _natureChangement: natureChangement };
})(window);
