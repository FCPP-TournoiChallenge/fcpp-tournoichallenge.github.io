/* © 2026 Oussama Fertini. Tous droits réservés. Utilisation réservée au FC Pays de Palluau (voir LICENSE). */
/* Tournoi FCPP : interface (pages publiques, inscription, espace organisateur). */
(function () {
  "use strict";
  var L = window.Logique, D = window.Donnees, S = D.Stockage.charger();
  var app = document.getElementById("app");
  var adminOk = false; try { adminOk = sessionStorage.getItem("fcpp-admin") === "1"; } catch (e) {}

  /* ---------- Outils ---------- */
  function h(s) { return String(s === null || s === undefined ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var ICONES = {
    coupe: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M10 17h4"/>',
    stylo: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
    cle: '<circle cx="8" cy="14" r="4"/><path d="M11 11l8-8M16 6l2 2M14 8l2 2"/>',
    cal: '<rect x="4" y="5" width="16" height="15"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    lieu: '<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    equipe: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5a3 3 0 0 1 0 6M18 14c2 .8 3 2.8 3 6"/>',
    poubelle: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    des: '<rect x="4" y="4" width="16" height="16"/><circle cx="9" cy="9" r="1.2"/><circle cx="15" cy="15" r="1.2"/><circle cx="15" cy="9" r="1.2"/><circle cx="9" cy="15" r="1.2"/>',
    liste: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 5h1v2M4 11h1.5L4 13h2M4 17h2v2H4"/>',
    maillot: '<path d="M8 3l-5 3 2 4 2-1v12h10V9l2 1 2-4-5-3a4 4 0 0 1-8 0z"/>',
    terrain: '<rect x="3" y="5" width="18" height="14"/><path d="M12 5v14"/><circle cx="12" cy="12" r="2.5"/>',
    sifflet: '<circle cx="9" cy="14" r="5"/><path d="M12 10l9-4v5l-7 2"/>'
  };
  function ico(n) { return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + ICONES[n] + '</svg>'; }
  var BALLON = '<svg class="ballon" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#fff" stroke="#16181b" stroke-width="2.5"/><path d="M20 13l6.6 4.8-2.5 7.8h-8.2l-2.5-7.8z" fill="#16181b"/><path d="M20 13V3M26.6 17.8l9-3M24.1 25.6l5.7 8M15.9 25.6l-5.7 8M13.4 17.8l-9-3" stroke="#16181b" stroke-width="2"/></svg>';
  function $(sel, r) { return (r || document).querySelector(sel); }
  function $$(sel, r) { return Array.prototype.slice.call((r || document).querySelectorAll(sel)); }
  var EN_LIGNE = !!(window.Distant && window.Distant.actif), fileEnvoi = Promise.resolve(true);
  /* Enregistre l'état : dans le navigateur (démo) ou dans la base Supabase (seulement ce qui a changé).
     Renvoie une promesse : true si c'est enregistré, false sinon (un message est affiché). */
  function sauver() {
    if (!EN_LIGNE) { if (!D.Stockage.enregistrer(S)) { toast("Enregistrement impossible : stockage du navigateur plein (logos trop lourds ?)"); return Promise.resolve(false); } return Promise.resolve(true); }
    fileEnvoi = fileEnvoi.then(function () { return Distant.synchroniser(S); }).then(function (r) {
      if (r && r.conflits && r.conflits.length) { toast("« " + r.conflits.join(", ") + " » a été modifié par un autre organisateur : données rechargées."); recharger(); }
      return true;
    }, function (e) { toast("Non enregistré : " + (e && e.message ? e.message : "problème de connexion")); recharger(); return false; });
    return fileEnvoi;
  }
  /* Relit la base (après un changement fait ailleurs) et réaffiche la page sans perdre la saisie en cours. */
  var rechargeEnCours = false;
  function recharger() {
    if (!EN_LIGNE || rechargeEnCours) return;
    rechargeEnCours = true;
    fileEnvoi.then(function () { return Distant.charger(); }).then(function (nouv) {
      rechargeEnCours = false; S = nouv; adminOk = Distant.estOrganisateur();
      var actif = document.activeElement;
      if (actif && /INPUT|TEXTAREA|SELECT/.test(actif.tagName) && actif.closest("form, .match.saisie, .carte")) return; // on ne coupe pas une saisie
      if ((location.hash || "").indexOf("#/inscription") === 0) return;
      page.garderDefilement = true; var y = window.scrollY; route(); window.scrollTo(0, y); page.garderDefilement = false;
    }, function () { rechargeEnCours = false; });
  }
  function toast(t) { var e = $(".toast"); if (!e) { e = document.createElement("div"); e.className = "toast"; document.body.appendChild(e); } e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove("on"); }, 2800); }
  function boite(titre, html, boutons) {
    return new Promise(function (ok) {
      var v = document.createElement("div"); v.className = "voile";
      v.innerHTML = '<div class="boite"><h3>' + h(titre) + '</h3><div>' + html + '</div><div class="b">' + boutons.map(function (b, i) { return '<button class="btn ' + (b.cls || "") + '" data-i="' + i + '">' + h(b.t) + '</button>'; }).join("") + '</div></div>';
      document.body.appendChild(v);
      v.addEventListener("click", function (ev) { var b = ev.target.closest("[data-i]"); if (b || ev.target === v) { var r = b ? boutons[+b.dataset.i].v : null; var champ = $("input", v); document.body.removeChild(v); ok(r === "champ" ? (champ ? champ.value : "") : r); } });
      var c = $("input", v); if (c) { c.focus(); c.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { $("[data-i='" + (boutons.length - 1) + "']", v).click(); } }); }
    });
  }
  function confirmer(msg, oui) { return boite("Confirmer", "<p>" + h(msg) + "</p>", [{ t: "Annuler", cls: "sec", v: false }, { t: oui || "Confirmer", v: true }]); }
  function tournoi(id) { return S.tournois.filter(function (t) { return t.id === id; })[0]; }
  function equipe(id) { return S.equipes.filter(function (e) { return e.id === id; })[0]; }
  function equipesDe(tid, statut) { return S.equipes.filter(function (e) { return e.tournoi === tid && (!statut || e.statut === statut); }); }
  function initiales(n) { return h((n || "?").replace(/^(AS|FC|ES|US|SC|AJ)\s+/, "").split(/[\s'-]+/).filter(function (w) { return w.length > 2; }).slice(-2).map(function (w) { return w[0]; }).join("").toUpperCase() || "?"); }
  function logo(e, cls) { return e && e.logo ? '<img class="' + (cls || "") + '" src="' + h(e.logo) + '" alt="">' : '<span class="ini ' + (cls || "") + '">' + initiales(e && e.club) + '</span>'; }
  function eqHtml(id, cls, vide) {
    var e = id ? equipe(id) : null;
    if (!e) return '<div class="eq vide ' + (cls || "") + '"><span class="ini">?</span><span><b>' + h(vide || "À déterminer") + '</b></span></div>';
    return '<div class="eq ' + (cls || "") + '">' + logo(e) + '<span style="min-width:0"><b>' + h(e.club) + '</b><small>' + h(e.commune) + '</small></span></div>';
  }
  function dateFr(d) { if (!d) return "Date à définir"; var x = new Date(d + "T12:00:00"); return isNaN(x) ? d : x.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); }
  function nouvelId(p) { return p + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36); }

  /* ---------- Calculs d'un tournoi ---------- */
  function calcul(t) {
    var mp = t.matchs.filter(function (m) { return m.phase === "poule"; });
    var mf = t.matchs.filter(function (m) { return m.phase === "finale"; });
    var cls = {}, fini = {};
    t.poules.forEach(function (p) {
      var ms = mp.filter(function (m) { return m.poule === p.nom; });
      cls[p.nom] = L.classement(p.equipes, ms, t.points, t.departage);
      fini[p.nom] = ms.length > 0 && ms.every(L.estJoue);
    });
    L.resoudreTableau(mf, cls, fini);
    var finale = mf.filter(function (m) { return m.taille === 2; })[0], troisieme = mf.filter(function (m) { return m.taille === 3; })[0];
    var podium = null;
    if (finale) { var is = L.issue(finale, finale.a, finale.b); if (is) { podium = [is.V, is.P, null]; if (troisieme) { var i3 = L.issue(troisieme, troisieme.a, troisieme.b); if (i3) podium[2] = i3.V; } } }
    var joues = t.matchs.filter(L.estJoue).length;
    var statut = !t.poules.length ? "inscriptions" : podium ? "termine" : mf.length && mp.every(L.estJoue) ? "finales" : "poules";
    return { classements: cls, pouleFinie: fini, poule: mp, finale: mf, podium: podium, joues: joues, statut: statut };
  }
  var STATUTS = { inscriptions: ["Inscriptions", "p-att"], poules: ["Phase de poules", "orange"], finales: ["Phase finale", "orange"], termine: ["Terminé", "p-ok"] };

  /* ---------- Mise en page générale ---------- */
  function page(contenu, actif) {
    if (window.AccueilOC) AccueilOC.demonter();
    var org = S.organisateur;
    var nav = [["#/", "Tournois", ico("coupe")], ["#/inscription", "S'inscrire", ico("stylo")], ["#/admin", adminOk ? "Organisation" : "Organisateurs", ico("cle")]];
    app.innerHTML =
      (!EN_LIGNE ? '<div class="mode">Démonstration : les données restent dans ce navigateur. La version en ligne les partagera entre tous les clubs.</div>' : "") +
      '<header class="top"><div class="w"><a class="brand" href="#/"><img src="' + h(org.logo) + '" alt=""><span><b>' + h(org.evenement || org.nom) + '</b><small>' + h(org.nom) + '</small></span></a>' +
      '<nav class="nav">' + nav.map(function (n) { return '<a href="' + n[0] + '" class="' + (actif === n[0] ? "on" : "") + (n[0] === "#/admin" ? " admin" : "") + '">' + n[1] + '</a>'; }).join("") + '</nav></div></header>' +
      '<main><div class="w">' + contenu + '</div></main><footer><div>' + h(org.evenement || "") + ' · ' + h(org.nom) + '</div><div class="credit">Site conçu et développé par <a href="https://www.linkedin.com/in/oussama-fertini-2b5bb21a2/" target="_blank" rel="noopener" title="Profil LinkedIn d\'Oussama Fertini"><b>Oussama Fertini</b><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.6c0-1.34-.03-3.06-1.86-3.06-1.87 0-2.15 1.46-2.15 2.96V21H9z"/></svg></a> · © 2026 · Utilisation réservée au FC Pays de Palluau</div></footer>' +
      '<nav class="bas">' + nav.map(function (n) { return '<a href="' + n[0] + '" class="' + (actif === n[0] ? "on" : "") + '"><b>' + n[2] + '</b>' + n[1] + '</a>'; }).join("") + '</nav>';
    if (!page.garderDefilement) window.scrollTo(0, 0);
    animer(); glisserOnglets(); volet();
  }
  /* Volet orange quand on change de page (pas au premier affichage ni quand la page se réaffiche). */
  var dernierePage = null;
  function volet() {
    var cle = (location.hash || "#/").split("/").slice(0, 3).join("/"), avant = dernierePage; dernierePage = cle;
    if (avant === null || avant === cle || page.garderDefilement || calme) return;
    var v = document.createElement("div"); v.className = "volet"; document.body.appendChild(v); setTimeout(function () { v.remove(); }, 700);
  }
  /* Onglets : le fond de l'onglet actif glisse depuis l'onglet précédent. */
  var dernierOnglet = {};
  function glisserOnglets() {
    $$(".onglets").forEach(function (nav) {
      var on = $(".on", nav); if (!on) return;
      var cle = $$("a", nav).map(function (a) { return a.getAttribute("href"); }).join("|"), r = on.getBoundingClientRect(), rn = nav.getBoundingClientRect();
      var pos = { x: r.left - rn.left + nav.scrollLeft, y: r.top - rn.top, w: r.width, h: r.height }, av = dernierOnglet[cle]; dernierOnglet[cle] = pos;
      if (!av || calme || (av.x === pos.x && av.y === pos.y) || page.garderDefilement) return;
      var st = getComputedStyle(on), g = document.createElement("i"); g.className = "glisseur";
      g.style.cssText = "left:" + av.x + "px;top:" + av.y + "px;width:" + av.w + "px;height:" + av.h + "px;background:" + st.backgroundColor + ";border-radius:" + st.borderRadius + ";box-shadow:" + st.boxShadow;
      if (getComputedStyle(nav).position === "static") nav.style.position = "relative";
      nav.insertBefore(g, nav.firstChild); on.classList.add("arrive");
      requestAnimationFrame(function () { requestAnimationFrame(function () { g.style.left = pos.x + "px"; g.style.top = pos.y + "px"; g.style.width = pos.w + "px"; g.style.height = pos.h + "px"; }); });
      setTimeout(function () { on.classList.remove("arrive"); g.remove(); }, 380);
    });
  }

  /* ---------- Animations ---------- */
  var calme = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var minuteur = null, observateur = null, vusAnim = {};
  function animer() {
    clearInterval(minuteur);
    var premiere = !vusAnim[location.hash]; vusAnim[location.hash] = 1;
    // apparition en cascade : seulement à la première visite de la page (pas après une saisie de score)
    var blocs = $$(".tcarte, .poule, .match, .equipe, .stats > div, .insc, .tp, .carte, .creneau h3, .tm, .podium > div");
    if (!calme && premiere) {
      if (observateur) observateur.disconnect();
      observateur = "IntersectionObserver" in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("vu"); observateur.unobserve(e.target); } }); }, { rootMargin: "0px 0px -40px 0px" }) : null;
      var k = 0;
      blocs.forEach(function (b) { b.classList.add("rv"); b.style.setProperty("--i", Math.min(k++ % 12, 11)); if (observateur) observateur.observe(b); else b.classList.add("vu"); });
    }
    // chiffres qui défilent
    $$("[data-compte]").forEach(function (el) {
      var cible = +el.dataset.compte, suffixe = el.dataset.suffixe || "";
      if (calme || !premiere || !cible) { el.textContent = cible + suffixe; return; }
      var t0 = Date.now(), d = 900;
      (function pas() { var p = Math.min(1, (Date.now() - t0) / d), v = Math.round(cible * (1 - Math.pow(1 - p, 3))); el.textContent = v + suffixe; if (p < 1) setTimeout(pas, 30); })();
    });
    // jauges
    $$(".jauge i[data-l]").forEach(function (j) { if (calme || !premiere) j.style.width = j.dataset.l; else setTimeout(function () { j.style.width = j.dataset.l; }, 80); });
    // compte à rebours
    var rb = $(".rebours");
    if (rb) {
      var cible = new Date(rb.dataset.date), maj = function () {
        var s = Math.max(0, Math.floor((cible - new Date()) / 1000));
        var v = { j: Math.floor(s / 86400), h: Math.floor(s / 3600) % 24, m: Math.floor(s / 60) % 60, s: s % 60 };
        Object.keys(v).forEach(function (u) { var b = $('[data-u="' + u + '"]', rb); if (!b) return; var t = (u === "j" ? v[u] : ("0" + v[u]).slice(-2)); if (b.textContent !== String(t)) { b.textContent = t; if (!calme) { b.classList.remove("tic"); void b.offsetWidth; b.classList.add("tic"); } } });
      };
      maj(); minuteur = setInterval(maj, 1000);
    }
  }
  function confettis(n) {
    if (calme) return;
    var c = document.createElement("canvas"); c.className = "confettis"; document.body.appendChild(c);
    var x = c.getContext("2d"), W = c.width = innerWidth, H = c.height = innerHeight, coul = ["#f26a1b", "#ff8a3d", "#ffffff", "#c7ccd2", "#1b1f24", "#f2c94c"], P = [];
    for (var i = 0; i < (n || 160); i++) P.push({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * 6 + 4, a: Math.random() * 6.28, va: (Math.random() - .5) * .3, c: coul[i % coul.length] });
    var t0 = performance.now();
    (function pas(t) {
      x.clearRect(0, 0, W, H);
      P.forEach(function (p) { p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); });
      if (t - t0 < 3200) requestAnimationFrame(pas); else c.remove();
    })(t0);
  }
  /* Matchs en cours : le jour du tournoi, entre l'heure du match et la fin prévue, sans score. */
  function enDirect(t, m) {
    if (!t.date || !m.heure || L.estJoue(m)) return false;
    var d = new Date(t.date + "T" + m.heure), f = new Date(d.getTime() + (+t.dureeMatch || 10) * 60000), n = new Date();
    return n >= d && n <= f;
  }
  var memoScores = {}, memoRangs = {};

  /* ---------- Accueil ---------- */
  function vueAccueil() {
    var cartes = S.tournois.map(function (t) {
      var c = calcul(t), acc = equipesDe(t.id, "acceptee").length, st = STATUTS[c.statut];
      return '<div class="tcarte"><div class="h"><span class="num">N°' + ("0" + (S.tournois.indexOf(t) + 1)).slice(-2) + '</span><span class="pastille ' + st[1] + '">' + st[0] + '</span><h2>' + h(t.categorie) + '</h2><span>' + h(t.nom) + '</span></div><div class="c">' +
        '<div class="ligne"><span>Date</span><b>' + h(dateFr(t.date)) + '</b></div><div class="ligne"><span>Lieu</span><b>' + h(t.lieu || "—") + '</b></div>' +
        (t.anneesNaissance ? '<div class="ligne"><span>Joueurs nés en</span><b>' + h(t.anneesNaissance) + '</b></div>' : "") +
        '<div class="ligne"><span>Équipes retenues</span><b><span data-compte="' + acc + '">' + acc + '</span> / ' + t.maxEquipes + '</b></div><div class="jauge"><i data-l="' + Math.min(100, acc / t.maxEquipes * 100) + '%"></i></div>' +
        '<div class="act">' + (c.statut === "inscriptions" && t.inscriptionsOuvertes ? '<a class="btn" href="#/inscription/' + t.id + '">Inscrire mon club</a>' : "") +
        '<a class="btn ' + (c.statut === "inscriptions" && t.inscriptionsOuvertes ? "sec" : "") + '" href="#/t/' + t.id + '">' + (c.statut === "inscriptions" ? "Équipes inscrites" : "Résultats en direct") + '</a></div></div></div>';
    }).join("");
    var prochain = S.tournois.filter(function (t) { return t.date && new Date(t.date + "T" + (t.heureDebut || "09:00")) > new Date(); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; })[0];
    var ouvert = S.tournois.filter(function (x) { return x.inscriptionsOuvertes && !x.poules.length; })[0], enCours = S.tournois.filter(function (x) { return x.poules.length; })[0];
    // Données réelles pour l'accueil : clubs acceptés, derniers scores, podium d'un tournoi terminé.
    var vus = {}, clubs = S.equipes.filter(function (e) { return e.statut === "acceptee" && !vus[e.club] && (vus[e.club] = 1); }).map(function (e) { return e.club; });
    var matchs = [], podium = null;
    S.tournois.forEach(function (t) {
      var c = calcul(t);
      if (!podium && c.podium && equipe(c.podium[0])) podium = { cat: t.categorie || "", noms: c.podium.map(function (id) { var e = id ? equipe(id) : null; return e ? e.club : "?"; }), logos: c.podium.map(function (id) { var e = id ? equipe(id) : null; return e && e.logo || ""; }) };
      t.matchs.forEach(function (m) { var a = equipe(m.a), b = equipe(m.b), live = enDirect(t, m); if (a && b && (L.estJoue(m) || live)) matchs.push({ a: a.club, b: b.club, la: a.logo || "", lb: b.logo || "", sa: L.estJoue(m) ? m.sa : "", sb: L.estJoue(m) ? m.sb : "", cat: t.categorie || "", buts: evenements(m).map(function (e) { var x = e.o; return { c: x.c, k: e.k === "but" ? "" : e.k === "R" ? "r" : "j", t: x.p + (vide(x.mn) ? "" : " " + x.mn + "'") + (x.pd ? " (" + x.pd + ")" : "") }; }), live: live, cle: (t.date || "") + (m.heure || "") }); });
    });
    matchs.sort(function (x, y) { return (y.live - x.live) || (x.cle < y.cle ? 1 : -1); });
    var dejaVu = calme; try { dejaVu = dejaVu || !!sessionStorage.getItem("oc-intro"); } catch (e) {}
    var premier = prochain || S.tournois.filter(function (x) { return x.date; })[0];
    page(AccueilOC.html({
      nom: S.organisateur.nom, evenement: S.organisateur.evenement || S.organisateur.nom, logo: S.organisateur.logo,
      cats: S.tournois.map(function (x) { return x.categorie; }).filter(Boolean).join(" · "),
      dateTxt: premier ? dateFr(premier.date) : "", lieu: premier ? premier.lieu || "" : "",
      prochain: prochain ? prochain.date + "T" + (prochain.heureDebut || "09:00") : "",
      lienInscription: ouvert ? "#/inscription/" + ouvert.id : "#/inscription", lienDirect: enCours ? "#/t/" + enCours.id : "",
      cartesHtml: cartes, nbTournois: S.tournois.length, adminOk: adminOk, clubs: clubs, matchs: matchs, podium: podium, dejaVu: dejaVu
    }), "#/");
    AccueilOC.monter();
  }

  /* ---------- Page publique d'un tournoi ---------- */
  function enTete(t, c, droite) {
    var st = STATUTS[c.statut];
    return '<div class="couverture"><div class="tuile"><img src="' + h(S.organisateur.logo) + '" alt=""></div><span class="pastille ' + st[1] + '">' + st[0] + '</span><h1>' + h(t.nom) + '</h1>' +
      '<div class="meta"><span>' + ico("cal") + h(dateFr(t.date)) + '</span><span>' + ico("lieu") + h(t.lieu || "—") + '</span><span>' + ico("equipe") + equipesDe(t.id, "acceptee").length + ' équipes</span></div>' +
      (droite ? '<div class="droite">' + droite + '</div>' : "") + '</div>';
  }
  function tableClassement(t, p, rows) {
    var q = t.phaseFinale ? t.qualifiesParPoule : 0;
    return '<div class="poule"><h3>Poule ' + h(p.nom) + '<small>' + p.equipes.length + ' équipes</small></h3><table class="cl"><tr><th>#</th><th>Équipe</th><th>Pts</th><th>J</th><th class="opt">G</th><th class="opt">N</th><th class="opt">P</th><th class="opt">BP</th><th class="opt">BC</th><th>Diff</th></tr>' +
      rows.map(function (r) { var k = t.id + "|" + r.id, av = memoRangs[k], fl = av && av > r.rang ? '<span class="fl monte">▲</span>' : av && av < r.rang ? '<span class="fl descend">▼</span>' : ""; memoRangs[k] = r.rang; return '<tr class="' + (r.rang <= q ? "q" : "") + (fl ? " bouge" : "") + '"><td class="rg">' + r.rang + fl + '</td><td>' + eqHtml(r.id) + '</td><td class="pts">' + r.pts + '</td><td>' + r.j + '</td><td class="opt">' + r.g + '</td><td class="opt">' + r.n + '</td><td class="opt">' + r.p + '</td><td class="opt">' + r.bp + '</td><td class="opt">' + r.bc + '</td><td>' + (r.diff > 0 ? "+" : "") + r.diff + '</td></tr>'; }).join("") +
      '</table>' + (q ? '<div class="legende"><i></i>Qualifiés pour la phase finale</div>' : "") + '</div>';
  }
  function carteMatch(t, m, saisie) {
    var joue = L.estJoue(m), is = L.issue(m, m.a, m.b);
    var cls = "match" + (saisie ? " saisie" : "") + (joue ? " joue" : "") + (is && is.V === m.a ? " gagneA" : is && is.V === m.b ? " gagneB" : "");
    var titre = m.phase === "poule" ? "Poule " + m.poule + " · journée " + m.tour : m.nomTour + (m.taille > 3 ? " " + m.id.split("-")[1] : "");
    var live = enDirect(t, m), cle = joue ? m.sa + "-" + m.sb + "-" + (m.ta || "") : "";
    if (memoScores[m.id] !== undefined && memoScores[m.id] !== cle && joue) cls += " pop";
    memoScores[m.id] = cle; if (live) cls += " live";
    var info = '<div class="info"><span>' + (live ? '<span class="direct">EN DIRECT</span> ' : "") + h(titre) + '</span><span>' + h([m.heure, m.terrain].filter(Boolean).join(" · ")) + '</span></div>';
    var va = m.phase === "finale" ? L.libelleSource(m.srcA) : "", vb = m.phase === "finale" ? L.libelleSource(m.srcB) : "";
    var score, tabs = "", val = function (x) { return x === null || x === undefined ? "" : x; };
    var champS = function (c, dis) { return '<input type="number" inputmode="numeric" min="0" id="' + c + '-' + h(m.id) + '" data-m="' + h(m.id) + '" data-c="' + c + '" value="' + val(m[c]) + '"' + (dis ? " disabled" : "") + '>'; };
    if (saisie) {
      var dispo = m.a && m.b;
      score = '<div class="score">' + champS("sa", !dispo) + '–' + champS("sb", !dispo) + '</div>';
      if (m.phase === "finale" && joue && +m.sa === +m.sb) tabs = '<div class="tabs">Égalité : tirs au but ' + champS("ta") + ' – ' + champS("tb") + '</div>';
    } else {
      score = '<div class="score' + (joue ? "" : " att") + '">' + (joue ? m.sa + " – " + m.sb : (m.heure || "–")) + (joue && m.phase === "finale" && +m.sa === +m.sb && val(m.ta) !== "" ? '<span class="tab">tab ' + m.ta + "–" + m.tb + '</span>' : "") + '</div>';
    }
    var nEv = (m.buts || []).length + (m.cartons || []).length;
    var bbtn = saisie && m.a && m.b ? '<button type="button" class="bbtn" data-buts="' + h(m.id) + '">' + BALLON + "Buts et cartons" + (nEv ? " (" + nEv + ")" : "") + '</button>' : "";
    return '<div class="' + cls + '">' + info + eqHtml(m.a, "a", va) + score + eqHtml(m.b, "b", vb) + tabs + butsHtml(m) + bbtn + '</div>';
  }
  /* ---------- Buts, passes et cartons : prénom et minute seulement (jamais le nom de famille : les joueurs sont mineurs) ---------- */
  var BALLON = '<svg class="bal" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#fff" stroke="currentColor" stroke-width="3"/><path d="M20 11l7 5-3 8h-8l-3-8z" fill="currentColor"/></svg>';
  function vide(x) { return x === null || x === undefined || x === ""; }
  function triButs(a, b) { return (vide(a.mn) ? 999 : +a.mn) - (vide(b.mn) ? 999 : +b.mn); }
  function carton(k) { return '<i class="carton ' + (k === "R" ? "r" : "j") + '" aria-label="Carton ' + (k === "R" ? "rouge" : "jaune") + '"></i>'; }
  /* Tous les événements d'un match (k = "but", "J" ou "R"), triés par minute. */
  function evenements(m) {
    return (m.buts || []).map(function (b, i) { return { k: "but", i: i, o: b }; })
      .concat((m.cartons || []).map(function (b, i) { return { k: b.t === "R" ? "R" : "J", i: i, o: b }; }))
      .sort(function (x, y) { return triButs(x.o, y.o); });
  }
  function butsHtml(m) {
    var ev = evenements(m); if (!ev.length) return "";
    var col = function (c) { return ev.filter(function (e) { return e.o.c === c; }).map(function (e) { var b = e.o; return '<span' + (e.k === "but" ? "" : ' class="ev-c"') + '>' + (e.k === "but" ? "" : carton(e.k)) + h(b.p) + (b.csc ? " <small>c.s.c.</small>" : "") + (vide(b.mn) ? "" : " <i>" + h(b.mn) + "'</i>") + (b.pd ? ' <em class="pd">passe ' + h(b.pd) + '</em>' : "") + '</span>'; }).join(""); };
    return '<div class="buts"><div>' + col("a") + '</div><span class="bi">' + (m.buts && m.buts.length ? BALLON : carton("J")) + '</span><div class="d">' + col("b") + '</div></div>';
  }
  function topJoueurs(t, c, champ, titre, unite, cls) {
    var cpt = {};
    c.poule.concat(c.finale).forEach(function (m) { (m.buts || []).forEach(function (b) { if (b.csc || !b[champ]) return; var eid = b.c === "a" ? m.a : m.b; if (!eid) return; var k = eid + "|" + b[champ]; (cpt[k] = cpt[k] || { e: eid, p: b[champ], n: 0 }).n++; }); });
    var l = Object.keys(cpt).map(function (k) { return cpt[k]; }).sort(function (a, b) { return b.n - a.n || (a.p < b.p ? -1 : 1); }).slice(0, 10);
    if (!l.length) return "";
    return '<div class="carte buteurs ' + cls + '"><h3>' + BALLON + titre + '</h3><ol>' + l.map(function (x, i) { var e = equipe(x.e); return '<li><span class="rg">' + (i + 1) + '</span>' + logo(e) + '<span class="nm"><b>' + h(x.p) + '</b><small>' + h(e ? e.club : "") + '</small></span><span class="nb">' + x.n + ' ' + unite + (x.n > 1 ? "s" : "") + '</span></li>'; }).join("") + '</ol></div>';
  }
  function topButeurs(t, c) {
    var b = topJoueurs(t, c, "p", "Meilleurs buteurs", "but", ""), p = topJoueurs(t, c, "pd", "Meilleurs passeurs", "passe", "passeurs");
    return b || p ? '<div class="tops">' + b + p + '</div>' : "";
  }
  function editerButs(m, fini) {
    var ea = equipe(m.a), eb = equipe(m.b); if (!ea || !eb) return;
    var cSel = "a", genre = "but", v = document.createElement("div"); v.className = "voile";
    function prenoms(e) { var vus = {}; return (e.joueurs || []).map(function (j) { return String(j.prenom || "").trim(); }).filter(function (p) { if (!p || vus[p]) return false; vus[p] = 1; return true; }).sort(); }
    function nb(c) { return (m.buts || []).filter(function (b) { return b.c === c; }).length; }
    function icone(k) { return k === "but" ? BALLON : carton(k); }
    function majScore(c, avant, apres) {
      var k = c === "a" ? "sa" : "sb", o = c === "a" ? "sb" : "sa", oc = c === "a" ? "b" : "a";
      if (apres > avant) { if (vide(m[k]) || +m[k] < apres) m[k] = apres; if (vide(m[o])) m[o] = nb(oc); }
      else if (+m[k] === avant) m[k] = apres;
      if (!(L.estJoue(m) && +m.sa === +m.sb)) { m.ta = null; m.tb = null; }
    }
    function rendre() {
      var ev = evenements(m), sc = function (x) { return vide(x) ? "–" : x; }, estBut = genre === "but";
      var ecart = L.estJoue(m) && (nb("a") !== +m.sa || nb("b") !== +m.sb);
      var pour = cSel === "a" ? ea : eb, contre = cSel === "a" ? eb : ea, pc = prenoms(contre);
      var optsJ = prenoms(pour).map(function (p) { return '<option value="j:' + h(p) + '">' + h(p) + '</option>'; }).join("");
      v.innerHTML = '<div class="boite buts-boite"><h3>Buts et cartons</h3><div class="bscore">' + logo(ea) + '<b>' + h(ea.club) + '</b><span>' + sc(m.sa) + ' – ' + sc(m.sb) + '</span><b>' + h(eb.club) + '</b>' + logo(eb) + '</div>' +
        '<div class="bl">' + (ev.length ? ev.map(function (e) { var b = e.o; return '<div class="bl-l"><span class="mn">' + (vide(b.mn) ? "" : h(b.mn) + "'") + '</span>' + logo(b.c === "a" ? ea : eb) + '<span class="bl-i">' + icone(e.k) + '</span><b>' + h(b.p) + (b.csc ? " <small>c.s.c.</small>" : "") + (b.pd ? ' <small>· passe ' + h(b.pd) + '</small>' : "") + '</b><button type="button" data-x="' + e.k + ':' + e.i + '" aria-label="Retirer">×</button></div>'; }).join("") : '<p class="doux">Rien de saisi pour ce match.</p>') + '</div>' +
        (ecart ? '<p class="alerte">Buts saisis : ' + nb("a") + ' – ' + nb("b") + ', alors que le score est ' + m.sa + ' – ' + m.sb + '.</p>' : "") +
        '<div class="bgenre">' + [["but", "But"], ["J", "Carton jaune"], ["R", "Carton rouge"]].map(function (g) { return '<button type="button" data-g="' + g[0] + '" class="' + (genre === g[0] ? "on" : "") + '">' + icone(g[0]) + g[1] + '</button>'; }).join("") + '</div>' +
        '<div class="bf"><label class="ch">' + (estBut ? "Équipe qui marque" : "Équipe") + '<select id="b-c"><option value="a"' + (cSel === "a" ? " selected" : "") + '>' + h(ea.club) + '</option><option value="b"' + (cSel === "b" ? " selected" : "") + '>' + h(eb.club) + '</option></select></label>' +
        '<label class="ch">' + (estBut ? "Buteur" : "Joueur") + '<select id="b-p">' + optsJ +
        '<option value="autre">Autre prénom…</option>' + (estBut && pc.length ? '<optgroup label="Contre son camp (' + h(contre.club) + ')">' + pc.map(function (p) { return '<option value="csc:' + h(p) + '">' + h(p) + ' (c.s.c.)</option>'; }).join("") + '</optgroup>' : "") + '</select></label>' +
        '<label class="ch">Minute<input id="b-mn" type="number" inputmode="numeric" min="0" max="200" placeholder="ex. 12"></label>' +
        '<label class="ch" id="b-autre-l" style="display:none">Prénom<input id="b-autre" maxlength="30" autocomplete="off"></label>' +
        (estBut ? '<label class="ch" id="b-pd-l">Passe décisive<select id="b-pd"><option value="">Aucune</option>' + optsJ + '<option value="autre">Autre prénom…</option></select></label>' +
        '<label class="ch" id="b-pda-l" style="display:none">Prénom du passeur<input id="b-pda" maxlength="30" autocomplete="off"></label>' : "") + '</div>' +
        '<p class="doux bnote">Seuls les prénoms s\'affichent sur le site, jamais le nom de famille. Le score se met à jour avec les buts ajoutés.</p>' +
        '<div class="b"><button type="button" class="btn sec" data-f>Fermer</button><button type="button" class="btn" data-ajout>' + (estBut ? "Ajouter le but" : "Ajouter le carton") + '</button></div></div>';
      $("#b-c", v).onchange = function () { cSel = this.value; rendre(); };
      var bp = $("#b-p", v), bd = $("#b-pd", v), maj = function () {
        var csc = bp.value.indexOf("csc:") === 0;
        $("#b-autre-l", v).style.display = bp.value === "autre" ? "" : "none";
        if (bd) { $("#b-pd-l", v).style.display = csc ? "none" : ""; $("#b-pda-l", v).style.display = !csc && bd.value === "autre" ? "" : "none"; }
      };
      bp.onchange = function () { maj(); if (bp.value === "autre") $("#b-autre", v).focus(); };
      if (bd) bd.onchange = function () { maj(); if (bd.value === "autre") $("#b-pda", v).focus(); };
      maj();
    }
    function fermer() { document.removeEventListener("keydown", echap); document.body.removeChild(v); if (fini) fini(); }
    function echap(ev) { if (ev.key === "Escape") fermer(); }
    function prenomSaisi(val, champ) { var p = val === "autre" ? ($(champ, v).value.trim().split(/\s+/)[0] || "") : val.replace(/^(j|csc):/, ""); return p ? p.charAt(0).toUpperCase() + p.slice(1) : ""; }
    v.addEventListener("click", function (ev) {
      var g = ev.target.closest("[data-g]");
      if (g) { genre = g.dataset.g; rendre(); return; }
      var x = ev.target.closest("[data-x]");
      if (x) {
        var k = x.dataset.x.split(":")[0], i = +x.dataset.x.split(":")[1];
        if (k === "but") { var b = m.buts[i], av = nb(b.c); m.buts = m.buts.filter(function (y) { return y !== b; }); majScore(b.c, av, av - 1); }
        else m.cartons = (m.cartons || []).filter(function (y, j) { return j !== i; });
        sauver(); rendre(); return;
      }
      if (ev.target.closest("[data-ajout]")) {
        var val = $("#b-p", v).value, mn = $("#b-mn", v).value.trim(), p = prenomSaisi(val, "#b-autre");
        if (!p) { toast("Indiquez le prénom du joueur"); return; }
        var mnv = mn === "" ? null : Math.max(0, Math.min(200, Math.round(+mn)));
        if (genre !== "but") { m.cartons = (m.cartons || []).concat([{ c: cSel, p: p, t: genre, mn: mnv }]); sauver(); rendre(); return; }
        var but = { c: cSel, p: p, mn: mnv }; if (val.indexOf("csc:") === 0) but.csc = true;
        var pd = but.csc ? "" : prenomSaisi($("#b-pd", v).value, "#b-pda");
        if (pd && pd !== p) but.pd = pd;
        var av2 = nb(cSel); m.buts = (m.buts || []).concat([but]); majScore(cSel, av2, av2 + 1); sauver(); rendre(); return;
      }
      if (ev.target.closest("[data-f]") || ev.target === v) fermer();
    });
    document.addEventListener("keydown", echap);
    rendre(); document.body.appendChild(v);
  }
  function listeMatchs(t, c, saisie, filtre) {
    var ms = c.poule.concat(c.finale).filter(function (m) {
      if (!filtre) return true;
      if (filtre.phase && m.phase !== filtre.phase) return false;
      if (filtre.poule && m.poule !== filtre.poule) return false;
      if (filtre.etat === "a" && L.estJoue(m)) return false;
      if (filtre.etat === "j" && !L.estJoue(m)) return false;
      if (filtre.equipe && m.a !== filtre.equipe && m.b !== filtre.equipe) return false;
      return true;
    });
    if (!ms.length) return '<div class="carte vide">Aucun match.</div>';
    var groupes = [], cle = {};
    ms.forEach(function (m) {
      var k = t.planning && m.heure ? m.heure : (m.phase === "poule" ? "Journée " + m.tour : m.nomTour);
      if (!(k in cle)) { cle[k] = groupes.length; groupes.push({ k: k, ms: [], c: m.creneau || 0 }); }
      groupes[cle[k]].ms.push(m);
    });
    if (t.planning) groupes.sort(function (a, b) { return a.k < b.k ? -1 : 1; });
    return groupes.map(function (g) { return '<div class="creneau"><h3>' + (t.planning && /^\d/.test(g.k) ? '<span>' + h(g.k) + '</span>' + (g.ms[0].phase === "finale" ? h(g.ms[0].nomTour) : "Matchs de poule") : h(g.k)) + '</h3><div class="matchs">' + g.ms.map(function (m) { return carteMatch(t, m, saisie); }).join("") + '</div></div>'; }).join("");
  }
  /* ---------- Phase finale : arbre du tableau (colonnes reliées par des traits, la coupe au bout) ---------- */
  var NOMS_COLONNES = { 2: "Finale", 4: "Demi-finales", 8: "Quarts de finale", 16: "Huitièmes", 32: "Seizièmes" };
  function vueTableau(t, c) {
    if (!c.finale.length) return '<div class="carte vide">' + (t.phaseFinale ? "Le tableau final apparaîtra après le tirage au sort." : "Pas de phase finale pour ce tournoi : le classement des poules est définitif.") + '</div>';
    var parTour = {}, petite = null;
    c.finale.forEach(function (m) { if (m.taille === 3) petite = m; else (parTour[m.taille] = parTour[m.taille] || []).push(m); });
    var tailles = Object.keys(parTour).map(Number).sort(function (a, b) { return b - a; });
    var pod = "";
    if (c.podium) { var kp = "podium-" + t.id; try { if (!sessionStorage.getItem(kp)) { sessionStorage.setItem(kp, "1"); setTimeout(function () { confettis(220); }, 600); } } catch (e) {} }
    if (c.podium) pod = '<div class="podium">' + [1, 0, 2].map(function (i) { var e = c.podium[i] ? equipe(c.podium[i]) : null; if (!e) return ""; return '<div><span class="place">' + ["1<sup>er</sup>", "2<sup>e</sup>", "3<sup>e</sup>"][i] + '</span>' + logo(e) + '<b>' + h(e.club) + '</b><small class="doux">' + ["Vainqueur", "Finaliste", "3e place"][i] + '</small></div>'; }).join("") + '</div>';
    function carte(m) {
      var is = L.issue(m, m.a, m.b), j = L.estJoue(m), live = enDirect(t, m);
      function ligne(id, s, src, t2) {
        var e = id ? equipe(id) : null, cls = "br-l" + (is && is.V && is.V === id ? " v" : is && is.V && id ? " p" : "");
        return '<div class="' + cls + '">' + (e ? logo(e) + '<b title="' + h(e.club) + '">' + h(e.club) + '</b>' : '<span class="ini">?</span><b class="att">' + h(L.libelleSource(src)) + '</b>') +
          '<span class="s">' + (j ? h(s) + (!vide(t2) && +m.sa === +m.sb ? '<small>(' + h(t2) + ')</small>' : "") : "") + '</span></div>';
      }
      return '<div class="br-c' + (j ? " joue" : "") + (live ? " live" : "") + '"><div class="br-h"><span>' + (live ? '<span class="direct">EN DIRECT</span>' : h(m.heure || "")) + '</span><span>' + h(m.terrain || "") + '</span></div>' + ligne(m.a, m.sa, m.srcA, m.ta) + ligne(m.b, m.sb, m.srcB, m.tb) + '</div>';
    }
    var cols = tailles.map(function (k, ci) {
      var ms = parTour[k].slice().sort(function (a, b) { return a.ordre - b.ordre; }), dernier = ci === tailles.length - 1, corps = "";
      if (dernier) corps = '<div class="br-m' + (L.estJoue(ms[0]) ? " ok" : "") + '">' + carte(ms[0]) + '</div>';
      else for (var i = 0; i < ms.length; i += 2) corps += '<div class="br-paire' + (L.estJoue(ms[i]) && ms[i + 1] && L.estJoue(ms[i + 1]) ? " ok" : "") + '">' + [ms[i], ms[i + 1]].map(function (m) { return m ? '<div class="br-m' + (L.estJoue(m) ? " ok" : "") + '">' + carte(m) + '</div>' : '<div class="br-m"></div>'; }).join("") + '</div>';
      return '<div class="br-col' + (dernier ? " fin" : "") + '" style="--i:' + ci + '"><h4>' + h(NOMS_COLONNES[k] || ms[0].nomTour) + '</h4><div class="br-corps">' + corps + '</div></div>';
    });
    var fin = parTour[2] && parTour[2][0], isF = fin && L.issue(fin, fin.a, fin.b), champion = isF && isF.V ? equipe(isF.V) : null;
    cols.push('<div class="br-col br-ch" style="--i:' + tailles.length + '"><h4>Vainqueur</h4><div class="br-corps"><div class="br-m"><div class="br-trophee' + (champion ? " gagne" : "") + '">' + ico("coupe") +
      (champion ? logo(champion) + '<b>' + h(champion.club) + '</b>' : '<b class="att">À suivre…</b>') + '</div></div></div></div>');
    return pod + (tailles.length > 1 ? '<p class="br-astuce">Faites glisser le tableau →</p>' : "") +
      '<div class="br-zone"><div class="br" style="--n:' + cols.length + '">' + cols.join("") + '</div></div>' +
      (petite ? '<div class="br-petite"><h4>Match pour la 3<sup>e</sup> place</h4>' + carte(petite) + '</div>' : "");
  }
  function vueEquipes(t) {
    var eqs = equipesDe(t.id, "acceptee");
    if (!eqs.length) return '<div class="carte vide">Aucune équipe retenue pour l\'instant.</div>';
    return '<div class="equipes">' + eqs.map(function (e) { var p = t.poules.filter(function (x) { return x.equipes.indexOf(e.id) >= 0; })[0]; return '<div class="equipe">' + logo(e) + '<div><b>' + h(e.club) + '</b><small>' + h(e.commune) + ' (' + h(e.departement) + ') · ' + h(e.division) + '</small>' + (p ? '<span class="pastille orange">Poule ' + p.nom + '</span>' : "") + '</div></div>'; }).join("") + '</div>';
  }
  var filtrePublic = {};
  function vueTournoi(id, onglet) {
    var t = tournoi(id); if (!t) return vueIntrouvable();
    var c = calcul(t); onglet = onglet || (t.poules.length ? "classements" : "equipes");
    var ongs = [["classements", "Classements", "liste"], ["matchs", "Matchs", "terrain"], ["tableau", "Phase finale", "coupe"], ["equipes", "Équipes", "maillot"]];
    var contenu = "";
    if (onglet === "classements") contenu = t.poules.length ? '<div class="poules">' + t.poules.map(function (p) { return tableClassement(t, p, c.classements[p.nom]); }).join("") + '</div>' + topButeurs(t, c) : '<div class="carte vide">Les poules seront connues après le tirage au sort.</div>';
    else if (onglet === "matchs") {
      var eqs = equipesDe(t.id, "acceptee");
      contenu = t.matchs.length ? '<div class="filtres"><select id="f-poule"><option value="">Toutes les phases</option>' + t.poules.map(function (p) { return '<option value="' + p.nom + '"' + (filtrePublic.poule === p.nom ? " selected" : "") + '>Poule ' + p.nom + '</option>'; }).join("") + (c.finale.length ? '<option value="FIN"' + (filtrePublic.phase === "finale" ? " selected" : "") + '>Phase finale</option>' : "") + '</select><select id="f-eq"><option value="">Toutes les équipes</option>' + eqs.map(function (e) { return '<option value="' + e.id + '"' + (filtrePublic.equipe === e.id ? " selected" : "") + '>' + h(e.club) + '</option>'; }).join("") + '</select></div>' + listeMatchs(t, c, false, filtrePublic) : '<div class="carte vide">Le programme des matchs sera publié après le tirage au sort.</div>';
    }
    else if (onglet === "tableau") contenu = vueTableau(t, c);
    else contenu = vueEquipes(t);
    page(enTete(t, c, c.statut === "inscriptions" && t.inscriptionsOuvertes ? '<a class="btn" href="#/inscription/' + t.id + '">Inscrire mon club</a>' : "") +
      '<div class="feuille"><nav class="onglets noir">' + ongs.map(function (o) { return '<a href="#/t/' + t.id + '/' + o[0] + '" class="' + (o[0] === onglet ? "on" : "") + '">' + ico(o[2]) + '<span>' + o[1] + '</span></a>'; }).join("") + '</nav><div class="feuille-c">' + contenu + '</div></div>', "#/");
    var fp = $("#f-poule"), fe = $("#f-eq");
    if (fp) fp.onchange = function () { filtrePublic.poule = fp.value && fp.value !== "FIN" ? fp.value : ""; filtrePublic.phase = fp.value === "FIN" ? "finale" : ""; vueTournoi(id, "matchs"); };
    if (fe) fe.onchange = function () { filtrePublic.equipe = fe.value; vueTournoi(id, "matchs"); };
  }
  function vueIntrouvable() { page('<div class="carte vide">Page introuvable.<br><br><a class="btn" href="#/">Retour aux tournois</a></div>', ""); }

  /* ---------- Inscription ---------- */
  function choisirTournoi() {
    var ouverts = S.tournois.filter(function (t) { return t.inscriptionsOuvertes && !t.poules.length; });
    page('<div class="titre"><div><span class="surtitre">Inscription</span><h1>Choisir le tournoi</h1></div></div>' +
      (ouverts.length ? '<div class="tournois">' + ouverts.map(function (t) { return '<a class="tcarte" href="#/inscription/' + t.id + '"><div class="h"><h2>' + h(t.categorie) + '</h2><span>' + h(dateFr(t.date)) + '</span></div><div class="c"><div class="ligne"><span>Joueurs</span><b>' + t.minJoueurs + " à " + t.maxJoueurs + '</b></div><div class="ligne"><span>Frais</span><b>' + (+t.frais ? t.frais + " €" : "Gratuit") + '</b></div><span class="btn">Inscrire mon club</span></div></a>'; }).join("") + '</div>' : '<div class="carte vide">Aucune inscription ouverte pour le moment.</div>'), "#/inscription");
  }
  function redimLogo(fichier) {
    return new Promise(function (ok, ko) {
      var fr = new FileReader(); fr.onerror = ko;
      fr.onload = function () { var im = new Image(); im.onerror = ko; im.onload = function () { var c = document.createElement("canvas"), m = 160, r = Math.min(m / im.width, m / im.height, 1); c.width = Math.round(im.width * r); c.height = Math.round(im.height * r); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL("image/png")); }; im.src = fr.result; };
      fr.readAsDataURL(fichier);
    });
  }
  function vueInscription(id) {
    var t = tournoi(id); if (!t) return choisirTournoi();
    var ferme = !t.inscriptionsOuvertes || t.poules.length || (t.dateLimite && new Date(t.dateLimite + "T23:59:59") < new Date());
    if (ferme) return page(enTete(t, calcul(t)) + '<div class="carte vide">Les inscriptions à ce tournoi sont fermées.</div>', "#/inscription");
    var acc = equipesDe(t.id, "acceptee").length, attente = acc >= t.maxEquipes;
    var opt = function (l, v) { return l.map(function (x) { var val = Array.isArray(x) ? x[0] : x, lab = Array.isArray(x) ? x[0] + " – " + x[1] : x; return '<option value="' + h(val) + '"' + (val === v ? " selected" : "") + '>' + h(lab) + '</option>'; }).join(""); };
    var paiement = +t.frais ? '<div class="ligne"><span>Frais d\'inscription</span><b>' + t.frais + ' € par équipe</b></div><p class="doux" style="font-size:14px">' + h(t.paiement === "en ligne" ? "Paiement en ligne après validation." : t.paiement === "virement" ? "Paiement par virement après validation." : "Paiement sur place le jour du tournoi.") + (t.infosPaiement ? " " + h(t.infosPaiement) : "") + '</p>' : '<div class="ligne"><span>Frais d\'inscription</span><b>Gratuit</b></div>';
    page(enTete(t, calcul(t)) +
      (attente ? '<div class="alerte" style="margin-bottom:14px">Le tournoi est complet : votre équipe sera placée sur liste d\'attente.</div>' : "") +
      '<form class="form" id="f-insc" novalidate><div>' +
      '<div class="carte"><span class="surtitre">1. Le club</span><div class="grille" style="margin-top:12px">' +
      '<div class="logo-zone"><div class="ap" id="ap">Logo<br>du club</div><label class="ch" style="flex:1">Logo du club<small>Image PNG ou JPG, réduite automatiquement</small><input type="file" id="i-logo" accept="image/*"></label></div>' +
      '<label class="ch">Nom du club *<input id="i-club" autocomplete="organization" placeholder="Ex. : Union sportive de…"></label>' +
      '<div class="grille g2"><label class="ch">Département *<select id="i-dep"><option value="">Choisir…</option>' + opt(D.DEPARTEMENTS, "85") + '</select></label><label class="ch">Commune *<input id="i-com" autocomplete="address-level2"></label></div>' +
      '<label class="ch">Division de l\'équipe *<select id="i-div"><option value="">Choisir…</option>' + opt(L.DIVISIONS, "") + '</select></label></div></div>' +
      '<div class="carte"><span class="surtitre">2. Le responsable de l\'équipe</span><div class="grille g3" style="margin-top:12px"><label class="ch">Nom et prénom *<input id="i-rnom" autocomplete="name"></label><label class="ch">Téléphone *<input id="i-rtel" type="tel" autocomplete="tel"></label><label class="ch">E-mail *<input id="i-rmail" type="email" autocomplete="email"></label></div></div>' +
      '<div class="carte"><span class="surtitre">3. Les joueurs (' + t.minJoueurs + ' à ' + t.maxJoueurs + ')</span>' + (t.anneesNaissance ? '<p class="doux" style="font-size:14px;margin-top:6px">Joueurs nés en ' + h(t.anneesNaissance) + '.</p>' : "") +
      '<div style="overflow-x:auto;margin-top:10px"><table class="joueurs"><thead><tr><th>#</th><th>Prénom *</th><th>Nom *</th><th>N° de licence' + (t.licenceObligatoire ? " *" : "") + '</th><th>Année</th><th></th></tr></thead><tbody id="j-body"></tbody></table></div>' +
      '<button type="button" class="btn sec petit" id="j-plus" style="margin-top:10px">+ Ajouter un joueur</button></div>' +
      '<div class="carte"><label class="case"><input type="checkbox" id="i-rgpd"> <span>J\'accepte que ces informations soient utilisées par le ' + h(S.organisateur.nom) + ' pour l\'organisation du tournoi uniquement. La liste des joueurs n\'est visible que par les organisateurs et sera supprimée après le tournoi.</span></label>' +
      '<label class="ch" style="margin-top:12px">Message aux organisateurs<textarea id="i-msg" placeholder="Facultatif"></textarea></label></div>' +
      '</div><div class="recap"><div class="carte"><span class="surtitre">Récapitulatif</span><h2 class="cond" style="font-size:28px;margin:6px 0 12px;text-transform:uppercase">' + h(t.nom) + '</h2>' +
      '<div class="ligne"><span>Date</span><b>' + h(dateFr(t.date)) + '</b></div><div class="ligne"><span>Lieu</span><b>' + h(t.lieu || "—") + '</b></div><div class="ligne"><span>Joueurs saisis</span><b id="r-nb">0</b></div>' + paiement +
      '<div id="r-err" class="erreur" style="margin:10px 0"></div><button class="btn" type="submit" style="width:100%">Envoyer l\'inscription</button>' +
      '<p class="doux" style="font-size:13px;margin-top:10px">Les organisateurs étudient chaque demande. Vous verrez le statut de votre équipe dans la liste des équipes.</p></div></div></form>', "#/inscription");

    var logoData = "", corps = $("#j-body");
    function ligneJoueur(j) { var n = corps.children.length + 1; var tr = document.createElement("tr"); tr.innerHTML = '<td>' + n + '</td><td><input data-j="prenom" value="' + h(j.prenom || "") + '"></td><td><input data-j="nom" value="' + h(j.nom || "") + '"></td><td><input data-j="licence" inputmode="numeric" value="' + h(j.licence || "") + '"></td><td><input data-j="annee" inputmode="numeric" maxlength="4" style="width:80px" value="' + h(j.annee || "") + '"></td><td><button type="button" class="x" title="Retirer">×</button></td>'; corps.appendChild(tr); maj(); }
    function maj() { $$("tr", corps).forEach(function (tr, i) { tr.firstChild.textContent = i + 1; }); var nb = lire().length; $("#r-nb").textContent = nb + " / " + t.maxJoueurs; $("#j-plus").disabled = corps.children.length >= t.maxJoueurs; }
    function lire() { return $$("tr", corps).map(function (tr) { var o = {}; $$("input", tr).forEach(function (i) { o[i.dataset.j] = i.value.trim(); }); return o; }).filter(function (j) { return j.prenom || j.nom || j.licence; }); }
    for (var k = 0; k < t.minJoueurs; k++) ligneJoueur({});
    $("#j-plus").onclick = function () { ligneJoueur({}); $$("input", corps.lastChild)[0].focus(); };
    corps.addEventListener("click", function (ev) { if (ev.target.classList.contains("x")) { ev.target.closest("tr").remove(); maj(); } });
    corps.addEventListener("input", maj);
    $("#i-logo").onchange = function () { var f = this.files[0]; if (!f) return; redimLogo(f).then(function (d) { logoData = d; $("#ap").innerHTML = '<img src="' + d + '" alt="">'; }).catch(function () { toast("Image illisible"); }); };
    $("#f-insc").onsubmit = function (ev) {
      ev.preventDefault();
      var v = function (i) { return $(i).value.trim(); }, err = [], joueurs = lire(), club = v("#i-club");
      if (!club) err.push("le nom du club"); if (!v("#i-dep")) err.push("le département"); if (!v("#i-com")) err.push("la commune"); if (!v("#i-div")) err.push("la division");
      if (!v("#i-rnom")) err.push("le nom du responsable"); if (!v("#i-rtel") && !v("#i-rmail")) err.push("un téléphone ou un e-mail");
      if (v("#i-rmail") && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v("#i-rmail"))) err.push("une adresse e-mail valide");
      if (joueurs.length < t.minJoueurs) err.push("au moins " + t.minJoueurs + " joueurs");
      if (joueurs.length > t.maxJoueurs) err.push("au plus " + t.maxJoueurs + " joueurs");
      if (joueurs.some(function (j) { return !j.prenom || !j.nom || (t.licenceObligatoire && !j.licence); })) err.push("prénom, nom" + (t.licenceObligatoire ? " et licence" : "") + " de chaque joueur");
      var dup = {}; joueurs.forEach(function (j) { if (j.licence) dup[j.licence] = (dup[j.licence] || 0) + 1; }); if (Object.keys(dup).some(function (k) { return dup[k] > 1; })) err.push("des numéros de licence différents");
      var memeClub = equipesDe(t.id).filter(function (e) { return e.statut !== "refusee" && e.club.trim().toLowerCase() === club.toLowerCase(); }).length;
      if (club && memeClub >= t.maxParClub) err.push("pas plus de " + t.maxParClub + " équipe(s) par club (déjà inscrite)");
      if (!$("#i-rgpd").checked) err.push("l'accord sur l'utilisation des données");
      if (err.length) { $("#r-err").textContent = "Il manque : " + err.join(", ") + "."; $("#r-err").scrollIntoView({ block: "center", behavior: "smooth" }); return; }
      var e = { id: nouvelId("e"), tournoi: t.id, club: club + (memeClub ? " " + (memeClub + 1) : ""), logo: logoData, departement: v("#i-dep"), commune: v("#i-com"), division: v("#i-div"),
        responsable: { nom: v("#i-rnom"), tel: v("#i-rtel"), email: v("#i-rmail") }, joueurs: joueurs, statut: "attente", date: new Date().toISOString(), message: v("#i-msg") };
      S.equipes.push(e);
      var bouton = $("#f-insc button[type=submit]"); bouton.disabled = true; bouton.textContent = "Envoi…";
      sauver().then(function (ok) {
        if (ok) { location.hash = "#/merci/" + e.id; return; }
        S.equipes = S.equipes.filter(function (x) { return x !== e; });
        bouton.disabled = false; bouton.textContent = "Envoyer l'inscription";
        $("#r-err").textContent = "L'inscription n'a pas pu être enregistrée. Vérifiez votre connexion et réessayez.";
      });
    };
  }
  function vueMerci(eid) {
    var e = equipe(eid); if (!e) return vueIntrouvable(); var t = tournoi(e.tournoi);
    page('<div class="carte" style="max-width:640px;margin:20px auto;text-align:center"><svg class="coche" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="36"/><path d="M24 41l11 11 22-24"/></svg><h1 class="cond" style="font-size:36px;text-transform:uppercase">Inscription envoyée</h1><p class="doux" style="margin:10px 0 18px">Merci ! La demande de <b>' + h(e.club) + '</b> pour le <b>' + h(t ? t.nom : "") + '</b> (' + e.joueurs.length + ' joueurs) est bien arrivée. Les organisateurs vous répondront rapidement.</p><span class="pastille p-att">En attente de validation</span><br><br><a class="btn" href="#/t/' + (t ? t.id : "") + '/equipes">Voir les équipes</a> <a class="btn sec" href="#/">Accueil</a></div>', "#/inscription");
    setTimeout(function () { confettis(180); }, 500);
  }

  /* ---------- Organisation ---------- */
  function connexion() {
    if (EN_LIGNE) {
      page('<div class="carte connexion"><div class="co-tete"><img src="' + h(S.organisateur.logo) + '" alt=""><span>Accès réservé</span></div><span class="surtitre">Espace organisateurs</span><h1 class="cond" style="font-size:34px;text-transform:uppercase;margin:6px 0 14px">Connexion</h1><form id="f-co" class="grille"><label class="ch">Identifiant<input type="text" id="i-mail" autocomplete="username" autocapitalize="off" spellcheck="false"><small>ou adresse e-mail pour l\'administrateur</small></label><label class="ch">Mot de passe<input type="password" id="i-mdp" autocomplete="current-password"></label><div class="erreur" id="co-err"></div><button class="btn">Se connecter</button><p class="doux" style="font-size:13px">Pas de compte ? Demandez-le à l\'administrateur du tournoi.</p></form></div>', "#/admin");
      $("#i-mail").focus();
      $("#f-co").onsubmit = function (ev) {
        ev.preventDefault(); var b = $("#f-co button"); b.disabled = true; $("#co-err").textContent = "";
        Distant.connexion($("#i-mail").value.trim(), $("#i-mdp").value).then(function (r) {
          if (!r.ok) { b.disabled = false; $("#co-err").textContent = r.erreur; return; }
          return Distant.charger().then(function (nouv) { S = nouv; adminOk = true; route(); });
        }, function () { b.disabled = false; $("#co-err").textContent = "Connexion impossible : vérifiez le réseau."; });
      };
      return;
    }
    page('<div class="carte connexion"><div class="co-tete"><img src="' + h(S.organisateur.logo) + '" alt=""><span>Accès réservé</span></div><span class="surtitre">Espace organisateurs</span><h1 class="cond" style="font-size:34px;text-transform:uppercase;margin:6px 0 14px">Connexion</h1><form id="f-co" class="grille"><label class="ch">Mot de passe<input type="password" id="i-mdp" autocomplete="current-password"></label><div class="erreur" id="co-err"></div><button class="btn">Entrer</button><p class="doux" style="font-size:13px">Démonstration : le mot de passe est <b>fcpp2027</b>. La version en ligne utilisera de vrais comptes sécurisés.</p></form></div>', "#/admin");
    $("#i-mdp").focus();
    $("#f-co").onsubmit = function (ev) { ev.preventDefault(); if ($("#i-mdp").value === S.organisateur.motDePasse) { adminOk = true; try { sessionStorage.setItem("fcpp-admin", "1"); } catch (e) {} route(); } else $("#co-err").textContent = "Mot de passe incorrect."; };
  }
  function cadreAdmin(actif, contenu) {
    var qui = EN_LIGNE && Distant.email ? Distant.email() : "";
    var lien = function (href, cle, icone, txt, extra) { return '<a href="' + href + '" class="' + (actif === cle ? "on" : "") + '">' + (icone ? ico(icone) : "") + '<span class="l">' + txt + '</span>' + (extra || "") + '</a>'; };
    var liens = S.tournois.map(function (t) { var n = equipesDe(t.id, "attente").length; return lien("#/admin/t/" + t.id + "/inscriptions", t.id, "maillot", h(t.categorie), n ? '<span class="pastille p-att" title="Inscriptions en attente">' + n + '</span>' : ""); }).join("");
    page('<div class="admin-g adm"><aside class="side"><div class="side-tete"><img src="' + h(S.organisateur.logo) + '" alt=""><div><b>Vestiaire</b><small>' + (qui ? "Connecté : " + h(qui) : "Espace organisateurs") + '</small></div></div>' +
      '<h4>Organisation</h4>' + lien("#/admin", "accueil", "terrain", "Tableau de bord") +
      '<h4>Tournois</h4>' + liens + '<a href="#/admin/nouveau" class="ajout' + (actif === "nouveau" ? " on" : "") + '"><b>+</b><span class="l">Nouveau tournoi</span></a>' +
      '<h4>Réglages</h4>' + lien("#/admin/donnees", "donnees", "stylo", "Club et données") + (EN_LIGNE && Distant.estAdmin() ? lien("#/admin/comptes", "comptes", "cle", "Organisateurs") : "") +
      '<a href="#/admin/sortie" class="sortie">Se déconnecter</a></aside><div class="adm-c">' + contenu + '</div></div>', "#/admin");
  }
  function vueAdminAccueil() {
    var tot = S.equipes.length, att = S.equipes.filter(function (e) { return e.statut === "attente"; }).length, acc = S.equipes.filter(function (e) { return e.statut === "acceptee"; }).length, jou = S.tournois.reduce(function (s, t) { return s + t.matchs.filter(L.estJoue).length; }, 0);
    var site = location.origin + location.pathname.replace(/index\.html$/, "");
    var lignes = S.tournois.map(function (t) {
      var c = calcul(t), st = STATUTS[c.statut], acc = equipesDe(t.id, "acceptee").length, att = equipesDe(t.id, "attente").length, pc = Math.min(100, Math.round(acc / (t.maxEquipes || 1) * 100));
      return '<div class="carte tadm"><div class="tadm-cat"><b>' + h(t.categorie) + '</b><span class="pastille ' + st[1] + '">' + st[0] + '</span></div>' +
        '<div class="tadm-c"><h2>' + h(t.nom) + '</h2><div class="tadm-m"><span>' + ico("cal") + h(dateFr(t.date)) + '</span>' + (t.lieu ? '<span>' + ico("lieu") + h(t.lieu) + '</span>' : "") + '<span>' + ico("terrain") + t.matchs.filter(L.estJoue).length + ' / ' + t.matchs.length + ' matchs joués</span></div>' +
        '<div class="tadm-j"><div class="jauge"><i data-l="' + pc + '%" style="width:0"></i></div><small><b>' + acc + ' / ' + t.maxEquipes + '</b> équipes retenues' + (att ? ' · <b class="att">' + att + ' en attente</b>' : "") + '</small></div></div>' +
        '<div class="tadm-a"><a href="#/admin/t/' + t.id + '/inscriptions">' + ico("equipe") + 'Inscriptions' + (att ? '<i>' + att + '</i>' : "") + '</a><a href="#/admin/t/' + t.id + '/parametres">' + ico("stylo") + 'Paramètres</a><a href="#/admin/t/' + t.id + '/tirage">' + ico("des") + 'Tirage</a><a class="prim" href="#/admin/t/' + t.id + '/matchs">' + ico("sifflet") + 'Scores</a></div></div>';
    }).join("");
    cadreAdmin("accueil", '<div class="titre"><div><span class="surtitre">Organisation</span><h1>Tableau de bord</h1></div><a class="btn" href="#/admin/nouveau">+ Nouveau tournoi</a></div>' +
      '<div class="stats"><div><b data-compte="' + S.tournois.length + '">0</b><span>tournois</span></div><div><b data-compte="' + tot + '">0</b><span>inscriptions reçues</span></div><div class="chaud"><b data-compte="' + att + '">0</b><span>en attente</span></div><div><b data-compte="' + acc + '">0</b><span>équipes retenues · ' + jou + ' matchs joués</span></div></div>' +
      '<div class="partage">' + ico("coupe") + '<div><b>Adresse du site à envoyer aux clubs</b><span>' + h(site) + '</span></div><button class="btn sec petit" data-copie="' + h(site) + '">Copier</button></div>' +
      (lignes || '<div class="carte vide">Aucun tournoi. ' + (EN_LIGNE ? "Créez le premier avec « + Nouveau tournoi » (un par catégorie)." : "Créez-en un, ou chargez l\'exemple dans « Club et données ».") + '</div>'));
    $$("[data-copie]").forEach(function (b) { b.onclick = function () { var v = b.dataset.copie; (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(function () { toast("Adresse copiée"); }, function () { window.prompt("Adresse du site :", v); }); }; });
  }
  function ongletsAdmin(t, actif) {
    var n = equipesDe(t.id, "attente").length;
    return '<div class="titre"><div><span class="surtitre">' + h(t.categorie) + '</span><h1>' + h(t.nom) + '</h1></div><a class="btn clair" href="#/t/' + t.id + '">Voir la page publique</a></div><div class="onglets noir">' +
      [["inscriptions", ico("equipe") + "Inscriptions" + (n ? '<span class="n">' + n + '</span>' : "")], ["parametres", ico("stylo") + "Paramètres"], ["tirage", ico("des") + "Tirage au sort"], ["matchs", ico("sifflet") + "Matchs et scores"]].map(function (o) { return '<a href="#/admin/t/' + t.id + '/' + o[0] + '" class="' + (o[0] === actif ? "on" : "") + '">' + o[1] + '</a>'; }).join("") + '</div>';
  }

  var ouvert = {}, filtreInsc = "tous";
  function vueAdminInscriptions(t) {
    var eqs = equipesDe(t.id).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var aff = eqs.filter(function (e) { return filtreInsc === "tous" || e.statut === filtreInsc; });
    var nb = function (s) { return eqs.filter(function (e) { return e.statut === s; }).length; };
    var acc = nb("acceptee"), verrou = t.poules.length > 0;
    var liste = aff.map(function (e) {
      var st = { attente: ["En attente", "p-att"], acceptee: ["Acceptée", "p-ok"], refusee: ["Refusée", "p-ko"] }[e.statut];
      var det = ouvert[e.id] ? '<div class="detail"><div class="grille g3" style="margin-bottom:10px;font-size:14px"><div><b>Responsable</b><br>' + h(e.responsable.nom) + '</div><div><b>Téléphone</b><br>' + h(e.responsable.tel || "—") + '</div><div><b>E-mail</b><br>' + h(e.responsable.email || "—") + '</div></div>' + (e.message ? '<p style="font-size:14px;margin-bottom:10px"><b>Message :</b> ' + h(e.message) + '</p>' : "") + '<table><tr><th>#</th><th>Prénom</th><th>Nom</th><th>Licence</th><th>Année</th></tr>' + e.joueurs.map(function (j, i) { return '<tr><td>' + (i + 1) + '</td><td>' + h(j.prenom) + '</td><td>' + h(j.nom) + '</td><td>' + h(j.licence) + '</td><td>' + h(j.annee) + '</td></tr>'; }).join("") + '</table></div>' : "";
      return '<div class="insc">' + logo(e) + '<div><b>' + h(e.club) + '</b><div class="d"><span class="pastille ' + st[1] + '">' + st[0] + '</span><span>' + h(e.commune) + ' (' + h(e.departement) + ')</span><span>' + h(e.division) + '</span><span>' + e.joueurs.length + ' joueurs</span><span>reçue le ' + new Date(e.date).toLocaleDateString("fr-FR") + '</span></div></div>' +
        '<div class="actions"><button class="btn sec petit" data-voir="' + e.id + '">' + (ouvert[e.id] ? "Masquer" : "Détails") + '</button>' +
        (verrou ? "" : (e.statut !== "acceptee" ? '<button class="btn vert petit" data-st="acceptee" data-e="' + e.id + '">Accepter</button>' : "") + (e.statut !== "refusee" ? '<button class="btn rouge petit" data-st="refusee" data-e="' + e.id + '">Refuser</button>' : "") + (e.statut !== "attente" ? '<button class="btn sec petit" data-st="attente" data-e="' + e.id + '">En attente</button>' : "")) +
        '<button class="btn rouge petit" data-sup="' + e.id + '" title="Supprimer">' + ico("poubelle") + '</button></div>' + det + '</div>';
    }).join("");
    cadreAdmin(t.id, ongletsAdmin(t, "inscriptions") +
      '<div class="stats"><div><b>' + eqs.length + '</b><span>reçues</span></div><div><b>' + nb("attente") + '</b><span>en attente</span></div><div><b>' + acc + ' / ' + t.maxEquipes + '</b><span>acceptées</span></div><div><b>' + nb("refusee") + '</b><span>refusées</span></div></div>' +
      (verrou ? '<div class="alerte" style="margin-bottom:12px">Le tirage au sort est fait : les inscriptions ne peuvent plus changer. Refaites le tirage pour modifier la liste des équipes.</div>' : "") +
      '<div class="carte"><div class="filtres">' + [["tous", "Toutes"], ["attente", "En attente"], ["acceptee", "Acceptées"], ["refusee", "Refusées"]].map(function (f) { return '<button class="btn petit ' + (filtreInsc === f[0] ? "sombre" : "sec") + '" data-f="' + f[0] + '">' + f[1] + '</button>'; }).join("") +
      '<button class="btn sec petit" id="csv" style="margin-left:auto">Exporter (CSV)</button></div>' + (liste || '<div class="vide">Aucune inscription.</div>') + '</div>');
    $$("[data-f]").forEach(function (b) { b.onclick = function () { filtreInsc = b.dataset.f; vueAdminInscriptions(t); }; });
    $$("[data-voir]").forEach(function (b) { b.onclick = function () { ouvert[b.dataset.voir] = !ouvert[b.dataset.voir]; vueAdminInscriptions(t); }; });
    $$("[data-st]").forEach(function (b) { b.onclick = function () {
      var e = equipe(b.dataset.e);
      if (b.dataset.st === "acceptee" && equipesDe(t.id, "acceptee").length >= t.maxEquipes) { toast("Tournoi complet (" + t.maxEquipes + " équipes) : augmentez le maximum dans les paramètres."); return; }
      e.statut = b.dataset.st; sauver(); toast(e.club + " : " + { acceptee: "acceptée", refusee: "refusée", attente: "remise en attente" }[e.statut]); vueAdminInscriptions(t); }; });
    $$("[data-sup]").forEach(function (b) { b.onclick = function () { var e = equipe(b.dataset.sup); confirmer("Supprimer l'inscription de " + e.club + " ? Les données des joueurs seront effacées.", "Supprimer").then(function (ok) { if (!ok) return; if (t.poules.some(function (p) { return p.equipes.indexOf(e.id) >= 0; })) { toast("Équipe déjà tirée au sort : refaites d'abord le tirage."); return; } S.equipes = S.equipes.filter(function (x) { return x !== e; }); sauver(); vueAdminInscriptions(t); }); }; });
    $("#csv").onclick = function () {
      var lignes = [["Club", "Statut", "Département", "Commune", "Division", "Responsable", "Téléphone", "E-mail", "Prénom", "Nom", "Licence", "Année"]];
      eqs.forEach(function (e) { e.joueurs.forEach(function (j) { lignes.push([e.club, e.statut, e.departement, e.commune, e.division, e.responsable.nom, e.responsable.tel, e.responsable.email, j.prenom, j.nom, j.licence, j.annee]); }); });
      telecharger("inscriptions-" + t.categorie + ".csv", "﻿" + lignes.map(function (l) { return l.map(function (x) { return '"' + String(x || "").replace(/"/g, '""') + '"'; }).join(";"); }).join("\r\n"), "text/csv");
    };
  }
  function telecharger(nom, texte, type) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([texte], { type: type + ";charset=utf-8" })); a.download = nom; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

  /* --- Paramètres --- */
  function champ(t, k, lib, type, aide, attrs) {
    var v = k.split(".").reduce(function (o, x) { return o ? o[x] : ""; }, t);
    if (type === "case") return '<label class="case"><input type="checkbox" data-k="' + k + '"' + (v ? " checked" : "") + '> <span>' + lib + (aide ? '<br><small class="doux">' + aide + '</small>' : "") + '</span></label>';
    if (type && type.indexOf("|") >= 0) return '<label class="ch">' + lib + '<select data-k="' + k + '">' + type.split("|").map(function (o) { var p = o.split("="), val = p[0], lb = p[1] || p[0]; return '<option value="' + h(val) + '"' + (String(v) === val ? " selected" : "") + '>' + h(lb) + '</option>'; }).join("") + '</select>' + (aide ? '<small>' + aide + '</small>' : "") + '</label>';
    if (type === "zone") return '<label class="ch">' + lib + '<textarea data-k="' + k + '">' + h(v) + '</textarea>' + (aide ? '<small>' + aide + '</small>' : "") + '</label>';
    return '<label class="ch">' + lib + '<input type="' + (type || "text") + '" data-k="' + k + '" value="' + h(v) + '" ' + (attrs || "") + '>' + (aide ? '<small>' + aide + '</small>' : "") + '</label>';
  }
  function vueAdminParametres(t) {
    var cats = D.CATEGORIES.map(function (c) { return '<option value="' + h(c) + '">'; }).join("");
    var critHtml = t.departage.map(function (c, i) { return '<div><span>' + (i + 1) + '. ' + h(L.CRITERES[c]) + '</span><button data-cu="' + i + '" title="Monter">↑</button><button data-cd="' + i + '" title="Descendre">↓</button><button data-cx="' + i + '" title="Retirer">×</button></div>'; }).join("");
    var dispo = Object.keys(L.CRITERES).filter(function (c) { return t.departage.indexOf(c) < 0; });
    var nbAcc = equipesDe(t.id, "acceptee").length, parPoule = nbAcc ? Math.ceil(nbAcc / Math.max(1, t.nbPoules)) : 0;
    var qual = t.phaseFinale ? Math.min(t.nbPoules * t.qualifiesParPoule, 64) : 0, tab = qual ? L.puissance2Inf(qual) : 0;
    var resume = nbAcc ? nbAcc + " équipes en " + t.nbPoules + " poule(s) de " + parPoule + " au plus" + (t.phaseFinale ? " ; " + qual + " qualifiés → tableau de " + tab + (tab < qual ? " (les " + (qual - tab) + " moins bien classés ne passent pas)" : "") : "") : "Aucune équipe acceptée pour l'instant.";
    cadreAdmin(t.id, ongletsAdmin(t, "parametres") +
      (t.poules.length ? '<div class="alerte" style="margin-bottom:12px">Tirage déjà fait : les réglages de format (poules, qualifiés, phase finale, rencontres) ne s\'appliqueront qu\'en refaisant le tirage. Points, départage et planning s\'appliquent tout de suite.</div>' : "") +
      '<div class="carte"><span class="surtitre">Le tournoi</span><div class="grille g2" style="margin-top:12px">' + champ(t, "nom", "Nom du tournoi") + '<label class="ch">Catégorie<input data-k="categorie" list="l-cat" value="' + h(t.categorie) + '"><datalist id="l-cat">' + cats + '</datalist></label>' +
      champ(t, "date", "Date", "date") + champ(t, "lieu", "Lieu") + champ(t, "anneesNaissance", "Années de naissance", "text", "Ex. : 2016 - 2017 (affiché aux clubs)") + champ(t, "dateLimite", "Date limite d'inscription", "date") + '</div><div style="margin-top:12px">' + champ(t, "description", "Présentation", "zone") + '</div>' +
      '<div class="section-p"><h3>Inscriptions</h3><div class="grille g4">' + champ(t, "maxEquipes", "Équipes au maximum", "number", "", 'min="2" max="64"') + champ(t, "maxParClub", "Équipes par club", "number", "1 = une seule par club", 'min="1" max="10"') + champ(t, "minJoueurs", "Joueurs minimum", "number", "", 'min="1" max="40"') + champ(t, "maxJoueurs", "Joueurs maximum", "number", "", 'min="1" max="40"') + '</div><div class="grille g2" style="margin-top:12px">' + champ(t, "inscriptionsOuvertes", "Inscriptions ouvertes", "case") + champ(t, "licenceObligatoire", "N° de licence obligatoire", "case") + '</div></div>' +
      '<div class="section-p"><h3>Format</h3><div class="grille g4">' + champ(t, "nbPoules", "Nombre de poules", "number", "", 'min="1" max="16"') + champ(t, "rencontres", "Matchs dans une poule", "1=Une fois chaque équipe|2=Aller et retour") + champ(t, "qualifiesParPoule", "Qualifiés par poule", "number", "", 'min="1" max="8"') + champ(t, "chapeaux", "Tirage", "true=Par chapeaux (selon la division)|false=Entièrement au hasard") + '</div><div class="grille g2" style="margin-top:12px">' + champ(t, "phaseFinale", "Phase finale à élimination directe", "case", "Quarts, demies, finale selon le nombre de qualifiés ; tirs au but en cas d'égalité") + champ(t, "petiteFinale", "Match pour la 3e place", "case") + '</div><p class="doux" style="font-size:14px;margin-top:10px">Résultat : ' + h(resume) + '</p></div>' +
      '<div class="section-p"><h3>Points et départage</h3><div class="grille g3">' + champ(t, "points.v", "Victoire", "number", "", 'min="0" max="10"') + champ(t, "points.n", "Match nul", "number", "", 'min="0" max="10"') + champ(t, "points.d", "Défaite", "number", "", 'min="0" max="10"') + '</div><p style="font-weight:600;margin:14px 0 8px">En cas d\'égalité de points, dans cet ordre :</p><div class="crit">' + critHtml + '</div>' +
      (dispo.length ? '<div style="display:flex;gap:8px;margin-top:8px"><select id="crit-aj">' + dispo.map(function (c) { return '<option value="' + c + '">' + h(L.CRITERES[c]) + '</option>'; }).join("") + '</select><button class="btn sec petit" id="crit-ok">Ajouter</button></div>' : "") + '</div>' +
      '<div class="section-p"><h3>Planning</h3>' + champ(t, "planning", "Générer les horaires et les terrains", "case") + '<div class="grille g4" style="margin-top:12px">' + champ(t, "heureDebut", "Premier match", "time") + champ(t, "dureeMatch", "Durée d'un match (min)", "number", "", 'min="3" max="120"') + champ(t, "pause", "Pause entre deux matchs (min)", "number", "", 'min="0" max="60"') + champ(t, "nbTerrains", "Terrains", "number", "", 'min="1" max="20"') + '</div><div class="grille g2" style="margin-top:12px">' + champ(t, "nomsTerrains", "Noms des terrains", "text", "Facultatif, séparés par des virgules : Terrain A, Terrain B…") + champ(t, "pauseAvantFinales", "Pause avant la phase finale (min)", "number", "", 'min="0" max="180"') + '</div>' + (t.matchs.length ? '<button class="btn sec petit" id="replan" style="margin-top:12px">Recalculer les horaires (scores conservés)</button>' : "") + '</div>' +
      '<div class="section-p"><h3>Frais d\'inscription</h3><div class="grille g3">' + champ(t, "frais", "Montant par équipe (€)", "number", "0 = gratuit", 'min="0" step="1"') + champ(t, "paiement", "Paiement", "sur place|en ligne|virement") + champ(t, "lienPaiement", "Lien de paiement", "url", "HelloAsso, si paiement en ligne") + '</div><div style="margin-top:12px">' + champ(t, "infosPaiement", "Informations de paiement", "text", "Affichées dans le formulaire d'inscription") + '</div></div>' +
      '<div class="section-p" style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span class="doux">Les modifications sont enregistrées automatiquement.</span><button class="btn rouge" id="sup-t">Supprimer ce tournoi</button></div></div>');
    $$("[data-k]").forEach(function (inp) {
      inp.onchange = function () {
        var k = inp.dataset.k.split("."), o = t; for (var i = 0; i < k.length - 1; i++) o = o[k[i]];
        var v = inp.type === "checkbox" ? inp.checked : inp.type === "number" ? (inp.value === "" ? 0 : +inp.value) : inp.value;
        if (v === "true") v = true; if (v === "false") v = false; if (k[0] === "rencontres") v = +v;
        o[k[k.length - 1]] = v;
        if (t.minJoueurs > t.maxJoueurs) t.maxJoueurs = t.minJoueurs;
        if (["planning", "heureDebut", "dureeMatch", "pause", "nbTerrains", "nomsTerrains", "pauseAvantFinales"].indexOf(k[0]) >= 0 && t.matchs.length) planifierTout(t);
        sauver(); toast("Enregistré");
        if (["nbPoules", "qualifiesParPoule", "phaseFinale", "nom", "categorie"].indexOf(k[0]) >= 0) vueAdminParametres(t);
      };
    });
    function crit(f) { return function () { f(this); sauver(); vueAdminParametres(t); }; }
    $$("[data-cu]").forEach(function (b) { b.onclick = crit(function (x) { var i = +x.dataset.cu; if (i > 0) { var c = t.departage.splice(i, 1)[0]; t.departage.splice(i - 1, 0, c); } }); });
    $$("[data-cd]").forEach(function (b) { b.onclick = crit(function (x) { var i = +x.dataset.cd; if (i < t.departage.length - 1) { var c = t.departage.splice(i, 1)[0]; t.departage.splice(i + 1, 0, c); } }); });
    $$("[data-cx]").forEach(function (b) { b.onclick = crit(function (x) { t.departage.splice(+x.dataset.cx, 1); }); });
    if ($("#crit-ok")) $("#crit-ok").onclick = crit(function () { t.departage.push($("#crit-aj").value); });
    if ($("#replan")) $("#replan").onclick = function () { planifierTout(t); sauver(); toast("Horaires recalculés"); };
    $("#sup-t").onclick = function () { confirmer("Supprimer « " + t.nom + " », ses inscriptions et ses résultats ?", "Supprimer").then(function (ok) { if (!ok) return; S.tournois = S.tournois.filter(function (x) { return x !== t; }); S.equipes = S.equipes.filter(function (e) { return e.tournoi !== t.id; }); sauver(); location.hash = "#/admin"; }); };
  }

  /* --- Génération des matchs et planning --- */
  function genererMatchs(t) {
    var mp = L.matchsDePoules(t.poules, t.rencontres);
    var mf = t.phaseFinale && t.poules.length ? L.tableauFinal(L.qualifies(t.poules.length, Math.min(t.qualifiesParPoule, Math.min.apply(null, t.poules.map(function (p) { return p.equipes.length; })))), t.petiteFinale) : [];
    t.matchs = mp.concat(mf);
    planifierTout(t);
  }
  function planifierTout(t) {
    t.matchs.forEach(function (m) { delete m.heure; delete m.terrain; delete m.creneau; });
    if (!t.planning) return;
    var noms = (t.nomsTerrains || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean);
    var nt = function (i) { return noms[i] || "Terrain " + (i + 1); };
    var nb = Math.max(1, +t.nbTerrains || 1), d = Math.max(1, +t.dureeMatch || 10), p = Math.max(0, +t.pause || 0);
    var fin = L.planifier(t.matchs.filter(function (m) { return m.phase === "poule"; }), nb, L.minutes(t.heureDebut), d, p, nt);
    var mf = t.matchs.filter(function (m) { return m.phase === "finale"; });
    var tailles = []; mf.forEach(function (m) { var k = m.taille === 3 ? 2 : m.taille; if (tailles.indexOf(k) < 0) tailles.push(k); });
    tailles.sort(function (a, b) { return b - a; });
    if (tailles.length) fin += (+t.pauseAvantFinales || 0);
    tailles.forEach(function (k) { fin = L.planifier(mf.filter(function (m) { return (m.taille === 3 ? 2 : m.taille) === k; }).sort(function (a, b) { return b.taille - a.taille; }), nb, fin, d, p, nt); });
  }

  /* --- Tirage au sort --- */
  var animTirage = null;
  function vueAdminTirage(t) {
    var acc = equipesDe(t.id, "acceptee"), joues = t.matchs.filter(L.estJoue).length;
    var poulesHtml = function (poules, nbVisibles) {
      var vus = 0;
      return '<div class="tirage">' + poules.map(function (p) { return '<div class="tp"><h3>Poule ' + p.nom + '</h3>' + p.equipes.map(function (id) { vus++; return nbVisibles === undefined || vus <= nbVisibles ? '<div class="eq' + (animTirage && animTirage.dernier === id ? " flip" : "") + '" style="padding:10px 14px;border-bottom:1px solid var(--gris)">' + logo(equipe(id)) + '<b>' + h(equipe(id).club) + '</b></div>' : ""; }).join("") + '</div>'; }).join("") + '</div>';
    };
    var html = ongletsAdmin(t, "tirage");
    if (t.poules.length && !animTirage) {
      html += '<div class="carte" style="margin-bottom:14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="pastille p-ok">Tirage fait</span><span class="doux">' + t.poules.length + ' poules · ' + t.matchs.length + ' matchs générés' + (joues ? ' · ' + joues + ' déjà joués' : "") + '</span><span style="margin-left:auto"></span><button class="btn sec" id="refaire">Refaire le tirage</button><a class="btn" href="#/admin/t/' + t.id + '/matchs">Saisir les scores</a></div>' + poulesHtml(t.poules);
    } else {
      html += '<div class="carte" style="margin-bottom:14px"><p><b>' + acc.length + ' équipes acceptées</b> à répartir en <b>' + t.nbPoules + ' poules</b> (' + (t.chapeaux ? "par chapeaux, d'après la division : les équipes de même niveau sont séparées" : "entièrement au hasard") + '). Réglages dans l\'onglet Paramètres.</p>' +
        (acc.length < 2 ? '<div class="alerte ko" style="margin-top:10px">Il faut au moins 2 équipes acceptées.</div>' : acc.length < t.nbPoules * 2 ? '<div class="alerte" style="margin-top:10px">Peu d\'équipes pour ' + t.nbPoules + ' poules : certaines poules auront moins de 2 équipes. Réduisez le nombre de poules.</div>' : "") +
        '<div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button class="btn" id="lancer"' + (acc.length < 2 || animTirage ? " disabled" : "") + '>' + ico("des") + ' Lancer le tirage au sort</button>' + (animTirage ? '<button class="btn sec" id="passer">Passer l\'animation</button>' : "") + '</div></div>' +
        '<div class="urne' + (animTirage ? " tourne" : "") + '" id="urne"><span class="ballon-urne">' + BALLON + '</span><span class="tire" id="tire">' + (animTirage ? "" : "Prêt pour le tirage") + '</span></div><div id="pp">' + (animTirage ? poulesHtml(animTirage.poules, animTirage.n) : "") + '</div>';
    }
    cadreAdmin(t.id, html);
    if ($("#refaire")) $("#refaire").onclick = function () { confirmer(joues ? "Refaire le tirage efface les " + joues + " scores déjà saisis. Continuer ?" : "Refaire le tirage au sort ?", "Refaire").then(function (ok) { if (!ok) return; t.poules = []; t.matchs = []; t.tirageOrdre = []; sauver(); vueAdminTirage(t); }); };
    if ($("#lancer")) $("#lancer").onclick = function () {
      var r = L.tirage(acc.map(function (e) { return { id: e.id, division: e.division }; }), t.nbPoules, t.chapeaux);
      animTirage = { poules: r.poules, ordre: r.ordre, n: 0 };
      // l'ordre d'affichage suit l'ordre du tirage : on reconstruit les poules au fil de l'eau
      var vide = r.poules.map(function (p) { return { nom: p.nom, equipes: [] }; });
      animTirage.poulesFinales = r.poules; animTirage.poules = vide;
      vueAdminTirage(t); etape();
    };
    if ($("#passer")) $("#passer").onclick = function () { if (animTirage) { animTirage.vite = true; } };
    function etape() {
      var a = animTirage; if (!a) return;
      if (a.n >= a.ordre.length) { return finir(); }
      var o = a.ordre[a.n], e = equipe(o.equipe);
      a.poules.filter(function (p) { return p.nom === o.poule; })[0].equipes.push(o.equipe); a.n++; a.dernier = o.equipe;
      var ti = $("#tire"); if (ti) ti.innerHTML = h(e.club) + ' → <em>Poule ' + o.poule + '</em>' + (o.chapeau ? ' <small style="font-size:15px;color:#aab2bc">(chapeau ' + o.chapeau + ')</small>' : "");
      var pp = $("#pp"); if (pp) pp.innerHTML = poulesHtml(a.poules);
      setTimeout(etape, a.vite ? 30 : 750);
    }
    function finir() {
      t.poules = animTirage.poulesFinales; t.tirageOrdre = animTirage.ordre; animTirage = null;
      genererMatchs(t); sauver(); toast("Tirage enregistré : " + t.matchs.length + " matchs générés"); vueAdminTirage(t); confettis(200);
    }
  }

  /* --- Saisie des scores --- */
  var filtreAdmin = { etat: "" };
  function vueAdminMatchs(t) {
    if (!t.matchs.length) { cadreAdmin(t.id, ongletsAdmin(t, "matchs") + '<div class="carte vide">Faites d\'abord le tirage au sort.<br><br><a class="btn" href="#/admin/t/' + t.id + '/tirage">Aller au tirage</a></div>'); return; }
    var c = calcul(t), y = window.scrollY, foc = document.activeElement && document.activeElement.id;
    var total = t.matchs.length;
    cadreAdmin(t.id, ongletsAdmin(t, "matchs") +
      '<div class="stats"><div><b>' + c.joues + ' / ' + total + '</b><span>matchs joués</span></div><div><b>' + c.poule.filter(L.estJoue).length + ' / ' + c.poule.length + '</b><span>matchs de poule</span></div><div><b>' + c.finale.filter(L.estJoue).length + ' / ' + c.finale.length + '</b><span>phase finale</span></div><div class="txt"><b>' + STATUTS[c.statut][0] + '</b><span>étape</span></div></div>' +
      '<div class="filtres"><select id="fa-p"><option value="">Toutes les phases</option>' + t.poules.map(function (p) { return '<option value="' + p.nom + '"' + (filtreAdmin.poule === p.nom ? " selected" : "") + '>Poule ' + p.nom + '</option>'; }).join("") + (c.finale.length ? '<option value="FIN"' + (filtreAdmin.phase === "finale" ? " selected" : "") + '>Phase finale</option>' : "") + '</select><select id="fa-e"><option value="">Tous les matchs</option><option value="a"' + (filtreAdmin.etat === "a" ? " selected" : "") + '>À jouer</option><option value="j"' + (filtreAdmin.etat === "j" ? " selected" : "") + '>Joués</option></select></div>' +
      listeMatchs(t, c, true, filtreAdmin) +
      '<div class="poules" style="margin-top:20px">' + t.poules.map(function (p) { return tableClassement(t, p, c.classements[p.nom]); }).join("") + '</div>');
    window.scrollTo(0, y); if (foc && document.getElementById(foc)) document.getElementById(foc).focus();
    $("#fa-p").onchange = function () { var v = this.value; filtreAdmin.poule = v && v !== "FIN" ? v : ""; filtreAdmin.phase = v === "FIN" ? "finale" : ""; vueAdminMatchs(t); };
    $("#fa-e").onchange = function () { filtreAdmin.etat = this.value; vueAdminMatchs(t); };
    $$("[data-buts]").forEach(function (b) { b.onclick = function () { var m = t.matchs.filter(function (x) { return x.id === b.dataset.buts; })[0]; if (m) editerButs(m, function () { vueAdminMatchs(t); }); }; });
    $$("input[data-m]").forEach(function (inp) {
      inp.onchange = function () {
        var m = t.matchs.filter(function (x) { return x.id === inp.dataset.m; })[0], v = inp.value.trim();
        m[inp.dataset.c] = v === "" ? null : Math.max(0, Math.round(+v));
        if ((inp.dataset.c === "sa" || inp.dataset.c === "sb") && !(L.estJoue(m) && +m.sa === +m.sb)) { m.ta = null; m.tb = null; }
        sauver(); setTimeout(function () { vueAdminMatchs(t); }, 0);
      };
      inp.onkeydown = function (ev) { if (ev.key === "Enter") { var tous = $$("input[data-m]:not([disabled])"), i = tous.indexOf(inp); inp.blur(); if (tous[i + 1]) setTimeout(function () { var n = document.getElementById(tous[i + 1].id); if (n) n.focus(); }, 30); } };
    });
  }

  /* --- Club et données --- */
  function vueAdminDonnees() {
    var o = S.organisateur;
    cadreAdmin("donnees", '<div class="titre"><div><span class="surtitre">Réglages</span><h1>Club et données</h1></div></div>' +
      '<div class="carte"><span class="surtitre">Club organisateur</span><div class="grille g2" style="margin-top:12px"><label class="ch">Nom<input id="o-nom" value="' + h(o.nom) + '"></label><label class="ch">Nom de l\'événement<input id="o-ev" value="' + h(o.evenement || "") + '"></label><label class="ch">Sigle<input id="o-sigle" value="' + h(o.sigle) + '"></label><label class="ch">Logo<input type="file" id="o-logo" accept="image/*"></label>' + (EN_LIGNE ? '<label class="ch">Compte connecté<input readonly value="' + h(Distant.email()) + '"><small>' + (Distant.estAdmin() ? "Administrateur : les comptes se gèrent dans « Organisateurs »" : "Organisateur") + '</small></label>' : '<label class="ch">Mot de passe des organisateurs<input id="o-mdp" value="' + h(o.motDePasse) + '"><small>Démonstration seulement : la version en ligne utilisera des comptes</small></label>') + '</div></div>' +
      '<div class="carte"><span class="surtitre">Données</span><p class="doux" style="margin:8px 0 14px">' + (EN_LIGNE ? "Les données sont dans la base en ligne. Une copie dans un fichier reste utile en cas de souci (elle contient les joueurs : à garder pour vous)." : "Sauvegardez régulièrement le tournoi dans un fichier : il peut être rechargé sur un autre ordinateur.") + '</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="d-exp">Télécharger une sauvegarde</button>' + (EN_LIGNE ? "" : '<label class="btn sec">Recharger une sauvegarde<input type="file" id="d-imp" accept=".json,application/json" style="display:none"></label><button class="btn sec" id="d-ex">Charger l\'exemple (3 tournois)</button><button class="btn rouge" id="d-raz">Tout effacer</button>') + '</div></div>');
    if (EN_LIGNE) { ["#o-nom", "#o-ev", "#o-sigle"].forEach(function (s) { $(s).onchange = function () { o.nom = $("#o-nom").value.trim() || o.nom; o.sigle = $("#o-sigle").value.trim() || o.sigle; o.evenement = $("#o-ev").value.trim(); sauver().then(function (ok) { if (ok) toast("Enregistré"); }); }; });
      $("#o-logo").onchange = function () { var f = this.files[0]; if (f) redimLogo(f).then(function (d) { o.logo = d; sauver(); vueAdminDonnees(); }); };
      $("#d-exp").onclick = function () { telecharger("tournois-fcpp-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(S, null, 1), "application/json"); };
      return; }
    var maj = function () { o.nom = $("#o-nom").value.trim() || o.nom; o.sigle = $("#o-sigle").value.trim() || o.sigle; o.evenement = $("#o-ev").value.trim(); o.motDePasse = $("#o-mdp").value || o.motDePasse; sauver(); toast("Enregistré"); };
    ["#o-nom", "#o-ev", "#o-sigle", "#o-mdp"].forEach(function (s) { $(s).onchange = maj; });
    $("#o-logo").onchange = function () { var f = this.files[0]; if (f) redimLogo(f).then(function (d) { o.logo = d; sauver(); vueAdminDonnees(); }); };
    $("#d-exp").onclick = function () { telecharger("tournois-fcpp-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(S, null, 1), "application/json"); };
    $("#d-imp").onchange = function () { var f = this.files[0]; if (!f) return; var fr = new FileReader(); fr.onload = function () { try { var d = JSON.parse(fr.result); if (!d.tournois || !d.equipes) throw 0; confirmer("Remplacer toutes les données actuelles par cette sauvegarde ?", "Remplacer").then(function (ok) { if (ok) { S = d; sauver(); toast("Sauvegarde rechargée"); route(); } }); } catch (e) { toast("Fichier de sauvegarde invalide"); } }; fr.readAsText(f); };
    $("#d-ex").onclick = function () { confirmer("Remplacer les données actuelles par l'exemple (3 tournois U11, U13, U15 avec des clubs inventés) ?", "Charger").then(function (ok) { if (ok) { S = exempleComplet(); sauver(); toast("Exemple chargé"); location.hash = "#/admin"; } }); };
    $("#d-raz").onclick = function () { confirmer("Effacer tous les tournois, inscriptions et résultats de ce navigateur ?", "Tout effacer").then(function (ok) { if (ok) { S = D.etatVide(); sauver(); location.hash = "#/admin"; } }); };
  }

  /* Comptes organisateurs (en ligne, administrateur) : la création passe par la fonction serveur « organisateurs ». */
  function vueAdminComptes() {
    if (!EN_LIGNE || !Distant.estAdmin()) return vueAdminAccueil();
    cadreAdmin("comptes", '<div class="titre"><div><span class="surtitre">Réglages</span><h1>Organisateurs</h1></div></div>' +
      '<div class="carte"><span class="surtitre">Nouveau compte</span><form id="f-cpt" class="grille g2" style="margin-top:12px" autocomplete="off">' +
      '<label class="ch">Nom affiché<input id="c-nom" maxlength="80" placeholder="Prénom Nom"></label>' +
      '<label class="ch">Identifiant<input id="c-id" maxlength="30" autocapitalize="off" spellcheck="false" placeholder="ex. jdupont"><small>3 à 30 caractères : lettres sans accent, chiffres, point, tiret</small></label>' +
      '<label class="ch">Mot de passe<input id="c-mdp" type="password" autocomplete="new-password"><small>8 caractères au moins, à transmettre à la personne</small></label>' +
      '<p class="doux" style="grid-column:1/-1;font-size:13.5px">Le compte créé est <b>organisateur</b> : il gère tournois, inscriptions, tirages et scores. Vous seul restez administrateur et gérez les comptes.</p>' +
      '<div class="erreur" id="c-err" style="grid-column:1/-1"></div><div style="grid-column:1/-1"><button class="btn" id="c-ok">Créer le compte</button></div></form></div>' +
      '<div class="carte"><span class="surtitre">Comptes</span><div id="c-liste" class="doux" style="margin-top:10px">Chargement…</div></div>');
    function lister() {
      Distant.comptes("lister").then(function (r) {
        var el = $("#c-liste"); if (!el) return; el.className = "";
        el.innerHTML = '<div style="overflow-x:auto"><table class="cl comptes"><thead><tr><th>Nom</th><th>Connexion</th><th>Rôle</th><th>Dernière connexion</th><th></th></tr></thead><tbody>' + r.liste.map(function (c) {
          var nom = c.nom || c.identifiant || c.email || "";
          return '<tr><td><b>' + h(nom) + '</b>' + (c.moi ? ' <span class="pastille p-ok">vous</span>' : "") + '</td><td>' + h(c.identifiant || c.email || "") + '</td><td>' + (c.role === "admin" ? "Administrateur" : "Organisateur") + '</td>' +
            '<td class="doux">' + (c.derniere ? h(new Date(c.derniere).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })) : "jamais") + '</td>' +
            '<td style="white-space:nowrap;text-align:right"><button class="btn sec petit" data-cmdp="' + h(c.user_id) + '" data-nom="' + h(nom) + '">Nouveau mot de passe</button>' +
            (c.moi ? "" : ' <button class="btn rouge petit" data-csup="' + h(c.user_id) + '" data-nom="' + h(nom) + '" title="Supprimer">' + ico("poubelle") + '</button>') + '</td></tr>';
        }).join("") + '</tbody></table></div>';
        $$("[data-cmdp]").forEach(function (b) { b.onclick = function () {
          boite("Nouveau mot de passe", '<p>Pour <b>' + h(b.dataset.nom) + '</b> (8 caractères au moins) :</p><input type="password" autocomplete="new-password" style="width:100%;margin-top:8px">', [{ t: "Annuler", cls: "sec", v: false }, { t: "Changer", v: "champ" }]).then(function (mdp) {
            if (!mdp) return; if (mdp.length < 8) { toast("Mot de passe trop court (8 caractères au moins)"); return; }
            Distant.comptes("mdp", { user_id: b.dataset.cmdp, mdp: mdp }).then(function () { toast("Mot de passe changé"); }, function (e) { toast(e.message); });
          });
        }; });
        $$("[data-csup]").forEach(function (b) { b.onclick = function () {
          confirmer("Supprimer le compte de « " + b.dataset.nom + " » ? La personne ne pourra plus se connecter.", "Supprimer").then(function (ok) {
            if (!ok) return;
            Distant.comptes("supprimer", { user_id: b.dataset.csup }).then(function () { toast("Compte supprimé"); lister(); }, function (e) { toast(e.message); });
          });
        }; });
      }, function (e) { var el = $("#c-liste"); if (el) el.textContent = "Impossible de charger les comptes : " + e.message; });
    }
    $("#f-cpt").onsubmit = function (ev) {
      ev.preventDefault(); var err = $("#c-err"), b = $("#c-ok"); err.textContent = "";
      var id = $("#c-id").value.trim().toLowerCase(), mdp = $("#c-mdp").value;
      if (!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(id)) { err.textContent = "Identifiant : 3 à 30 caractères, lettres sans accent, chiffres, point, tiret."; return; }
      if (mdp.length < 8) { err.textContent = "Mot de passe : 8 caractères au moins."; return; }
      b.disabled = true; b.textContent = "Création…";
      Distant.comptes("creer", { identifiant: id, mdp: mdp, nom: $("#c-nom").value.trim() }).then(function () {
        toast("Compte « " + id + " » créé"); $("#f-cpt").reset(); b.disabled = false; b.textContent = "Créer le compte"; lister();
      }, function (e) { err.textContent = e.message; b.disabled = false; b.textContent = "Créer le compte"; });
    };
    lister();
  }

  /* L'exemple : le U15 a déjà son tirage, toute la phase de poules jouée sauf 2 matchs. */
  function exempleComplet() {
    var e = D.exemple(), t = e.tournois.filter(function (x) { return x.id === "tu15"; })[0];
    if (!t) return e;
    var acc = e.equipes.filter(function (q) { return q.tournoi === t.id && q.statut === "acceptee"; });
    var s0 = S; S = e;
    var n = 7, rnd = function () { n = (n * 9301 + 49297) % 233280; return n / 233280; };
    var r = L.tirage(acc.map(function (q) { return { id: q.id, division: q.division }; }), t.nbPoules, t.chapeaux, rnd);
    t.poules = r.poules; t.tirageOrdre = r.ordre; genererMatchs(t);
    var mp = t.matchs.filter(function (m) { return m.phase === "poule"; });
    mp.forEach(function (m, i) { if (i < mp.length - 2) { m.sa = Math.floor(rnd() * 4); m.sb = Math.floor(rnd() * 3); } });
    S = s0; return e;
  }

  /* ---------- Routage ---------- */
  document.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href="#/admin/nouveau"]');
    if (!a) return;
    ev.preventDefault();
    if (!adminOk) { location.hash = "#/admin"; return; }
    var cat = D.CATEGORIES[S.tournois.length % 6 + 2], t = D.tournoiParDefaut(cat);
    S.tournois.push(t); sauver(); location.hash = "#/admin/t/" + t.id + "/parametres";
  });
  function route() {
    var p = (location.hash || "#/").slice(2).split("/");
    if (p[0] === "" || p[0] === undefined) return vueAccueil();
    if (p[0] === "t") return vueTournoi(p[1], p[2]);
    if (p[0] === "inscription") return p[1] ? vueInscription(p[1]) : choisirTournoi();
    if (p[0] === "merci") return vueMerci(p[1]);
    if (p[0] === "admin") {
      if (!adminOk) return connexion();
      if (p[1] === "sortie") { adminOk = false; try { sessionStorage.removeItem("fcpp-admin"); } catch (e) {} if (EN_LIGNE) { Distant.deconnexion().then(function () { return Distant.charger(); }).then(function (n) { S = n; location.hash = "#/"; route(); }); return; } location.hash = "#/"; return; }
      if (p[1] === "nouveau") { location.replace(location.href.split("#")[0] + "#/admin"); return; }
      if (p[1] === "donnees") return vueAdminDonnees();
      if (p[1] === "comptes") return vueAdminComptes();
      if (p[1] === "t") { var tt = tournoi(p[2]); if (!tt) return vueIntrouvable(); var o = p[3] || "inscriptions"; return o === "parametres" ? vueAdminParametres(tt) : o === "tirage" ? vueAdminTirage(tt) : o === "matchs" ? vueAdminMatchs(tt) : vueAdminInscriptions(tt); }
      return vueAdminAccueil();
    }
    vueIntrouvable();
  }
  window.addEventListener("hashchange", route);
  /* Un autre onglet a modifié les données (ex. : scores saisis à côté) : la page publique se met à jour. */
  if (!EN_LIGNE) window.addEventListener("storage", function (ev) { if (ev.key && ev.key.indexOf("tournoi-fcpp") === 0) { S = D.Stockage.charger(); var hh = location.hash; if (hh.indexOf("#/admin") !== 0 && hh.indexOf("#/inscription") !== 0) route(); } });
  if (EN_LIGNE) {
    app.innerHTML = '<div class="chargement"><img src="assets/logo.png" alt=""><svg class="ch-ballon" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#fff" stroke="#1b1f24" stroke-width="2.5"/><path d="M20 11l7 5-3 8h-8l-3-8z" fill="#1b1f24"/></svg><span>Chargement…</span></div>';
    Distant.charger().then(function (n) { S = n; adminOk = Distant.estOrganisateur(); route(); Distant.ecouter(recharger); },
      function (e) { app.innerHTML = '<div class="w" style="padding:40px 16px"><div class="carte vide">Impossible de joindre la base de données.<br><small>' + h(e && e.message) + '</small><br><br><button class="btn" onclick="location.reload()">Réessayer</button></div></div>'; });
  } else {
    if (!S.tournois.length && !localStorage.getItem("tournoi-fcpp-vu2")) { S = exempleComplet(); sauver(); try { localStorage.setItem("tournoi-fcpp-vu2", "1"); } catch (e) {} }
    route();
  }
})();
