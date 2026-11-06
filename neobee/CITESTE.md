# NeoBee — componenta comuna, fara AI
Fisiere noi: neobee/neobee.js, neobee/neobee-mesaje.js, neobee-demo.html. Paginile existente NU sunt schimbate.
Pe o pagina: <script src="neobee/neobee.js" data-auto data-salut="bunVenit" defer></script>
Din cod: const nb = NeoBee.creeaza({...}); nb.spune('hol'); nb.mergi(.3,.6); nb.intra(); nb.reia(); nb.sunet(true);
Mesajele se schimba in neobee/neobee-mesaje.js (fr, en, ro).
Decizii: plutire 7 px / 2,8 s; o singura bula (aspect hol, ascundere dupa regula escape game); tragere cu mouse si deget.
Voyage 3D isi pastreaza NeoBee din scena 3D; componenta este pentru paginile 2D.
