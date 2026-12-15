/* © 2026 Oussama Fertini. Tous droits réservés. Utilisation réservée au FC Pays de Palluau (voir LICENSE). */
/* Accueil « Orange club » : intro « Coup d'envoi » (le ballon arrive, frappe le centre, le logo jaillit,
   les lettres tombent), puis tournois, derniers scores, étapes et podium.
   app.js appelle AccueilOC.html(donnees) puis AccueilOC.monter(), et AccueilOC.demonter()
   avant chaque nouvelle page (arrêt des minuteurs et des écouteurs). */
window.AccueilOC = (function () {
  "use strict";
  var nettoyages = [];
  function h(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function court(n) { return String(n || "").replace(/^(AS|FC|ES|US|SC|AJ|JS|ASC|AC|CS)\s+/i, ""); }
  function ini(n) { var m = court(n).split(/[\s-]+/).filter(Boolean); return ((m[0] || "?")[0] + (m[1] ? m[1][0] : (m[0] || "")[1] || "")).toUpperCase(); }
  var BALLE = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#fff" stroke="#1b1f24" stroke-width="1.5"/><polygon points="20,12 27,17 24.5,25 15.5,25 13,17" fill="#1b1f24"/><path d="M20 12V3M27 17l8-3M24.5 25l5 7M15.5 25l-5 7M13 17l-8-3" stroke="#1b1f24" stroke-width="1.5"/></svg>';
  var ICO = {
    stylo: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/>',
    coche: '<path d="M20 6 9 17l-5-5"/>',
    des: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.2"/><circle cx="15.5" cy="15.5" r="1.2"/><circle cx="15.5" cy="8.5" r="1.2"/><circle cx="8.5" cy="15.5" r="1.2"/>',
    direct: '<circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19 5a10 10 0 0 1 0 14M5 19A10 10 0 0 1 5 5"/>'
  };
  function ico(n) { return '<svg class="ico" viewBox="0 0 24 24">' + ICO[n] + '</svg>'; }

  function html(d) {
    var logo = h(d.logo), mots = String(d.evenement || d.nom).split(" "), tete = mots.shift(), suite = mots.join(" ");
    var lettres = tete.split("").map(function (c, i) { return '<span class="l" style="--i:' + i + '">' + h(c) + '</span>'; }).join("");
    var infos = [d.cats, d.dateTxt, d.lieu].filter(Boolean).join(" · ");
    var r = '<div class="oc' + (d.dejaVu ? " deja" : "") + '">' +
      /* bandeau + coup d'envoi */
      '<section class="oc-hero"><div class="oc-rayons"></div><div class="oc-onde"></div><div class="oc-onde b"></div><div class="oc-ballon">' + BALLE + '</div>' +
      '<div class="oc-final"><img class="oc-logo" src="' + logo + '" alt="Logo du ' + h(d.nom) + '">' +
      '<h1>' + lettres + (suite ? '<em class="oc-v" style="--d:1.7s">' + h(suite) + '</em>' : "") + '</h1>' +
      (infos ? '<p class="oc-infos oc-v" style="--d:1.9s">' + h(infos) + '</p>' : "") +
      (d.prochain ? '<div class="oc-rb oc-v" style="--d:2.05s" data-date="' + h(d.prochain) + '"><div><b data-u="j">–</b><span>jours</span></div><div><b data-u="h">–</b><span>heures</span></div><div><b data-u="m">–</b><span>min</span></div><div><b data-u="s">–</b><span>sec</span></div></div>' : "") +
      '<div class="oc-act oc-v" style="--d:2.2s"><a class="btn" href="' + h(d.lienInscription) + '">Inscrire mon club</a>' + (d.lienDirect ? '<a class="btn blanc" href="' + h(d.lienDirect) + '">Résultats en direct</a>' : "") + '</div></div></section>' +
      /* tournois */
      '<section class="oc-sec oc-rv"><div class="oc-tt"><h2>Les tournois</h2><span>' + (d.nbTournois ? d.nbTournois + " catégorie" + (d.nbTournois > 1 ? "s" : "") : "Bientôt") + '</span></div>' +
      (d.nbTournois ? '<div class="tournois">' + d.cartesHtml + '</div>' : '<div class="carte vide">Les tournois seront publiés ici très bientôt.' + (d.adminOk ? '<div style="margin-top:12px"><a class="btn" href="#/admin">Créer un tournoi</a></div>' : "") + '</div>') + '</section>';
    /* derniers scores */
    if (d.matchs.length) {
      r += '<section class="oc-sec oc-rv"><div class="oc-tt"><h2>' + (d.matchs.some(function (m) { return m.live; }) ? "En direct" : "Derniers scores") + '</h2>' + (d.lienDirect ? '<a href="' + h(d.lienDirect) + '">Tout voir ›</a>' : "") + '</div><div class="oc-scores">' +
        d.matchs.slice(0, 4).map(function (m) {
          var sa = m.sa === "" || m.sa == null ? "–" : m.sa, sb = m.sb === "" || m.sb == null ? "–" : m.sb;
          return '<div class="oc-m' + (m.live ? " live" : "") + '"><div class="oc-mi"><span>' + h(m.cat) + '</span><span>' + (m.live ? "● En cours" : "Terminé") + '</span></div>' +
            '<div class="oc-me"><i>' + h(ini(m.a)) + '</i>' + h(m.a) + '</div><div class="oc-ms">' + h(sa) + ' – ' + h(sb) + '</div><div class="oc-me"><i>' + h(ini(m.b)) + '</i>' + h(m.b) + '</div></div>';
        }).join("") + '</div></section>';
    }
    /* étapes */
    r += '<section class="oc-sec oc-rv"><div class="oc-tt"><h2>Comment ça marche</h2></div><div class="oc-etapes">' +
      [["stylo", "Inscris ton club", "Nom, logo, division et liste des joueurs : quelques minutes suffisent."],
       ["coche", "Validation", "Les organisateurs acceptent les équipes. La réponse s'affiche sur le site."],
       ["des", "Tirage au sort", "Les poules se forment par chapeaux ou au hasard, devant tout le monde."],
       ["direct", "Résultats en direct", "Chaque score saisi au bord du terrain apparaît aussitôt sur tous les téléphones."]].map(function (e, i) {
        return '<div class="oc-e" style="--i:' + i + '"><b>' + (i + 1) + '</b>' + ico(e[0]) + '<h3>' + e[1] + '</h3><p>' + e[2] + '</p></div>';
      }).join("") + '</div></section>';
    /* podium */
    if (d.podium) {
      var p = d.podium.noms;
      r += '<section class="oc-sec oc-rv"><div class="oc-pod"><div class="oc-tt"><h2>Champions ' + h(d.podium.cat) + '</h2></div><div class="oc-marches">' +
        '<div class="m2"><span>' + h(p[1] || "?") + '</span><b>2</b></div><div class="m1"><span>' + h(p[0] || "?") + '</span><b>1</b></div><div class="m3"><span>' + h(p[2] || "?") + '</span><b>3</b></div></div></div></section>';
    }
    /* appel à s'inscrire */
    r += '<section class="oc-sec oc-rv"><div class="oc-appel"><img src="' + logo + '" alt=""><div><h2>Ton club veut jouer ?</h2><p>Inscriptions en ligne, réponse des organisateurs sur le site.</p></div><a class="btn" href="' + h(d.lienInscription) + '">Inscrire mon club</a></div></section></div>';
    return r;
  }

  function monter() {
    demonter();
    var root = $(".oc"); if (!root) return;
    var timers = [], io = null;
    try { sessionStorage.setItem("oc-intro", "1"); } catch (e) {}
    /* compte à rebours */
    var rb = $(".oc-rb", root);
    if (rb) {
      var cible = new Date(rb.dataset.date).getTime(), deux = function (x) { return (x < 10 ? "0" : "") + x; };
      var tic = function () { var s = Math.max(0, Math.floor((cible - Date.now()) / 1000)); $('[data-u="j"]', rb).textContent = Math.floor(s / 86400); $('[data-u="h"]', rb).textContent = deux(Math.floor(s % 86400 / 3600)); $('[data-u="m"]', rb).textContent = deux(Math.floor(s % 3600 / 60)); $('[data-u="s"]', rb).textContent = deux(s % 60); };
      tic(); timers.push(setInterval(tic, 1000));
    }
    /* apparitions au défilement */
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("vu"); io.unobserve(e.target); } }); }, { threshold: .15 });
      $$(".oc-rv", root).forEach(function (e) { io.observe(e); });
    } else $$(".oc-rv", root).forEach(function (e) { e.classList.add("vu"); });
    nettoyages.push(function () { timers.forEach(clearInterval); if (io) io.disconnect(); });
  }
  function demonter() { nettoyages.forEach(function (f) { try { f(); } catch (e) {} }); nettoyages = []; }
  return { html: html, monter: monter, demonter: demonter };
})();
