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

  /* Langue : même choix que le site (localStorage « langue », sinon la langue du navigateur). */
  var LG = (function () { var x; try { x = localStorage.getItem('langue'); } catch (e) {} return x || ((navigator.languages || [navigator.language || 'fr']).some(function (l) { return /^fr/i.test(l); }) ? 'fr' : 'en'); })();
  var EN = LG === 'en';
  var T = function (fr, en) { return EN ? en : fr; };
  if (EN) {
    document.documentElement.lang = 'en'; document.title = 'Artist area · MISÉ Records';
    [].forEach.call(document.querySelectorAll('[data-en]'), function (el) { el.textContent = el.getAttribute('data-en'); });
    [].forEach.call(document.querySelectorAll('[data-en-ph]'), function (el) { el.placeholder = el.getAttribute('data-en-ph'); });
  }
  var lg = $('lg');
  lg.textContent = EN ? 'Français' : 'English'; lg.lang = EN ? 'fr' : 'en';
  lg.addEventListener('click', function () { try { localStorage.setItem('langue', EN ? 'fr' : 'en'); } catch (e) {} location.reload(); });

  function appel(fn, args) {
    return fetch(EXEC, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, args: args }) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.ok) return j.r; throw new Error(j && j.e ? j.e : 'Erreur'); });
  }

  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = c.value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { m.textContent = T('Entre un courriel valide.', 'Enter a valid email.'); c.focus(); return; }
    b.disabled = true; m.textContent = T('Envoi…', 'Sending…');
    appel('portailConnexion', [v]).then(function () {
      m.textContent = T('Si ce courriel est inscrit chez MISÉ, ton lien vient de partir. Regarde aussi tes courriels indésirables.', 'If this email is registered with MISÉ, your link is on its way. Check your spam folder too.');
      b.textContent = T('Renvoyer le lien', 'Send the link again'); b.disabled = false;
    }).catch(function (er) {
      m.textContent = er && er.message && er.message !== 'Failed to fetch' ? er.message : T('Connexion impossible. Réessaie dans un instant.', 'Can’t connect. Try again in a moment.');
      b.disabled = false;
    });
  });

  function choix(acces) {
    var ul = $('ch'); ul.innerHTML = '';
    acces.forEach(function (a) {
      if (!OK_URL.test(String(a.url))) return;
      var li = document.createElement('li'), l = document.createElement('a');
      l.href = a.url; l.textContent = a.titre || T('Mon espace', 'My space'); li.appendChild(l); ul.appendChild(li);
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
          m.textContent = T('Connexion…', 'Signing in…');
          appel('portailConnexionGoogle', [r.credential]).then(function (x) {
            var a = (x && x.acces) || [];
            var bons = a.filter(function (y) { return OK_URL.test(String(y.url)); });
            if (bons.length === 1) { location.href = bons[0].url; return; }
            m.textContent = bons.length ? T('Choisis ton espace :', 'Choose your space:') : T('Aucun espace trouvé pour ce compte.', 'No space found for this account.');
            choix(bons);
          }).catch(function (er) { m.textContent = er && er.message ? er.message : T('Connexion Google impossible. Utilise ton courriel.', 'Google sign-in failed. Use your email.'); });
        }
      });
      $('gz').hidden = false;
      google.accounts.id.renderButton($('g'), { theme: 'filled_black', size: 'large', shape: 'rectangular', text: 'signin_with', locale: EN ? 'en' : 'fr-CA', width: Math.min(400, $('g').clientWidth || 360) });
    };
    document.head.appendChild(s);
  }
})();
