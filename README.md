# 2048 Pro — Play & Earn

A Django-powered, animated, monetizable 2048 game with combo multipliers, particle effects, achievements, daily rewards, missions, a coin economy, and real-Naira withdrawals.

## What's actually built (read this first)

The original brief was enormous — essentially a full social-gaming platform with live spectator mode, friend systems, push notifications, multi-currency wallets, a shop, seasonal events, and native mobile apps. Building *all* of that as a working, tested product in one pass isn't realistic, so this delivers a genuinely solid, fully-functional **core** and is honest about what's deferred.

**Fully built and tested:**
- Complete 2048 engine (4×4, all four directions, correct merge rules) — 43 passing unit tests in `test-engine.js`
- Animated UI: tile slide/merge/spawn animations, particle bursts that scale by tile tier, floating reaction text ("Nice 😎" → "Impossible 🤯"), screen shake on big merges, synthesized sound effects (Web Audio, no external audio files needed)
- Combo multiplier system (×2 at 3 consecutive merges, ×3 at 5, ×5 at 8)
- Single-use undo per game
- 7 switchable themes (Dark, Light, Neon, Galaxy, Fire, Ice, Cyberpunk) persisted in `localStorage`
- Full auth (register/login/logout/profile), with referral codes and welcome bonus
- Server-authoritative score validation (basic anti-cheat — rejects impossible score jumps and backwards scores)
- 15 achievements + 6 daily/weekly missions, both unlocking **immediately mid-game**, not just at game-over
- Coin economy: scores convert to coins, daily login rewards with streak bonus, referral bonus coins
- Withdrawal request flow (OPay, PalmPay, Kuda, GTBank, Zenith, First Bank, UBA, Access, Moniepoint, PayPal) with admin approval/rejection actions that email the player and update their ledger
- Global leaderboard (daily/weekly/monthly/all-time)
- Full Django admin: ban/unban users, approve/reject withdrawals, manage achievements & missions
- PWA manifest, Terms & Privacy pages
- Resume-after-refresh (active session reload)

**Deliberately deferred (noted, not silently dropped):**
- Live WebSocket leaderboard / spectator mode / replays — `channels` is in `requirements.txt` but not wired up
- Celery/Redis background jobs — settings are present but everything currently runs synchronously, which is fine at small-to-medium scale
- Shop system, cosmetic purchases, lucky wheel, friends/online-status, push notifications
- Real payment gateway API calls (Paystack/VTPass) — withdrawals are currently a request queue an admin approves manually, which is actually the safer starting point for a real-money feature
- Native iOS/Android apps

Building these is straightforward given the existing architecture (the models, URLs, and coin ledger are already shaped to support them) — happy to build out any of them next; just say which one.

## Tech stack

Django 4.2 · SQLite (dev) / PostgreSQL (prod) · vanilla JS (no build step) · Web Audio API · Canvas particles · Whitenoise for static files · Gunicorn

## Local setup

### Windows (PowerShell)

```powershell
cd 2048pro
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
python manage.py migrate
python manage.py seed_game_data
python manage.py createsuperuser
python manage.py runserver
```

> If `Activate.ps1` is blocked, run PowerShell as Administrator once and execute:
> `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser`

### macOS / Linux

```bash
cd 2048pro
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py seed_game_data
python manage.py createsuperuser
python manage.py runserver
```

Visit `http://localhost:8000`. Admin panel is at `/admin/`.

### Running the engine tests

```bash
node test-engine.js
```

## Project structure

```
config/             Django settings, root URLs
apps/accounts/       Custom user model, auth views, profile
apps/game/           Game sessions, achievements, missions, withdrawals, the API
apps/leaderboard/    Leaderboard aggregation
templates/           Server-rendered HTML (base + per-app)
static/css/          main.css (tokens/layout), game.css (board/tiles), themes.css
static/js/           game-engine.js (pure logic), game-ui.js (DOM+API), particles.js, sounds.js, theme.js
```

## Deploying to Render

1. Push this project to GitHub.
2. In Render, choose **New → Blueprint**, point it at the repo — `render.yaml` defines the web service and free PostgreSQL database automatically.
3. Render runs `build.sh` (installs deps, collects static, migrates, seeds achievements/missions) then starts Gunicorn.
4. Set real values for `EMAIL_HOST_USER` / `EMAIL_HOST_PASSWORD` in the Render dashboard if you want real withdrawal-approval emails to send (otherwise they just log to Render's console).

If you'd rather deploy manually instead of via the Blueprint, the `Procfile` and `build.sh` work the same way on most Heroku-style platforms.

## Coin economy defaults (tune in `config/settings.py → GAME_CONFIG`)

| Setting | Default |
|---|---|
| Coins per point scored | 0.001 (1,000 points = 1 coin) |
| Naira per coin | ₦0.01 |
| Minimum withdrawal | 10,000 coins (₦100) |
| Referral bonus | 200 coins |
| Daily reward base | 50 coins (+10/streak day, capped at +200) |

These are starting points, not calibrated against real Nigerian ad/CPM revenue — adjust once you have real traffic data.
