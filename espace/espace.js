/* Espace artistes : connexion au portail MISÉ (Apps Script « MISÉ - Portail artiste », v48).
   Courriel : le portail envoie le ou les liens personnels au courriel s'il est inscrit (onglet Portail ou Fiches ayants droit).
   Google : actif seulement quand GOOGLE_ID est rempli (ID client OAuth Web, Google Cloud) et que la propriété
   GOOGLE_CLIENT_ID du script porte la même valeur. */
(function () {
  var EXEC = 'https://script.google.com/macros/s/AKfycbzZYZhzy2GCF25q562CAOs4Alnr5ePmA-pgrTF9V_X7Gy2wXt-7PycqO4d_n_AWJ4Pq/exec';
  var GOOGLE_ID = '';
  var OK_URL = /^https:\/\/(liens\.miserecords\.ca\/portail\/|script\.google\.com\/macros\/s\/)/;
  var $ = function (i) { return document.getElementById(i); };
  var f = $('f'), c = $('c'), m = $('m'), b = $('b');

  function appel(fn, args) {
    return fetch(EXEC, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, args: args }) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.ok) return j.r; throw new Error(j && j.e ? j.e : 'Erreur'); });
  }

  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = c.value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { m.textContent = 'Entre un courriel valide.'; c.focus(); return; }
    b.disabled = true; m.textContent = 'Envoi…';
    appel('portailConnexion', [v]).then(function () {
      m.textContent = 'Si ce courriel est inscrit chez MISÉ, ton lien vient de partir. Regarde aussi tes courriels indésirables.';
      b.textContent = 'Renvoyer le lien'; b.disabled = false;
    }).catch(function (er) {
      m.textContent = er && er.message && er.message !== 'Failed to fetch' ? er.message : 'Connexion impossible. Réessaie dans un instant.';
      b.disabled = false;
    });
  });

  function choix(acces) {
    var ul = $('ch'); ul.innerHTML = '';
    acces.forEach(function (a) {
      if (!OK_URL.test(String(a.url))) return;
      var li = document.createElement('li'), l = document.createElement('a');
      l.href = a.url; l.textContent = a.titre || 'Mon espace'; li.appendChild(l); ul.appendChild(li);
    });
    ul.hidden = !ul.children.length;
  }

  if (GOOGLE_ID) {
    var s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = function () {
      if (!window.google || !google.accounts || !google.accounts.id) return;
      google.accounts.id.initialize({
        client_id: GOOGLE_ID, ux_mode: 'popup',
        callback: function (r) {
          m.textContent = 'Connexion…';
          appel('portailConnexionGoogle', [r.credential]).then(function (x) {
            var a = (x && x.acces) || [];
            var bons = a.filter(function (y) { return OK_URL.test(String(y.url)); });
            if (bons.length === 1) { location.href = bons[0].url; return; }
            m.textContent = bons.length ? 'Choisis ton espace :' : 'Aucun espace trouvé pour ce compte.';
            choix(bons);
          }).catch(function (er) { m.textContent = er && er.message ? er.message : 'Connexion Google impossible. Utilise ton courriel.'; });
        }
      });
      $('gz').hidden = false;
      google.accounts.id.renderButton($('g'), { theme: 'filled_black', size: 'large', shape: 'rectangular', text: 'signin_with', locale: 'fr-CA', width: Math.min(400, $('g').clientWidth || 360) });
    };
    document.head.appendChild(s);
  }
})();
