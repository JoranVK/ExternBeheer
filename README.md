# Pear Webshop

Simpele PHP/XAMPP webapp met RAWG-integratie.

## Setup

1. Zet de map in je XAMPP `htdocs`.
2. Vul je RAWG API-key in in `config.php`.
3. Open de site via XAMPP en gebruik `index.php`.

## Opzet

- `index.php` - frontend
- `api.php` - lokale proxy naar RAWG
- `src/RawgClient.php` - API client
- `src/GameService.php` - OOP service en datanormalisatie
- `assets/app.js` - frontend logica
- `assets/style.css` - styling
