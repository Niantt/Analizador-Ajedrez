# Analizador de partidas

Analiza tus partidas de Chess.com y Lichess con Stockfish, directamente en el navegador o en el celular.

Incluye Stockfish 19 (GPL v3, ver `sf/`) y chess.js 0.10.3 (BSD-2).

## Cuentas

`functions/api/[accion].js` guarda el progreso de cada cuenta con Cloudflare Pages Functions y una base D1. Necesita un binding D1 llamado `DB` en el proyecto de Pages; las tablas se crean solas. Para probarlo en tu PC: `npx wrangler pages dev . --d1 DB --port 8788`.

La variable `DUENO` del proyecto de Pages es el usuario que puede generar códigos de recuperación para los demás. Sin ella, nadie puede.
