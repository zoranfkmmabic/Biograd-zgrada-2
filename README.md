# MP Premium · Biograd na Moru · Zgrada B

Statična web stranica za stambeni projekt u Biogradu na Moru: završena **zgrada A** (Put Grande) i nova **zgrada B** (Ulica Krešimira Ćosića 1) (6 stanova, 4.000 €/m², ulaz s istočne strane).

## Pokretanje
Nema build koraka. Otvorite `index.html` u pregledniku ili poslužite mapu bilo kojim statičkim serverom:

```
python -m http.server 8000
```

## Objava
Javni link (GitHub Pages): https://zoranfkmmabic.github.io/Biograd-zgrada-2/

GitHub Pages: Settings → Pages → Deploy from branch → `main` / root.

## Dokumentacija
- [CONCEPT.md](CONCEPT.md): ideja i ciljevi
- [ARCHITECTURE.md](ARCHITECTURE.md): tehnička struktura
- [FEATURES.md](FEATURES.md): funkcionalnosti
- [UI_UX.md](UI_UX.md): dizajn i korisničko iskustvo

## 3D prikaz
`js/zgrada3d.js` crta interaktivni 3D model zgrade B (Three.js r128, lokalno u `js/`). Model je ilustrativan, nije u mjerilu. Prikaz „Po etažama” razmakne katove i oboji stanove prema statusu iz niza `U`.

## SEO
Naslov i opis s ključnim riječima, jedan H1, schema.org (ApartmentComplex + Offer po stanu), Open Graph, `sitemap.xml`, `robots.txt` i `llms.txt` za AI agente. Kad se promijeni status ili cijena stana, ažurirajte i JSON-LD u `<head>` te `llms.txt`.
