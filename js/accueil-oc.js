/* © 2026 Oussama Fertini. Tous droits réservés. Utilisation réservée au FC Pays de Palluau (voir LICENSE). */
/* Accueil « Orange club » : intro « Sortie du tunnel » (on avance dans le tunnel sous les flashs, le speaker
   annonce les équipes, flash blanc, puis le stade au coucher du soleil, tribunes et feu d'artifice),
   puis tournois, derniers scores, étapes et podium.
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
  function butsAcc(m) {
    if (!m.buts || !m.buts.length) return "";
    var col = function (c) { return m.buts.filter(function (b) { return b.c === c; }).map(function (b) { return "<span>" + (b.k ? '<i class="carton ' + b.k + '"></i>' : "") + h(b.t) + "</span>"; }).join(""); };
    return '<div class="oc-bu"><div>' + col("a") + '</div><div>' + col("b") + '</div></div>';
  }
  function blason(nom, logo) { return logo ? '<img class="os-ecu" src="' + h(logo) + '" alt="">' : '<i>' + h(ini(nom)) + '</i>'; }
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
    var infos = [d.cats, d.dateTxt, d.lieu].filter(Boolean).join(" · ");
    var r = '<div class="oc' + (d.dejaVu ? " deja" : "") + '">' +
      /* intro : sortie du tunnel puis le stade */
      '<section class="os"><div class="os-tun"><div class="os-sortie"><div class="os-tapis"></div><div class="os-bout"></div></div>' +
      '<div class="os-voix"><small>Le speaker</small><p>Mesdames et messieurs…<br><em>les équipes entrent sur le terrain !</em></p></div></div>' +
      '<div class="os-stade"><div class="os-soleil"></div><div class="os-gradins"><div class="os-rang"></div><div class="os-rang"></div><div class="os-rang"></div></div><div class="os-gazon"></div><canvas class="os-feux"></canvas></div><div class="os-blanc"></div>' +
      '<div class="os-fin"><div class="os-plaque"><img class="os-logo" src="' + logo + '" alt="Logo du ' + h(d.nom) + '">' +
      '<h1>' + h(tete) + (suite ? ' <em>' + h(suite) + '</em>' : "") + '</h1>' +
      (infos ? '<p class="os-inf">' + h(infos) + '</p>' : "") +
      '<div class="os-lg">' + (d.prochain ? '<div class="os-rb oc-rb" data-date="' + h(d.prochain) + '"><div><b data-u="j">–</b><span>jours</span></div><div><b data-u="h">–</b><span>heures</span></div><div><b data-u="m">–</b><span>min</span></div><div><b data-u="s">–</b><span>sec</span></div></div>' : "") +
      '<div class="os-act"><a class="btn" href="' + h(d.lienInscription) + '">Inscrire mon club</a>' + (d.lienDirect ? '<a class="btn blanc" href="' + h(d.lienDirect) + '">Résultats en direct</a>' : "") + '</div></div></div></div>' +
      '<a class="os-defile" href="#" aria-label="Voir la suite">' + BALLE + '</a><button class="os-passer" type="button">Passer l\'intro ›</button></section>' +
      /* tournois */
      '<section class="oc-sec oc-rv"><div class="oc-tt"><h2>Les tournois</h2><span>' + (d.nbTournois ? d.nbTournois + " catégorie" + (d.nbTournois > 1 ? "s" : "") : "Bientôt") + '</span></div>' +
      (d.nbTournois ? '<div class="tournois">' + d.cartesHtml + '</div>' : '<div class="carte vide">Les tournois seront publiés ici très bientôt.' + (d.adminOk ? '<div style="margin-top:12px"><a class="btn" href="#/admin">Créer un tournoi</a></div>' : "") + '</div>') + '</section>';
    /* derniers scores */
    if (d.matchs.length) {
      r += '<section class="oc-sec oc-rv"><div class="oc-tt"><h2>' + (d.matchs.some(function (m) { return m.live; }) ? "En direct" : "Derniers scores") + '</h2>' + (d.lienDirect ? '<a href="' + h(d.lienDirect) + '">Tout voir ›</a>' : "") + '</div><div class="oc-scores">' +
        d.matchs.slice(0, 4).map(function (m) {
          var sa = m.sa === "" || m.sa == null ? "–" : m.sa, sb = m.sb === "" || m.sb == null ? "–" : m.sb;
          return '<div class="oc-m' + (m.live ? " live" : "") + '"><div class="oc-mi"><span>' + h(m.cat) + '</span><span>' + (m.live ? "● En cours" : "Terminé") + '</span></div>' +
            '<div class="oc-me">' + blason(m.a, m.la) + h(m.a) + '</div><div class="oc-ms">' + h(sa) + ' – ' + h(sb) + '</div><div class="oc-me">' + blason(m.b, m.lb) + h(m.b) + '</div>' + butsAcc(m) + '</div>';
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
      var p = d.podium.noms, lp = d.podium.logos || [], ep = function (k) { return '<span class="oc-pe">' + blason(p[k], lp[k]) + '</span><span>' + h(p[k] || "?") + '</span>'; };
      r += '<section class="oc-sec oc-rv"><div class="oc-pod"><div class="oc-tt"><h2>Champions ' + h(d.podium.cat) + '</h2></div><div class="oc-marches">' +
        '<div class="m2">' + ep(1) + '<b>2</b></div><div class="m1">' + ep(0) + '<b>1</b></div><div class="m3">' + ep(2) + '<b>3</b></div></div></div></section>';
    }
    /* appel à s'inscrire */
    r += '<section class="oc-sec oc-rv"><div class="oc-appel"><img src="' + logo + '" alt=""><div><h2>Ton club veut jouer ?</h2><p>Inscriptions en ligne, réponse des organisateurs sur le site.</p></div><a class="btn" href="' + h(d.lienInscription) + '">Inscrire mon club</a></div></section></div>';
    return r;
  }

  function monter() {
    demonter();
    var root = $(".oc"); if (!root) return;
    var timers = [], io = null, os = $(".os", root), deja = root.classList.contains("deja");
    var calme = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    try { sessionStorage.setItem("oc-intro", "1"); } catch (e) {}
    /* hauteur : tout l'écran sous la barre du haut */
    /* (mesures à l'écran divisées par le zoom du site sur téléphone) */
    function hauteur() {
      var r = os.getBoundingClientRect(), z = os.offsetHeight ? r.height / os.offsetHeight : 1, bas = $("nav.bas"), hb = bas && getComputedStyle(bas).display !== "none" ? bas.getBoundingClientRect().height : 0;
      os.style.height = Math.max(520, (window.innerHeight - (r.top + window.scrollY) - hb) / z) + "px";
    }
    hauteur(); window.addEventListener("resize", hauteur);
    /* intro : lettres du speaker, flashs des photographes, bouton Passer */
    var n = 0;
    $$(".os-voix p, .os-voix em", root).forEach(function (el) {
      Array.prototype.slice.call(el.childNodes).forEach(function (nd) {
        if (nd.nodeType !== 3) return;
        var f = document.createElement("span");
        f.innerHTML = nd.textContent.split(" ").map(function (mot) { return mot ? '<span class="os-w">' + mot.split("").map(function (c) { return '<span class="os-l" style="--d:' + (.35 + (n++) * .02).toFixed(2) + 's">' + h(c) + '</span>'; }).join("") + '</span>' : ""; }).join(" ");
        el.replaceChild(f, nd);
      });
    });
    var so = $(".os-sortie", root);
    for (var k = 6; k >= 0; k--) {
      var a = document.createElement("div"), w = 44 + k * 26, hh = 34 + k * 20; a.className = "os-ann";
      a.style.cssText = "width:" + w + "cqmin;height:" + hh + "cqmin;border-width:" + (8 + k * 3) + "cqmin;border-color:" + ["#15181d", "#1a1e24"][k % 2];
      so.appendChild(a);
      var l = document.createElement("div"); l.className = "os-lampe"; l.style.top = "calc(55% - " + (hh / 2 + 4 + k * 1.5) + "cqmin)"; l.style.transform = "scale(" + (1 + k * .35) + ")"; so.appendChild(l);
    }
    if (!deja && !calme) {
      var t0 = Date.now();
      timers.push(setInterval(function () {
        if (Date.now() - t0 > 3900) return;
        var f = document.createElement("span"); f.className = "os-ph"; f.style.left = (Math.random() < .5 ? 3 + Math.random() * 25 : 72 + Math.random() * 25) + "%"; f.style.top = (25 + Math.random() * 55) + "%";
        $(".os-tun", root).appendChild(f); setTimeout(function () { f.remove(); }, 400);
      }, 110));
    }
    function finir() { $$(".os *", root).forEach(function (e) { (e.getAnimations ? e.getAnimations() : []).forEach(function (an) { if (an.effect && an.effect.getTiming().iterations !== Infinity) try { an.finish(); } catch (x) {} }); }); }
    $(".os-passer", root).addEventListener("click", finir);
    $(".os-defile", root).addEventListener("click", function (e) { e.preventDefault(); var s = $(".oc-sec", root); if (s) window.scrollTo({ top: s.getBoundingClientRect().top + window.scrollY - ($(".top") ? $(".top").getBoundingClientRect().height : 60), behavior: "smooth" }); });
    /* supporters dans les tribunes */
    var peaux = ["#e9c4a0", "#c68c5f", "#8d5a3b", "#f3d3b5"], maillots = ["#f26a1b", "#f26a1b", "#fff", "#1b1f24", "#3a3f47", "#ff8a3d"], nb = Math.ceil(os.offsetWidth / (os.offsetHeight < os.offsetWidth ? os.offsetHeight : os.offsetWidth) * 46);
    $$(".os-rang", root).forEach(function (r) { var t = ""; for (var i = 0; i < nb; i++) t += '<div class="os-fan" style="animation-delay:-' + Math.random().toFixed(2) + 's"><i style="background:' + peaux[i % 4] + '"></i><b style="background:' + maillots[Math.floor(Math.random() * 6)] + '"></b></div>'; r.innerHTML = t; });
    /* feu d'artifice : quelques secondes seulement */
    if (!calme) {
      var cv = $(".os-feux", root), cx = cv.getContext("2d"), parts = [], W, H, vivant = true, debut = Date.now() + (deja ? 0 : 4200), fin = debut + (deja ? 2500 : 6000);
      var taille = function () { W = cv.width = cv.offsetWidth; H = cv.height = cv.offsetHeight; }; taille(); window.addEventListener("resize", taille);
      var tir = function () { var x = W * (.15 + Math.random() * .7), y = H * (.08 + Math.random() * .3), col = ["#f26a1b", "#fff", "#ffcf5a", "#ff8a3d"][Math.floor(Math.random() * 4)], v0 = Math.max(.7, W / 700);
        for (var i = 0; i < 60; i++) { var an = Math.PI * 2 * i / 60, v = (1.5 + Math.random() * 3) * v0; parts.push({ x: x, y: y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, v: 1, c: col }); } };
      (function boucle() {
        if (!vivant) return; var t = Date.now();
        cx.globalCompositeOperation = "destination-out"; cx.fillStyle = "rgba(0,0,0,.22)"; cx.fillRect(0, 0, W, H); cx.globalCompositeOperation = "lighter";
        parts = parts.filter(function (p) { p.x += p.vx; p.y += p.vy; p.vy += .045; p.vx *= .985; p.v -= .012; if (p.v <= 0) return false; cx.fillStyle = p.c; cx.globalAlpha = p.v; cx.beginPath(); cx.arc(p.x, p.y, 2.4, 0, 7); cx.fill(); return true; });
        cx.globalAlpha = 1; if (t > debut && t < fin && Math.random() < .07) tir();
        if (t < fin + 3000) requestAnimationFrame(boucle);
      })();
      nettoyages.push(function () { vivant = false; window.removeEventListener("resize", taille); });
    }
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
    nettoyages.push(function () { timers.forEach(clearInterval); if (io) io.disconnect(); window.removeEventListener("resize", hauteur); });
  }
  function demonter() { nettoyages.forEach(function (f) { try { f(); } catch (e) {} }); nettoyages = []; }
  return { html: html, monter: monter, demonter: demonter };
})();
