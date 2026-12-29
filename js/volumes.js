/* ═══════════════════════════════════════════
   VOLUMES.JS — applique les réglages « Audio » des options
   à tous les sons de la page, tout de suite et partout.
   Les scripts du jeu gardent leurs volumes d'origine (son.volume = 0.65) ;
   ce fichier les multiplie par les réglages du joueur.
   80 % (le réglage de départ) = le volume prévu par le jeu.
   À charger après les balises <audio>/<video> et avant les scripts du jeu.
════════════════════════════════════════════ */
window.Volumes = (() => {

  const PREFIXE = 'fnaf_opt_vol-';           // mêmes clés que js/options.js
  const DEPART  = 80;
  const natif   = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'volume');
  const suivis  = new Map();                 // élément → volume demandé par le jeu
  const borner  = v => Math.min(1, Math.max(0, Number(v) || 0));

  function lire(id) {                        // id : 'general' | 'effects' | 'voices'
    try {
      const v = parseFloat(localStorage.getItem(PREFIXE + id));
      return isNaN(v) ? DEPART : v;
    } catch (e) { return DEPART; }
  }

  function facteur(el) {
    const general = lire('general') / DEPART;
    if (/^audio-|merci/.test(el.id)) return general;                     // musiques
    return general * lire(/call/.test(el.id) ? 'voices' : 'effects') / DEPART;
  }

  function poser(el) {
    try { natif.set.call(el, borner(suivis.get(el) * facteur(el))); } catch (e) {}
  }

  function suivre(el) {
    if (suivis.has(el)) return el;
    suivis.set(el, natif.get.call(el));
    Object.defineProperty(el, 'volume', {
      configurable: true,
      get: () => suivis.get(el),
      set: v => { suivis.set(el, borner(v)); poser(el); },
    });
    poser(el);
    return el;
  }

  function appliquer() { suivis.forEach((_, el) => poser(el)); }

  function regler(id, valeur) {
    try { localStorage.setItem(PREFIXE + id, String(valeur)); } catch (e) {}
    appliquer();
  }

  // Son créé à la volée (rejouable même si le précédent n'est pas fini)
  function nouveauSon(src, volume) {
    const a = suivre(new Audio(src));
    a.volume = volume;
    const oublier = () => suivis.delete(a);
    a.addEventListener('ended', oublier);
    a.addEventListener('error', oublier);
    return a;
  }

  document.querySelectorAll('audio, video').forEach(suivre);

  return { lire, regler, appliquer, nouveauSon, tous: () => Array.from(suivis.keys()) };

})();
