# NeoBee — componenta comuna, fara AI
Fisiere noi: neobee/neobee.js, neobee/neobee-mesaje.js, neobee-demo.html. Paginile existente NU sunt schimbate.
Pe o pagina: <script src="neobee/neobee.js" data-auto data-salut="bunVenit" defer></script>
Din cod: const nb = NeoBee.creeaza({...}); nb.spune('hol'); nb.mergi(.3,.6); nb.intra(); nb.reia(); nb.sunet(true);
Mesajele se schimba in neobee/neobee-mesaje.js (fr, en, ro).
Decizii: plutire 7 px / 2,8 s; o singura bula (aspect hol, ascundere dupa regula escape game); tragere cu mouse si deget.
Voyage 3D isi pastreaza NeoBee din scena 3D; componenta este pentru paginile 2D.

## Inregistrare (neobee-demo.html, fila „● Înregistrare”)
Apasa Inregistreaza, trage NeoBee, alege optional cum sta (Salut, Fata, Spate, Profil, Zbor), apoi Opreste.
Traseele (max. 10, max. 60 s) raman doar in browserul tau. „Copiaza” da un rand nb.reda({...}); care reda traseul pe orice pagina cu NeoBee.
Pozitiile sunt in procente din ecran, deci traseul merge si pe telefon. Fara poze alese, NeoBee se intoarce singura dupa directie.
- La sfarsitul unui traseu NeoBee sta cu fata si spune mesajul „prezentare” (Bine ai venit! Pot să îți prezint FABRIKQ?).
- La intrebare apar butoanele Da / Nu. Da: merge inainte spre poarta (secventa de intrare). Nu: se intoarce cu spatele, revine in coltul ei si spune „Bine, poate altă dată!”.

## Loc de joaca public: neobee-joaca.html
Fara panou: cruce de sageti jos in stanga (✈ in mijloc = zbor), tastele ↑↓←→ / WASD / ZQSD, tragere cu degetul pe telefon.
Bara sus: ← hol, ● inregistreaza, ▶ reda ultimul traseu, limba (FR la pornire). In hol: „🐝 Jouer” langa „Accueil”.
API nou: nb.muta(dx, dy) in pixeli.
