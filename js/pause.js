/* ═══════════════════════════════════════════
   PAUSE.JS — chargé dans chaque nuit, après volumes.js et avant le script de la nuit
   1. Horloge : le temps du jeu, qu'on peut arrêter et reprendre
   2. Jeu     : menu pause, menu « Game Over », menu entre deux nuits

   Balise : <script src="js/pause.js" data-nuit="1" data-suivante="game2.html" data-retour="index.html">
   Touches : Échap ou P · bouton II · manette : Start / Options / +
   La partie se met aussi en pause toute seule quand on quitte l'onglet
   ou quand le téléphone se verrouille.
════════════════════════════════════════════ */

// ══════════════════════════════════════
// 1. HORLOGE
// Mêmes fonctions que le navigateur, mais qui s'arrêtent pendant la pause.
// ══════════════════════════════════════
window.Horloge = (() => {

  const vrai = {
    poser:   window.setTimeout.bind(window),
    retirer: window.clearTimeout.bind(window),
    image:   window.requestAnimationFrame.bind(window),
    annuler: window.cancelAnimationFrame.bind(window),
  };

  let arretee = false, figeeA = 0, retard = 0, compteur = 0;
  const minuteurs = new Map();   // numéro → { f, args, echeance, periode, reel }
  const images    = new Map();   // numéro → { f, reel }

  const maintenant = () => (arretee ? figeeA : Date.now()) - retard;

  function armer(id) {
    const m = minuteurs.get(id);
    m.reel = vrai.poser(() => sonner(id), Math.max(0, m.echeance - maintenant()));
  }
  function sonner(id) {
    const m = minuteurs.get(id);
    if (!m || arretee) return;
    if (m.periode === null) minuteurs.delete(id);
    else { m.echeance = maintenant() + m.periode; armer(id); }
    m.f(...m.args);
  }
  function ajouter(f, delai, periode, args) {
    const id = ++compteur;
    minuteurs.set(id, { f, args, echeance: maintenant() + (Number(delai) || 0), periode, reel: 0 });
    if (!arretee) armer(id);
    return id;
  }
  function retirer(id) {
    const m = minuteurs.get(id);
    if (!m) return;
    vrai.retirer(m.reel);
    minuteurs.delete(id);
  }
  function demander(id) {
    const i = images.get(id);
    i.reel = vrai.image(t => { if (images.delete(id)) i.f(t); });
  }

  return {
    maintenant,
    setTimeout:  (f, delai, ...args) => ajouter(f, delai, null, args),
    setInterval: (f, delai, ...args) => ajouter(f, delai, Math.max(4, Number(delai) || 0), args),
    clearTimeout: retirer,
    clearInterval: retirer,
    requestAnimationFrame(f) {
      const id = ++compteur;
      images.set(id, { f, reel: 0 });
      if (!arretee) demander(id);
      return id;
    },
    cancelAnimationFrame(id) {
      const i = images.get(id);
      if (i) { vrai.annuler(i.reel); images.delete(id); }
    },
    arreter() {
      if (arretee) return;
      figeeA = Date.now(); arretee = true;
      minuteurs.forEach(m => vrai.retirer(m.reel));
      images.forEach(i => vrai.annuler(i.reel));
    },
    reprendre() {
      if (!arretee) return;
      retard += Date.now() - figeeA; arretee = false;
      Array.from(minuteurs.keys()).forEach(armer);
      Array.from(images.keys()).forEach(demander);
    },
  };

})();


// ══════════════════════════════════════
// 2. MENUS
// ══════════════════════════════════════
window.Jeu = (() => {

  const reglages  = document.currentScript.dataset;
  const RETOUR    = reglages.retour || 'index.html';
  const $         = id => document.getElementById(id);
  const ecranJeu  = $('screen-game');

  let ouvert = false;          // menu pause affiché
  let coupes = [];             // sons arrêtés par la pause
  let menuFin = null;          // boutons du Game Over ou de l'entre-deux-nuits

  function creer(balise, classe, texte) {
    const el = document.createElement(balise);
    if (classe) el.className = classe;
    if (texte !== undefined) el.textContent = texte;
    if (balise === 'button') el.type = 'button';
    return el;
  }

  function partir(action) {
    document.body.style.transition = 'opacity 0.4s';
    document.body.style.opacity = '0';
    setTimeout(action, 400);
  }
  const recommencer = () => partir(() => window.location.reload());
  const allerA = adresse => partir(() => { window.location.href = adresse; });

  // ── Construction du menu pause ──

  const ecran = creer('div', 'hidden');
  ecran.id = 'ecran-pause';
  ecran.setAttribute('role', 'dialog');
  ecran.setAttribute('aria-modal', 'true');
  ecran.setAttribute('aria-label', 'Pause');

  const boite  = creer('div', 'pause-boite');
  const titre  = creer('div', 'pause-titre', 'PAUSE');
  const info   = creer('div', 'pause-info');
  const corps  = creer('div', 'pause-corps');
  const liste  = creer('div', 'pause-boutons');
  const sons   = creer('div', 'pause-volumes');
  corps.append(liste, sons);
  boite.append(titre, info, corps);
  ecran.append(boite);

  const bReprendre   = creer('button', 'pause-btn', 'Reprendre');
  const bRecommencer = creer('button', 'pause-btn', 'Recommencer la nuit');
  const bQuitter     = creer('button', 'pause-btn', 'Retour au menu');
  liste.append(bReprendre, bRecommencer, bQuitter);

  bReprendre.addEventListener('click', fermer);
  confirmer(bRecommencer, recommencer);
  confirmer(bQuitter, () => allerA(RETOUR));

  // Deux clics pour les choix qui font perdre la nuit en cours
  function confirmer(bouton, action) {
    const texte = bouton.textContent;
    bouton.annuler = () => { bouton.textContent = texte; bouton.classList.remove('a-confirmer'); };
    bouton.addEventListener('click', () => {
      if (bouton.classList.contains('a-confirmer')) { action(); return; }
      annulerConfirmations();
      bouton.textContent = 'Perdre cette nuit ?';
      bouton.classList.add('a-confirmer');
    });
    bouton.addEventListener('blur', bouton.annuler);
  }
  function annulerConfirmations() { bRecommencer.annuler(); bQuitter.annuler(); }

  const curseurs = [['general', 'Volume général'], ['effects', 'Effets sonores'], ['voices', 'Voix / appels']]
    .map(([id, nom]) => {
      const ligne = creer('label', 'pause-volume');
      const c = creer('input');
      const valeur = creer('span', 'pause-valeur');
      c.type = 'range'; c.min = 0; c.max = 100; c.step = 5;
      c.addEventListener('input', () => { valeur.textContent = c.value; Volumes.regler(id, c.value); });
      ligne.append(creer('span', 'pause-nom', nom), c, valeur);
      sons.append(ligne);
      return { relire() { c.value = Math.round(Volumes.lire(id)); valeur.textContent = c.value; } };
    });

  document.body.append(ecran);

  // ── Bouton II à côté de l'heure ──

  const bPause = creer('button');
  bPause.id = 'btn-pause';
  bPause.title = 'Pause (Échap)';
  bPause.setAttribute('aria-label', 'Pause');
  bPause.addEventListener('click', ouvrir);
  if ($('hud-time')) $('hud-time').append(bPause);

  // ── Ouvrir / fermer ──

  // L'écran de jeu est caché avant, après, et pendant un jumpscare : pas de pause possible.
  const enPartie = () => !!ecranJeu && !ecranJeu.classList.contains('hidden');

  function ouvrir() {
    if (ouvert || !enPartie()) return;
    ouvert = true;
    // Lâcher la boîte à musique si on était en train de la remonter
    const remontoir = $('btn-rewind-musicbox');
    if (remontoir) remontoir.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    Horloge.arreter();
    coupes = Volumes.tous().filter(a => !a.paused && !a.ended);
    coupes.forEach(a => a.pause());
    info.textContent = $('hud-night').textContent + ' — ' + $('hud-hour').textContent;
    annulerConfirmations();
    curseurs.forEach(c => c.relire());
    document.body.classList.add('en-pause');
    ecran.classList.remove('hidden');
    bReprendre.focus({ preventScroll: true });
  }

  function fermer() {
    if (!ouvert) return;
    ouvert = false;
    ecran.classList.add('hidden');
    document.body.classList.remove('en-pause');
    coupes.forEach(a => { const p = a.play(); if (p && p.catch) p.catch(() => {}); });
    coupes = [];
    Horloge.reprendre();
  }

  document.addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key !== 'Escape' && e.key.toLowerCase() !== 'p') return;
    if (!ouvert && !enPartie()) return;
    e.preventDefault();
    ouvert ? fermer() : ouvrir();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) ouvrir(); });

  // ── Game Over : « Recommencer » à côté de « Retour au menu » ──

  function menuMort(boutonMenu) {
    const encore = creer('button', 'death-btn visible', 'Recommencer la nuit');
    encore.addEventListener('click', recommencer);
    boutonMenu.before(encore);
    boutonMenu.classList.add('second');
    menuFin = [encore, boutonMenu];
  }

  // ── Fin de nuit : continuer ou revenir au menu ──

  function menuEntreNuits(ecranFin) {
    if (menuFin) return;
    const boutons = creer('div', 'fin-boutons');
    const menu = creer('button', 'pause-btn', 'Retour au menu');
    menu.addEventListener('click', () => allerA(RETOUR));
    menuFin = [menu];
    if (reglages.suivante) {
      const n = Number(reglages.nuit) + 1;
      const suite = creer('button', 'pause-btn', 'Nuit ' + n);
      suite.addEventListener('click', () => { Save.startNight(n); allerA(reglages.suivante); });
      boutons.append(suite);
      menuFin.unshift(suite);
    }
    boutons.append(menu);
    ecranFin.append(boutons);
  }

  // ── Manette : Start = pause, croix / joystick = choisir, A = valider, B = reprendre ──

  const avant = {};
  function appuye(cle, oui) { const neuf = oui && !avant[cle]; avant[cle] = oui; return neuf; }

  setInterval(() => {
    let g = null;
    try { g = Array.from(navigator.getGamepads()).find(m => m && m.connected); } catch (e) {}
    if (!g) return;
    const bouton = i => !!(g.buttons[i] && g.buttons[i].pressed);
    const start  = appuye('start', bouton(9));
    const ok     = appuye('ok', bouton(0));
    const retour = appuye('retour', bouton(1));
    const haut   = appuye('haut',   bouton(12) || g.axes[1] < -0.55);
    const bas    = appuye('bas',    bouton(13) || g.axes[1] >  0.55);
    const gauche = appuye('gauche', bouton(14) || g.axes[0] < -0.55);
    const droite = appuye('droite', bouton(15) || g.axes[0] >  0.55);

    if (start) { ouvert ? fermer() : ouvrir(); return; }
    if (ouvert && retour) { fermer(); return; }

    const choix = ouvert ? Array.from(ecran.querySelectorAll('button, input')) : menuFin;
    if (!choix) return;
    const ici = document.activeElement;
    const rang = choix.indexOf(ici);
    if (ici && ici.type === 'range' && rang >= 0 && (gauche || droite)) {
      ici.value = Number(ici.value) + (droite ? 5 : -5);
      ici.dispatchEvent(new Event('input'));
    } else if (haut || gauche) {
      choix[rang < 0 ? 0 : Math.max(0, rang - 1)].focus();
    } else if (bas || droite) {
      choix[rang < 0 ? 0 : Math.min(choix.length - 1, rang + 1)].focus();
    } else if (ok) {
      if (rang < 0) choix[0].focus();
      else if (ici.tagName === 'BUTTON') ici.click();
    }
  }, 50);

  // ── Succès « Voyeur » : toutes les caméras dans la même nuit ──

  const cameras = Array.from(document.querySelectorAll('.map-room[data-room]'));
  const vues = new Set(['cellier']);          // caméra affichée au début de la nuit
  cameras.forEach(el => el.addEventListener('click', () => {
    if (!enPartie() || !$('panel-maintenance').classList.contains('hidden')) return;
    vues.add(el.dataset.room);
    if (vues.size === cameras.length && window.Achievements) Achievements.unlock('all_cameras');
  }));

  return { enPause: () => ouvert, ouvrir, fermer, menuMort, menuEntreNuits };

})();
