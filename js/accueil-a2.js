/* © 2026 Oussama Fertini. Tous droits réservés. Utilisation réservée au FC Pays de Palluau (voir LICENSE). */
/* Accueil « A2 » : entrée des joueurs par le tunnel, puis le ballon suit le défilement
   le long d'un trait de craie, à travers les étapes du tournoi.
   app.js appelle AccueilA2.html(donnees) puis AccueilA2.monter(), et AccueilA2.demonter()
   avant chaque nouvelle page (arrêt des minuteurs, du son et des écouteurs). */
window.AccueilA2 = (function () {
  "use strict";
  var nettoyages = [];
  function h(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function court(n) { return String(n || "").replace(/^(AS|FC|ES|US|SC|AJ|JS|ASC|AC|CS)\s+/i, ""); }
  var BALLE = '<svg id="balle" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#fff" stroke="#222" stroke-width="1.5"/><polygon points="20,12 27,17 24.5,25 15.5,25 13,17" fill="#222"/><path d="M20 12V3M27 17l8-3M24.5 25l5 7M15.5 25l-5 7M13 17l-8-3" stroke="#222" stroke-width="1.5"/></svg>';
  var COUPE = '<svg viewBox="0 0 100 120" aria-hidden="true"><path d="M25 10h50v22c0 26-12 40-25 42c-13-2-25-16-25-42z" fill="#ffb02e"/><path d="M25 16c-14 0-18 10-14 20s12 12 16 12M75 16c14 0 18 10 14 20s-12 12-16 12" fill="none" stroke="#ffb02e" stroke-width="6"/><rect x="43" y="74" width="14" height="18" fill="#e89a14"/><rect x="28" y="92" width="44" height="14" rx="3" fill="#ff6a13"/><path d="M33 18h8v30c-5-6-8-16-8-30z" fill="#fff" opacity=".5"/></svg>';
  var EXEMPLES = ["Palluau", "Aizenay", "Challans", "Legé", "Apremont", "Mache"];

  /* ---------------- Construction de la page ---------------- */
  function html(d) {
    var logo = h(d.logo), titre = (d.evenement || d.nom).split(" "), fin = titre.splice(titre.length > 2 ? 1 : titre.length - 1).join(" ");
    var pub1 = [d.evenement, d.nom, d.cats, d.dateTxt].filter(Boolean).map(h).join(" <span>⚽</span> ");
    var pub2 = ["Allez " + court(d.nom), "Inscriptions en ligne", "Résultats en direct"].map(h).join(" <span>★</span> ");
    var clubs = (d.clubs.length >= 4 ? d.clubs.slice(0, 6).map(court) : EXEMPLES);
    var mtx = d.matchs.length ? d.matchs.slice(0, 3) : [{ a: "Palluau", b: "Aizenay", sa: 1, sb: 1, cat: "U13", ex: 1 }, { a: "Challans", b: "Legé", sa: 0, sb: 0, cat: "U11", ex: 1 }, { a: "Apremont", b: "Mache", sa: 2, sb: 2, cat: "U15", ex: 1 }];
    var pod = d.podium || { cat: "", noms: ["?", "?", "?"] };
    var r = '<div class="a2' + (d.dejaVu ? " deja" : "") + '">' +
      /* tunnel + stade */
      '<section class="tunnel"><div class="sortie"><div class="sol"></div><div class="lumiere"></div><div class="marcheurs"></div></div>' +
      '<div class="voix">Mesdames et messieurs… les équipes entrent sur le terrain</div>' +
      '<div class="stade"><div class="soleil"></div><div class="gradins"><div class="rang"></div><div class="rang"></div></div><div class="gazon"></div><canvas id="feux"></canvas>' +
      '<div class="titrehero"><img src="' + logo + '" alt="Logo du ' + h(d.nom) + '"><h1>' + h(titre.join(" ")) + '<br><span>' + h(fin) + '</span></h1>' +
      '<p>' + h([d.cats, d.dateTxt, d.lieu].filter(Boolean).join(" · ")) + '</p>' +
      (d.prochain ? '<div class="rbs" data-date="' + h(d.prochain) + '"><div><b data-u="j">–</b><span>jours</span></div><div><b data-u="h">–</b><span>heures</span></div><div><b data-u="m">–</b><span>min</span></div><div><b data-u="s">–</b><span>sec</span></div></div>' : "") +
      '<div class="hacts"><a class="btn" href="' + h(d.lienInscription) + '">Inscrire mon club</a>' + (d.lienDirect ? '<a class="btn b" href="' + h(d.lienDirect) + '">Résultats en direct</a>' : "") + '</div></div>' +
      '<div class="defiler">Suivez le ballon<i></i></div></div>' +
      '<div class="flash-blanc"></div><a class="passer" role="button">Passer l\'intro ›</a>' +
      '<a class="son" role="button" title="Ambiance de stade"><em>🔈</em> <span>Ambiance</span></a></section>' +
      /* parcours */
      '<div class="parcours"><svg id="trace" preserveAspectRatio="none" aria-hidden="true"><path class="fond"/><path class="craie"/></svg>' + BALLE +
      /* 01 inscription */
      '<section class="etape"><div class="texte revele"><div class="nume">01</div><h2>Inscris <span>ton club</span></h2>' +
      '<p>Nom, logo, département, division, liste des joueurs : quelques minutes et c\'est envoyé. Les organisateurs valident ta demande et tu retrouves la réponse sur le site.</p>' +
      '<a class="btn" href="' + h(d.lienInscription) + '">Inscrire mon club</a></div>' +
      '<div class="fiche revele"><div class="lg"><div class="ecusson"><img src="' + logo + '" alt=""></div><div style="flex:1"><label>Nom du club</label><div class="champ" data-txt="Mon club FC"></div></div></div>' +
      '<label>Commune · département</label><div class="champ" data-txt="Ma commune · Vendée (85)"></div><label>Catégorie · division</label><div class="champ" data-txt="' + h((d.cats.split(" · ")[0] || "U11") + " · Départemental 1") + '"></div>' +
      '<label>Joueurs</label><div class="jrs"></div><div class="ok">Inscription envoyée</div></div></section>' +
      '<div class="pub"><div>' + pub1 + ' <span>⚽</span> ' + pub1 + ' <span>⚽</span> </div></div>' +
      /* 02 tournois réels */
      '<section class="etape large"><div class="texte revele"><div class="nume">02</div><h2>Les <span>tournois</span></h2>' +
      '<p>' + (d.nbTournois ? "Une catégorie, un tournoi. Places restantes, dates et lieux : tout est à jour." : "Les tournois seront publiés ici très bientôt.") + '</p></div>' +
      (d.nbTournois ? '<div class="tournois">' + d.cartesHtml + '</div>' : (d.adminOk ? '<div><a class="btn" href="#/admin">Créer un tournoi</a></div>' : "")) + '</section>' +
      '<div class="pub inv"><div>' + pub2 + ' <span>★</span> ' + pub2 + ' <span>★</span> </div></div>' +
      /* 03 tirage */
      '<section class="etape inv"><div class="texte revele"><div class="nume">03</div><h2>Le <span>tirage au sort</span></h2>' +
      '<p>Les équipes acceptées passent dans l\'urne. Chapeaux par division ou hasard complet : un clic et les poules se forment devant tout le monde.</p><a class="btn" data-lancer role="button">Relancer le tirage</a></div>' +
      '<div class="tir revele"><div><div class="urn"></div><div class="tambour">' + (d.clubs.length >= 4 ? "" : "Aperçu avec des équipes d'exemple") + '</div></div><div class="grps">' +
      '<div class="grp"><h4>Poule A</h4><div class="cs"></div><div class="cs"></div><div class="cs"></div></div><div class="grp"><h4>Poule B</h4><div class="cs"></div><div class="cs"></div><div class="cs"></div></div></div></div></section>' +
      '<div class="pub"><div>' + pub1 + ' <span>⚽</span> ' + pub1 + ' <span>⚽</span> </div></div>' +
      /* 04 direct */
      '<section class="etape"><div class="texte revele"><div class="nume">04</div><h2>Le <span>direct</span></h2>' +
      '<p>Chaque but saisi au bord du terrain apparaît en une seconde sur tous les téléphones : parents, joueurs, supporters. Rien à installer.</p>' + (d.lienDirect ? '<a class="btn" href="' + h(d.lienDirect) + '">Voir les scores</a>' : "") + '</div>' +
      '<div class="revele" style="position:relative"><div class="tel" data-exemple="' + (d.matchs.length ? 0 : 1) + '"><div class="notif"><img src="' + logo + '" alt=""><div><b>⚽ But !</b><span class="ntxt"></span></div></div>' +
      '<div class="ecr"><span class="rec">' + (d.matchs.length ? "Derniers scores" : "Exemple") + '</span><span>' + h(mtx[0].cat || "") + '</span></div>' +
      mtx.map(function (m) { return '<div class="lv' + (m.live ? " endirect" : "") + '"><div class="mt"><span>' + h(court(m.a)) + '</span><span class="s"><span>' + h(m.sa === "" || m.sa == null ? "–" : m.sa) + '</span>-<span>' + h(m.sb === "" || m.sb == null ? "–" : m.sb) + '</span></span><span class="dr">' + h(court(m.b)) + '</span></div><div class="tps"><i style="width:' + (m.ex ? 20 + Math.round(Math.random() * 50) : 100) + '%"></i></div><div class="gros">BUT !</div></div>'; }).join("") +
      '</div></div></section>' +
      '<div class="pub inv"><div>' + pub2 + ' <span>★</span> ' + pub2 + ' <span>★</span> </div></div>' +
      /* 05 trophée */
      '<section class="etape finale"><canvas id="feux2"></canvas><div class="texte revele" style="position:relative;z-index:2"><div class="nume">05</div><h2>Le <span>trophée</span></h2>' +
      '<p>' + (d.podium ? "Bravo aux vainqueurs " + h(d.podium.cat) + " !" : "Phase finale, podium et remise des coupes. Qui soulèvera le " + h(d.evenement || "trophée") + " ?") + '</p></div>' +
      '<div class="pod" style="z-index:2"><div class="champions">' + (d.podium ? "CHAMPIONS " + h(d.podium.cat) : "À GAGNER") + '</div>' +
      '<div class="marche p2">2<small>' + h(court(pod.noms[1]) || "?") + '</small></div><div class="marche p1">1<small>' + h(court(pod.noms[0]) || "?") + '</small></div><div class="marche p3">3<small>' + h(court(pod.noms[2]) || "?") + '</small></div>' +
      '<div class="coupe">' + COUPE + '</div></div></section></div></div>';
    r = r.replace('<div class="tambour">', '<div class="tambour" data-clubs="' + h(JSON.stringify(clubs)) + '">');
    return r;
  }

  /* ---------------- Animations ---------------- */
  function monter() {
    demonter();
    var root = $(".a2"); if (!root) return;
    var calme = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var vivant = true, timers = [], ecoute = [];
    function later(f, ms) { var t = setTimeout(f, ms); timers.push(["t", t]); return t; }
    function every(f, ms) { var t = setInterval(f, ms); timers.push(["i", t]); return t; }
    function on(cible, ev, f, o) { cible.addEventListener(ev, f, o); ecoute.push([cible, ev, f, o]); }
    try { sessionStorage.setItem("a2-intro", "1"); } catch (e) {}

    /* ---- tunnel ---- */
    var sortie = $(".sortie", root), tun = $(".tunnel", root);
    for (var k = 0; k < 7; k++) {
      var a = document.createElement("div"); a.className = "ann"; var w = 340 + k * 170, hh = 260 + k * 130;
      a.style.width = w + "px"; a.style.height = hh + "px"; a.style.borderWidth = (60 + k * 18) + "px"; a.style.borderColor = ["#15181d", "#1a1e24"][k % 2]; sortie.appendChild(a);
      var l = document.createElement("div"); l.className = "lampe"; l.style.top = "calc(55% - " + (hh / 2 - 6) + "px)"; l.style.transform = "scale(" + (1 + k * .35) + ")"; sortie.appendChild(l);
    }
    var mar = $(".marcheurs", root);
    [-170, -120, -70, 70, 120, 170, -145, -95, 95, 145].forEach(function (x, i) {
      var m = document.createElement("div"); m.className = "m" + (i % 2 ? " bl" : ""); m.style.setProperty("--x", x + "px"); m.style.animationDelay = (1.1 + Math.floor(i / 2) * .12) + "s";
      m.innerHTML = '<div class="tt"></div><div class="cc"></div><div class="jj"><i></i><i></i></div>'; mar.appendChild(m);
    });
    var maillots = ["#ff6a13", "#ff6a13", "#fff", "#9c9ea3", "#3a3c41", "#1f4fb4"], peaux = ["#e9c4a0", "#c68c5f", "#8d5a3b", "#f3d3b5"];
    $$(".rang", root).forEach(function (r) { for (var i = 0; i < (innerWidth < 760 ? 32 : 96); i++) { var f = document.createElement("div"); f.className = "fan"; f.innerHTML = '<i style="background:' + peaux[i % 4] + '"></i><b style="background:' + maillots[Math.floor(Math.random() * 6)] + '"></b>'; f.style.animationDelay = (-Math.random()) + "s"; r.appendChild(f); } });
    var voix = $(".voix", root), txt = voix.textContent;
    voix.innerHTML = txt.split(" ").map(function (mot) { return '<span class="mot">' + mot.split("").map(function (c) { return "<span>" + h(c) + "</span>"; }).join("") + "</span>"; }).join(" ");
    if (root.classList.contains("deja")) $$("span span", voix).forEach(function (s) { s.classList.add("v"); });
    else {
      $$("span span", voix).forEach(function (s, i) { later(function () { s.classList.add("v"); }, 200 + i * 28); });
      var t0 = performance.now();
      every(function () { if (performance.now() - t0 > 4300) return; var f = document.createElement("span"); f.className = "photo"; f.style.left = (Math.random() < .5 ? 5 + Math.random() * 25 : 70 + Math.random() * 25) + "%"; f.style.top = (30 + Math.random() * 50) + "%"; tun.appendChild(f); later(function () { f.remove(); }, 320); }, 140);
    }
    on($(".passer", root), "click", function () { $$(".tunnel *", root).forEach(function (e) { (e.getAnimations ? e.getAnimations() : []).forEach(function (an) { try { an.finish(); } catch (x) {} }); }); });

    /* ---- compte à rebours ---- */
    var rb = $(".rbs", root);
    if (rb) { var cible = new Date(rb.dataset.date).getTime(), deux = function (x) { return (x < 10 ? "0" : "") + x; };
      var tic = function () { var s = Math.max(0, Math.floor((cible - Date.now()) / 1000)); $('[data-u="j"]', rb).textContent = Math.floor(s / 86400); $('[data-u="h"]', rb).textContent = deux(Math.floor(s % 86400 / 3600)); $('[data-u="m"]', rb).textContent = deux(Math.floor(s % 3600 / 60)); $('[data-u="s"]', rb).textContent = deux(s % 60); };
      tic(); every(tic, 1000); }

    /* ---- son (coupé par défaut) ---- */
    var ac = null, gF = null, actif = false;
    function bruit(sec) { var b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), dd = b.getChannelData(0); for (var i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1; var s = ac.createBufferSource(); s.buffer = b; return s; }
    function demarre() { ac = new (window.AudioContext || window.webkitAudioContext)(); var f = bruit(2); f.loop = true; var bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 600; bp.Q.value = .6;
      gF = ac.createGain(); gF.gain.value = 0; var lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = .2; lg.gain.value = .015; lfo.connect(lg); lg.connect(gF.gain); lfo.start(); f.connect(bp); bp.connect(gF); gF.connect(ac.destination); f.start(); }
    function clameur(fort, duree) { if (!actif) return; var t = ac.currentTime; gF.gain.cancelScheduledValues(t); gF.gain.setValueAtTime(gF.gain.value, t); gF.gain.linearRampToValueAtTime(fort, t + .3); gF.gain.linearRampToValueAtTime(.05, t + duree); }
    function sifflet() { if (!actif) return; var t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), v = ac.createOscillator(), vg = ac.createGain(); o.frequency.value = 2900; v.frequency.value = 38; vg.gain.value = 120;
      v.connect(vg); vg.connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .02); g.gain.setValueAtTime(.07, t + .45); g.gain.linearRampToValueAtTime(0, t + .55); o.connect(g); g.connect(ac.destination); o.start(t); v.start(t); o.stop(t + .6); v.stop(t + .6); }
    function frappe() { if (!actif) return; var t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + .12); g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + .18); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + .2); }
    function petard() { if (!actif) return; var t = ac.currentTime, s = bruit(.3), g = ac.createGain(), hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 900; g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); s.connect(hp); hp.connect(g); g.connect(ac.destination); s.start(t); }
    var son = $(".son", root);
    on(son, "click", function () { if (!ac) demarre(); actif = !actif; son.classList.toggle("on", actif); $("em", son).textContent = actif ? "🔊" : "🔈"; $("span", son).textContent = actif ? "Ambiance on" : "Ambiance";
      if (actif) { ac.resume(); gF.gain.setTargetAtTime(.05, ac.currentTime, .3); sifflet(); } else gF.gain.setTargetAtTime(0, ac.currentTime, .2); });
    if (!root.classList.contains("deja")) later(function () { clameur(.3, 3); }, 4300);

    /* ---- feux d'artifice ---- */
    function feux(cv, enCours) {
      var c = cv.getContext("2d"), parts = [], W, H;
      function taille() { W = cv.width = cv.offsetWidth; H = cv.height = cv.offsetHeight; } taille(); on(window, "resize", taille);
      function tir() { var x = W * (.15 + Math.random() * .7), y = H * (.12 + Math.random() * .3), col = ["#ff6a13", "#fff", "#ffcf5a", "#ff8a3d", "#9c9ea3"][Math.floor(Math.random() * 5)];
        for (var i = 0; i < 70; i++) { var an = Math.PI * 2 * i / 70, v = 2 + Math.random() * 3.5; parts.push({ x: x, y: y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, v: 1, c: col }); } }
      (function boucle() { if (!vivant) return; c.globalCompositeOperation = "destination-out"; c.fillStyle = "rgba(0,0,0,.22)"; c.fillRect(0, 0, W, H); c.globalCompositeOperation = "lighter";
        parts = parts.filter(function (p) { p.x += p.vx; p.y += p.vy; p.vy += .05; p.vx *= .985; p.v -= .011; if (p.v <= 0) return false; c.fillStyle = p.c; c.globalAlpha = p.v; c.beginPath(); c.arc(p.x, p.y, 2.2, 0, 7); c.fill(); return true; });
        c.globalAlpha = 1; if (enCours() && Math.random() < .035) tir(); requestAnimationFrame(boucle); })();
      return tir;
    }
    var debut = performance.now(), dansFinale = false, tirFinale = null;
    if (!calme) { feux($("#feux", root), function () { return scrollY < innerHeight && (root.classList.contains("deja") || performance.now() - debut > 4500); }); tirFinale = feux($("#feux2", root), function () { return dansFinale; }); }

    /* ---- le ballon suit le défilement ---- */
    var par = $(".parcours", root), svg = $("#trace", root), ch = $(".craie", svg), chf = $(".fond", svg), balle = $("#balle", root), L = 0, etapes = $$(".etape", root), pod = $(".pod", root);
    var fantomes = []; for (var i = 0; i < 7; i++) { var f = document.createElement("div"); f.className = "fantome"; f.style.opacity = (.35 - i * .045); par.appendChild(f); fantomes.push(f); }
    function trace() {
      var W = par.offsetWidth, H = par.offsetHeight; if (!W) return; svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      var d = "M" + (W / 2) + " 0", x0 = W / 2, y0 = 0, mob = W < 760, pts = [];
      etapes.forEach(function (e, i) {
        var y = e.offsetTop + e.offsetHeight * .5, der = i === etapes.length - 1;
        if (der) { pts.push([W / 2, e.offsetTop + pod.offsetTop + pod.offsetHeight - 245]); return; }
        if (mob || e.classList.contains("large")) { pts.push([i % 2 ? W * (mob ? .94 : .97) : W * (mob ? .06 : .03), y]); return; }
        if (i > 0) pts.push([i % 2 ? W * .95 : W * .05, e.offsetTop]);
        pts.push([W / 2, y]);
      });
      pts.forEach(function (p) { var x = p[0], y = p[1]; d += " C" + x0 + " " + (y0 + (y - y0) * .5) + " " + x + " " + (y - (y - y0) * .5) + " " + x + " " + y; x0 = x; y0 = y; });
      ch.setAttribute("d", d); chf.setAttribute("d", d); L = ch.getTotalLength(); ch.style.strokeDasharray = L; place();
    }
    var rot = 0, derY = scrollY, hist = [], atteintes = {};
    function place() {
      if (!L) return;
      var r = par.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight * .5 - r.top) / (r.height - innerHeight * .35)));
      var pt = ch.getPointAtLength(p * L); ch.style.strokeDashoffset = L * (1 - p); rot += (scrollY - derY) * .9; derY = scrollY;
      balle.style.transform = "translate(" + pt.x + "px," + pt.y + "px) rotate(" + rot + "deg)";
      hist.unshift([pt.x, pt.y]); hist = hist.slice(0, 24);
      fantomes.forEach(function (f, i) { var q = hist[Math.min(hist.length - 1, (i + 1) * 3)]; if (q) { f.style.left = q[0] + "px"; f.style.top = q[1] + "px"; f.style.transform = "scale(" + (1 - i * .1) + ")"; } });
      etapes.forEach(function (e, i) { var der = i === etapes.length - 1, y = e.offsetTop + e.offsetHeight * .5;
        if ((der ? p >= .98 : pt.y >= y - 30) && !atteintes[i]) { atteintes[i] = 1; e.classList.add("atteinte"); impact(pt.x, pt.y); if (der) victoire(); } });
    }
    function impact(x, y) {
      var o = document.createElement("div"); o.className = "onde"; o.style.left = x + "px"; o.style.top = y + "px"; par.appendChild(o); later(function () { o.remove(); }, 800);
      for (var i = 0; i < 14; i++) { var m = document.createElement("i"); m.className = "motte"; m.style.left = x + "px"; m.style.top = y + "px"; m.style.background = i % 3 ? "#2f8a4a" : "#6b4a2e";
        var an = Math.random() * Math.PI * 2, v = 30 + Math.random() * 60; m.style.setProperty("--mx", Math.cos(an) * v + "px"); m.style.setProperty("--my", (Math.sin(an) * v - 30) + "px"); par.appendChild(m); (function (m) { later(function () { m.remove(); }, 950); })(m); }
      frappe();
    }
    function confettis(n) { if (calme) return; for (var i = 0; i < n; i++) { var c = document.createElement("i"); c.className = "confetti"; c.style.left = Math.random() * 100 + "vw"; c.style.background = ["#ff6a13", "#fff", "#9c9ea3", "#1d6b35", "#ffcf5a"][i % 5];
      c.style.animationDuration = (2.2 + Math.random() * 2) + "s"; c.style.animationDelay = Math.random() * .8 + "s"; c.style.borderRadius = i % 3 ? "2px" : "50%"; root.appendChild(c); (function (c) { later(function () { c.remove(); }, 5600); })(c); } }
    function victoire() { pod.classList.add("vu", "gagne"); confettis(120); clameur(.35, 4); sifflet(); if (tirFinale) for (var i = 0; i < 5; i++) later(function () { tirFinale(); petard(); }, i * 350); }
    var att = false; on(window, "scroll", function () { if (att) return; att = true; requestAnimationFrame(function () { att = false; place(); }); }, { passive: true });
    on(window, "resize", trace); later(trace, 50); later(trace, 700); later(trace, 2000);
    $$("img", par).forEach(function (im) { if (!im.complete) on(im, "load", trace); });

    /* ---- apparitions ---- */
    var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; e.target.classList.add("vu"); io.unobserve(e.target);
      if (e.target.classList.contains("fiche")) remplir(e.target); if (e.target.classList.contains("tir")) later(lancerTirage, 700); }); }, { threshold: .3 }) : null;
    $$(".revele", root).concat([pod]).forEach(function (e) { if (io) io.observe(e); else e.classList.add("vu"); });
    var ioF = "IntersectionObserver" in window ? new IntersectionObserver(function (es) { dansFinale = es[0].isIntersecting && pod.classList.contains("vu"); }, { threshold: .2 }) : null;
    if (ioF) ioF.observe($(".etape.finale", root));

    /* 01 : fiche qui se remplit */
    function remplir(f) {
      var champs = $$(".champ", f), i = 0; later(function () { f.classList.add("go"); }, 300);
      (function suivant() {
        if (i >= champs.length) { var j = $(".jrs", f), n = 0; var iv = every(function () { n++; var s = document.createElement("span"); s.textContent = n; j.appendChild(s); if (n >= 10) { clearInterval(iv); later(function () { f.classList.add("fin"); }, 300); } }, 120); return; }
        var c = champs[i], t = c.dataset.txt, k = 0; c.classList.add("saisie");
        var iv2 = every(function () { c.textContent = t.slice(0, ++k); if (k >= t.length) { clearInterval(iv2); c.classList.remove("saisie"); i++; later(suivant, 200); } }, 45);
      })();
    }

    /* 03 : tirage au sort (aperçu) */
    var urne = $(".urn", root), tamb = $(".tambour", root), noms = JSON.parse(tamb.dataset.clubs || "[]"), tirEl = $(".tir", root), enTirage = false, legende = tamb.textContent;
    function remplirUrne() { urne.innerHTML = ""; noms.forEach(function (n, i) { var b = document.createElement("div"); b.className = "boule"; b.style.left = (30 + (i % 3) * 55) + "px"; b.style.top = (60 + Math.floor(i / 3) * 55 + (i % 2) * 14) + "px";
      b.style.setProperty("--dx", (Math.random() * 60 - 30) + "px"); b.style.setProperty("--dy", (Math.random() * 50 - 35) + "px"); b.style.animationDelay = (-Math.random() * .5) + "s"; urne.appendChild(b); }); }
    remplirUrne();
    function lancerTirage() {
      if (enTirage || !vivant) return; enTirage = true; var cases = $$(".cs", root); cases.forEach(function (c) { c.className = "cs"; c.innerHTML = ""; }); remplirUrne();
      urne.classList.add("melange"); tirEl.classList.add("actif"); tamb.textContent = "Roulement de tambour…";
      var ordre = noms.slice().sort(function () { return Math.random() - .5; }), cibles = [0, 3, 1, 4, 2, 5].map(function (i) { return cases[i]; }), k = 0;
      later(function tire() {
        var boules = $$(".boule", urne); if (!boules.length || k >= cibles.length) { urne.classList.remove("melange"); tamb.textContent = legende || "Poules formées !"; later(function () { tirEl.classList.remove("actif"); }, 1200); enTirage = false; return; }
        var b = boules[0], r = b.getBoundingClientRect(), cc = cibles[k], ci = cc.getBoundingClientRect(), v = document.createElement("div"); v.className = "volante"; v.style.left = r.left + "px"; v.style.top = r.top + "px";
        root.appendChild(v); b.remove(); void v.offsetWidth; v.style.left = (ci.left + ci.width / 2 - 21) + "px"; v.style.top = (ci.top - 2) + "px"; v.style.transform = "scale(.6) rotate(540deg)";
        var nom = ordre[k]; later(function () { v.remove(); cc.innerHTML = '<span class="ini2">' + h(nom.slice(0, 2).toUpperCase()) + '</span>' + h(nom); cc.classList.add("pleine"); frappe(); }, 720); k++; later(tire, 850);
      }, 1400);
    }
    on($("[data-lancer]", root), "click", lancerTirage);

    /* 04 : téléphone (scores d'exemple animés seulement s'il n'y a pas encore de vrais matchs) */
    var tel = $(".tel", root), notif = $(".notif", tel);
    if (tel.dataset.exemple === "1" && !calme) {
      $$(".lv", tel).forEach(function (l) { var b = $(".tps i", l); every(function () { var w = parseFloat(b.style.width); b.style.width = (w >= 100 ? 0 : w + 2) + "%"; }, 1000); });
      every(function () { var ls = $$(".lv", tel), l = ls[Math.floor(Math.random() * ls.length)], ss = $$(".s span", l), c = ss[Math.random() < .5 ? 0 : 1]; c.textContent = (+c.textContent + 1) % 9;
        c.classList.remove("bascule"); void c.offsetWidth; c.classList.add("bascule"); l.classList.remove("but"); void l.offsetWidth; l.classList.add("but");
        var eq = $$(".mt > span", l); $(".ntxt", notif).textContent = eq[0].textContent + " " + ss[0].textContent + " – " + ss[1].textContent + " " + eq[2].textContent;
        notif.classList.add("vu"); later(function () { notif.classList.remove("vu"); }, 2600);
        var r = l.getBoundingClientRect(); if (r.top > 0 && r.bottom < innerHeight) clameur(.25, 2.5); }, 5500);
    }

    nettoyages.push(function () {
      vivant = false; timers.forEach(function (t) { (t[0] === "t" ? clearTimeout : clearInterval)(t[1]); });
      ecoute.forEach(function (e) { e[0].removeEventListener(e[1], e[2], e[3]); }); if (io) io.disconnect(); if (ioF) ioF.disconnect();
      if (ac) try { ac.close(); } catch (x) {}
      $$(".volante, .confetti").forEach(function (e) { e.remove(); });
    });
  }
  function demonter() { nettoyages.forEach(function (f) { try { f(); } catch (e) {} }); nettoyages = []; }
  return { html: html, monter: monter, demonter: demonter };
})();
