# Arhitektura

## Tehnologija
- Čisti **HTML + CSS + JavaScript**, bez frameworka i bez build koraka.
- Fontovi: Google Fonts (Fraunces za naslove, Manrope za tekst).
- Slike u **WebP** formatu u mapi `img/`.
- Hosting: bilo koji statički hosting (GitHub Pages, Netlify, cPanel).

## Struktura
```
index.html        cijela stranica (stilovi i skripta su unutra)
img/              fotografije i vizualizacije
README.md         upute
CONCEPT.md, ARCHITECTURE.md, FEATURES.md, UI_UX.md
```

## Podaci
Stanovi su definirani u nizu `U` u skripti na dnu `index.html`:
```js
{id:'S4', fl:'1. kat', lv:1, side:'istok', m2:63.82, sold:false, rooms:[...], txt:'...'}
```
- Cijena se računa automatski: `m2 × PRICE` (`PRICE = 4000`).
- Promjena statusa: `sold:true/false`.
- Fasada (SVG), tablica, detalji stana, brojke u zaglavlju i izbornik u kontakt-obrascu generiraju se iz tog niza.

Zgrada A je u nizu `A` (`[oznaka, etaža, m², prodano 0/1]`).

## Obrazac za upit
Stranica nema poslužitelj. Obrazac pripremi poruku i otvori korisnikov e-mail program (`mailto:`) s popunjenim tekstom.

## Pristupačnost i responzivnost
- Mobilni prikaz ispod 600 px, tablet ispod 900 px.
- Fasada je navigabilna tipkovnicom (Tab, Enter).
- Poštuje `prefers-reduced-motion` i tamni način rada.
