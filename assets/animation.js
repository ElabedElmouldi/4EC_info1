/* Animation guidée : création d'une base Access 2016, relations, requêtes et import/export.
   Fonctionne hors ligne. Narration : synthèse vocale française du navigateur, si disponible.
   Proposé par Elabed Elmouldi. */
(function () {
  'use strict';

  var currentTrack = 'base';
  var etat = { i: 0, auto: false, vitesse: 1, voix: true, minuteurs: [], fini: false };

  function $(id) { return document.getElementById(id); }

  function arreter() {
    etat.minuteurs.forEach(clearTimeout);
    etat.minuteurs = [];
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }

  function plus(fn, ms) {
    etat.minuteurs.push(setTimeout(fn, ms / etat.vitesse));
  }

  function voixFr() {
    if (!window.speechSynthesis) { return null; }
    var v = window.speechSynthesis.getVoices().filter(function (x) {
      return /^fr/i.test(x.lang);
    });
    return v.length ? v[0] : null;
  }

  function parler(texte, fin) {
    if (!etat.voix || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
      fin(false);
      return;
    }
    // Nettoyer d'éventuels tags pour la voix
    var cleanText = texte.replace(/<[^>]*>/g, '');
    var u = new SpeechSynthesisUtterance(cleanText);
    u.lang = 'fr-FR';
    u.rate = etat.vitesse;
    var v = voixFr();
    if (v) { u.voice = v; }
    var ok = false;
    u.onend = function () {
      if (!ok) { ok = true; fin(true); }
    };
    u.onerror = function () {
      if (!ok) { ok = true; fin(false); }
    };
    window.speechSynthesis.speak(u);
  }

  function pointeur(svg) {
    var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('id', 'ptr');
    g.style.opacity = '0';
    g.innerHTML = '<path d="M0 0 L0 17 L4.5 13 L8 21 L11 19.5 L7.5 12 L13 12 Z" fill="#111" stroke="#fff" stroke-width="1.2"/>';
    svg.appendChild(g);
    return g;
  }

  function getScenes() {
    if (typeof PARCOURS !== 'undefined' && PARCOURS[currentTrack]) {
      return PARCOURS[currentTrack].scenes;
    }
    return typeof SCENES !== 'undefined' ? SCENES : [];
  }

  function afficherEtape(i) {
    arreter();
    var scenes = getScenes();
    if (!scenes.length) return;

    etat.i = i;
    var s = scenes[i];
    $('scene').innerHTML = s.svg;
    var svg = $('scene').querySelector('svg');

    if (svg) {
      svg.querySelectorAll('.rv').forEach(function (g) {
        g.style.opacity = '0';
        g.style.transition = 'opacity .6s ease';
      });
    }

    $('legende').innerHTML = s.narration;
    $('titre-etape').textContent = 'Étape ' + (i + 1) + ' sur ' + scenes.length + ' : ' + s.titre;
    if ($('liste')) {
      $('liste').value = String(i);
    }

    $('prec').disabled = i === 0;
    $('suiv').disabled = i === scenes.length - 1;
    $('avance').style.width = Math.round((i + 1) * 100 / scenes.length) + '%';

    // Révélations différées
    if (s.rv && s.rv.length > 0) {
      s.rv.forEach(function (d, k) {
        plus(function () {
          if (!svg) return;
          svg.querySelectorAll('.rv[data-i="' + k + '"]').forEach(function (g) {
            g.style.opacity = '1';
          });
        }, d);
      });
    } else if (svg) {
      svg.querySelectorAll('.rv').forEach(function (g) {
        g.style.opacity = '1';
      });
    }

    // Effet machine à écrire
    if (s.typ && s.typ.length > 0) {
      s.typ.forEach(function (x) {
        plus(function () {
          if (!svg) return;
          var el = svg.querySelector('#' + x[0]);
          if (!el) return;
          var n = 0;
          var targetStr = x[1];
          var iv = setInterval(function () {
            n++;
            el.textContent = targetStr.slice(0, n);
            if (n >= targetStr.length) { clearInterval(iv); }
          }, 85 / etat.vitesse);
          etat.minuteurs.push(iv);
        }, x[2]);
      });
    }

    // Pointeur souris animé
    if (svg && s.ptr && s.ptr.length > 0) {
      var p = pointeur(svg);
      s.ptr.forEach(function (pt, k) {
        plus(function () {
          p.style.opacity = '1';
          p.style.transition = k === 0 ? 'none' : 'transform ' + (0.85 / etat.vitesse) + 's ease';
          p.style.transform = 'translate(' + pt[0] + 'px,' + pt[1] + 'px)';
          if (pt[3] === 'click') {
            plus(function () {
              var c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
              c.setAttribute('cx', pt[0]);
              c.setAttribute('cy', pt[1]);
              c.setAttribute('r', '5');
              c.setAttribute('class', 'clk');
              c.style.fill = 'rgba(164, 55, 58, 0.4)';
              c.style.stroke = '#a4373a';
              c.style.strokeWidth = '1.5';
              svg.appendChild(c);
              setTimeout(function () {
                if (c.parentNode) { c.parentNode.removeChild(c); }
              }, 700);
            }, 850);
          }
        }, pt[2]);
      });
    }

    // Rectangles de mise en surbrillance
    if (svg && s.hl && s.hl.length > 0) {
      s.hl.forEach(function (h) {
        plus(function () {
          var r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
          r.setAttribute('x', h[0]);
          r.setAttribute('y', h[1]);
          r.setAttribute('width', h[2]);
          r.setAttribute('height', h[3]);
          r.setAttribute('class', 'hl');
          r.style.fill = 'rgba(164, 55, 58, 0.12)';
          r.style.stroke = '#a4373a';
          r.style.strokeWidth = '2';
          r.style.rx = '3';
          svg.appendChild(r);
          var ptrEl = $('ptr');
          if (ptrEl) svg.appendChild(ptrEl);
          etat.minuteurs.push(setTimeout(function () {
            if (r.parentNode) { r.parentNode.removeChild(r); }
          }, h[5] / etat.vitesse));
        }, h[4]);
      });
    }

    // Gestion de la suite automatique
    var fin = { anim: false, voix: false };
    function suite() {
      if (!etat.auto || !(fin.anim && fin.voix)) return;
      var scenesNow = getScenes();
      if (etat.i < scenesNow.length - 1) {
        plus(function () { afficherEtape(etat.i + 1); }, 800);
      } else {
        etat.auto = false;
        majLecture();
      }
    }

    plus(function () { fin.anim = true; suite(); }, s.dur);
    parler(s.narration, function () { fin.voix = true; suite(); });
    if (!etat.voix || !window.speechSynthesis) { fin.voix = true; }
    etat.minuteurs.push(setTimeout(function () { fin.voix = true; suite(); }, 45000));
  }

  function majLecture() {
    $('lecture').textContent = etat.auto ? 'Pause' : 'Lecture automatique';
  }

  function updateTrackUI() {
    if (typeof PARCOURS === 'undefined') return;
    var info = PARCOURS[currentTrack] || PARCOURS['base'];

    // Titre H1
    var h1 = document.querySelector('main h1');
    if (h1) {
      h1.textContent = 'Animation : ' + info.titre;
    }

    // Objectifs
    var objBox = document.querySelector('.box.obj ul');
    if (objBox && info.objectifs) {
      var objHtml = '';
      info.objectifs.forEach(function (obj) {
        objHtml += '<li>' + obj + '</li>';
      });
      objBox.innerHTML = objHtml;
    }

    // Menu déroulant des étapes
    var h = '';
    var scenes = info.scenes;
    scenes.forEach(function (s, i) {
      h += '<option value="' + i + '">' + (i + 1) + '. ' + s.titre + '</option>';
    });
    $('liste').innerHTML = h;

    // Boutons de pistes actives
    document.querySelectorAll('.theme-btn').forEach(function (btn) {
      var trackId = btn.getAttribute('data-track');
      if (trackId === currentTrack) {
        btn.classList.add('active');
        btn.classList.remove('alt');
      } else {
        btn.classList.remove('active');
        btn.classList.add('alt');
      }
    });
  }

  function setTrack(trackId, stepIndex) {
    if (typeof PARCOURS === 'undefined' || !PARCOURS[trackId]) {
      trackId = 'base';
    }
    currentTrack = trackId;
    SCENES = PARCOURS[currentTrack].scenes;
    etat.auto = false;
    majLecture();
    updateTrackUI();

    // Mettre à jour l'URL sans rechargement
    if (window.history && window.history.replaceState) {
      var newUrl = window.location.pathname + '?parcours=' + trackId;
      window.history.replaceState(null, '', newUrl);
    }

    afficherEtape(stepIndex || 0);
  }

  function init() {
    // Détecter paramètre URL ?parcours=...
    var params = new URLSearchParams(window.location.search);
    var pParam = params.get('parcours') || params.get('p') || 'base';

    updateTrackUI();

    // Ecouteurs sur les boutons de thème
    document.querySelectorAll('.theme-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tid = this.getAttribute('data-track');
        setTrack(tid, 0);
      });
    });

    $('prec').addEventListener('click', function () {
      etat.auto = false; majLecture();
      afficherEtape(Math.max(0, etat.i - 1));
    });
    $('suiv').addEventListener('click', function () {
      etat.auto = false; majLecture();
      var sc = getScenes();
      afficherEtape(Math.min(sc.length - 1, etat.i + 1));
    });
    $('rejouer').addEventListener('click', function () {
      afficherEtape(etat.i);
    });
    $('liste').addEventListener('change', function () {
      etat.auto = false; majLecture();
      afficherEtape(parseInt($('liste').value, 10));
    });
    $('lecture').addEventListener('click', function () {
      etat.auto = !etat.auto; majLecture();
      if (etat.auto) { afficherEtape(etat.i); } else { arreter(); }
    });
    $('vitesse').addEventListener('change', function () {
      etat.vitesse = parseFloat($('vitesse').value);
    });
    $('voix').addEventListener('change', function () {
      etat.voix = $('voix').checked;
      if (!etat.voix && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    });

    if (!window.speechSynthesis) {
      $('voix').checked = false;
      $('voix').disabled = true;
      etat.voix = false;
      $('infovoix').textContent = 'Narration indisponible sur cet appareil. Lisez le texte sous l\'image.';
    }

    setTrack(pParam, 0);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
