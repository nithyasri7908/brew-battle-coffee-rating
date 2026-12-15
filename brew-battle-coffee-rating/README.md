# BREW BATTLE — Coffee Rating & Voting Application

**Tagline:** *Every Cup Has a Champion.*

BREW BATTLE is a full-stack specialty coffee rating and real-time voting web application. Users browse signature espresso and milk drinks, cast votes backed by an atomic SQLite3 database via a Python Flask REST API, and watch the live Top 3 leaderboard and voting analytics update immediately from persistent server state.

---

## Project Objective

Build a production-ready coffee voting application where every click on a **Vote** button executes an atomic database update (`UPDATE items SET votes = votes + 1 WHERE id = ?`), ensuring:

- All votes are persisted in SQLite3 rather than browser memory or `localStorage`.
- Rapid, consecutive clicks are counted accurately without race conditions.
- Vote counts survive backend server restarts and redeployments.
- The frontend and backend deploy cleanly as independent services on **Netlify** and **Render**.

---

## Features

- **Live SQLite Voting:** Every vote calls `POST /items/<id>/vote` and updates UI counts strictly from the server JSON response.
- **Top 3 Leaderboard:** Dynamically highlights the current `#1` Coffee Champion and ranks the top three contenders.
- **Voting Analytics:** Real-time calculation of total votes cast, leader vote share (`%`), lead margin, and distribution bars across all contenders.
- **Search & Filter:** Instant search by coffee name with empty-state recovery.
- **Dark & Light Mode:** Full theme switching using semantic CSS variables with accessible contrast.
- **Resilient UX:** Loading skeletons, error banners with retry, accessible toast notifications, and responsive mobile navigation.

---

## Technology Stack

### Frontend
- **HTML5**
- **CSS3** (Custom properties, responsive Grid/Flexbox, Light & Dark mode)
- **Vanilla JavaScript (ES6+)** with **Fetch API** and safe DOM rendering (`createElement` / `textContent`)

### Backend
- **Python 3.11+**
- **Flask** & **Flask-CORS**
- **Gunicorn** (WSGI production server)

### Database & Hosting
- **SQLite3** (WAL journal mode + atomic SQL transactions)
- **Netlify** (Frontend static hosting)
- **Render** (Backend Web Service + Persistent Disk)
- **GitHub** (Version control & CI/CD integration)

---

## Folder Structure

```text
brew-battle-coffee-rating/
├── frontend/
│   ├── assets/
│   │   ├── americano.jpg
│   │   ├── cappuccino.jpg
│   │   ├── espresso.jpg
│   │   ├── latte.jpg
│   │   ├── macchiato.jpg
│   │   └── mocha.jpg
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   └── netlify.toml
├── backend/
│   ├── app.py
│   ├── database.py
│   ├── requirements.txt
│   └── .gitignore
├── .gitignore
└── README.md
```

---

## Installation & Local Setup

### 1. Clone the Repository

```bash
git clone https://github.com/<your-username>/brew-battle-coffee-rating.git
cd brew-battle-coffee-rating
```

### 2. Backend Setup (Flask + SQLite3)

```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

By default, the Flask API runs at `http://127.0.0.1:5000` and initializes `backend/brew_battle.db` only if the `items` table is empty.

### 3. Frontend Setup (Local Static Server)

Open a second terminal:

```bash
cd frontend
python3 -m http.server 8080
```

Visit `http://localhost:8080` in your browser. When running on `localhost` or `127.0.0.1`, `frontend/script.js` automatically targets `http://127.0.0.1:5000`.

---

## Database Details

- **Engine:** SQLite3 (`WAL` mode enabled, `busy_timeout = 5000ms`)
- **Table:** `items`
  - `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
  - `name` (`TEXT NOT NULL UNIQUE`)
  - `votes` (`INTEGER NOT NULL DEFAULT 0 CHECK (votes >= 0)`)
- **Predefined Seed Items (inserted only when `COUNT(*) = 0`):**
  1. Cappuccino
  2. Espresso
  3. Latte
  4. Mocha
  5. Americano
  6. Macchiato
- **Persistence Guarantee:** `init_db()` uses `CREATE TABLE IF NOT EXISTS` and checks `SELECT COUNT(*) FROM items` before seeding, so existing votes are never overwritten or reset when the server restarts.

---

## API Documentation

### `GET /health`
Health check endpoint confirming the Flask service and SQLite database connection.

**Response (`200 OK`):**
```json
{
  "status": "ok",
  "database": "connected"
}
```

### `GET /items`
Retrieves all coffee contenders ordered by `votes DESC, id ASC`.

**Response (`200 OK`):**
```json
[
  { "id": 1, "name": "Cappuccino", "votes": 12 },
  { "id": 2, "name": "Espresso", "votes": 9 },
  { "id": 3, "name": "Latte", "votes": 6 }
]
```

### `POST /items/<id>/vote`
Atomically increments the vote count for the specified coffee item using:

```sql
UPDATE items SET votes = votes + 1 WHERE id = ?
```

**Success Response (`200 OK`):**
```json
{
  "id": 1,
  "name": "Cappuccino",
  "votes": 13
}
```

**Error Response (`404 Not Found`):**
```json
{
  "error": "Coffee item with id 999 not found"
}
```

---

## Testing Instructions

Verify all 10 core scenarios locally and after deployment:

1. **All 6 Coffee Items Displayed:** Open the app and confirm Cappuccino, Espresso, Latte, Mocha, Americano, and Macchiato render.
2. **Single Vote Increment:** Click **Vote** on any coffee and confirm its count increases by `+1`.
3. **Rapid Repeated Clicks:** Click **Vote** 5 times rapidly and verify via `curl http://127.0.0.1:5000/items` that all 5 votes were persisted.
4. **Persistence Across Restart:** Stop the Flask server (`Ctrl+C`), restart `python app.py`, and confirm vote totals remain intact.
5. **Unknown ID Returns 404:**
   ```bash
   curl -i -X POST http://127.0.0.1:5000/items/9999/vote
   ```
   Confirm HTTP `404` JSON response.
6. **Descending Sort Order:** Vote one coffee higher than the others and refresh; confirm cards and leaderboard sort by highest votes first.
7. **Leaderboard Highlights Leader:** Verify the `#1` coffee in the Top 3 Podium and hero spotlight displays the **Champion** badge.
8. **Authoritative Server Counts:** Confirm displayed counts match `GET /items` JSON after page reload.
9. **Netlify Frontend Check:** Open your deployed `https://<site>.netlify.app` URL and cast votes without browser console or CORS errors.
10. **Render Backend Check:** Call `https://<service>.onrender.com/health` and `https://<service>.onrender.com/items` to verify persistent disk state across service restarts.

---

## GitHub Setup Instructions

1. Create a new public repository on GitHub named `brew-battle-coffee-rating`.
2. Initialize Git inside `brew-battle-coffee-rating/` and push:

```bash
cd brew-battle-coffee-rating
git init
git add .
git commit -m "Initial commit: BREW BATTLE Coffee Rating & Voting Application"
git branch -M main
git remote add origin https://github.com/<your-username>/brew-battle-coffee-rating.git
git push -u origin main
```

---

## Render Backend Deployment (with Persistent Disk)

1. Sign in to [Render](https://render.com) and click **New +** -> **Web Service**.
2. Connect your GitHub repository `brew-battle-coffee-rating`.
3. Configure the service settings:
   - **Root Directory:** `backend`
   - **Runtime:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `gunicorn app:app`
4. **Add a Persistent Disk** (required so SQLite votes survive deployments and restarts):
   - Go to **Disks** -> **Add Disk**
   - **Name:** `brew-battle-sqlite`
   - **Mount Path:** `/var/data`
   - **Size:** `1 GB`
5. Add **Environment Variables**:
   - `DATABASE_PATH` = `/var/data/brew_battle.db`
   - `ALLOWED_ORIGINS` = `https://<your-netlify-site>.netlify.app`
6. Deploy and verify `https://<your-render-service>.onrender.com/health` returns `{"status": "ok", "database": "connected"}`.

---

## Netlify Frontend Deployment

1. Update `<meta name="api-base-url" content="https://<your-render-service>.onrender.com" />` in `frontend/index.html` and commit/push to GitHub.
2. Sign in to [Netlify](https://app.netlify.com) and click **Add new site** -> **Import an existing project**.
3. Select your GitHub repository `brew-battle-coffee-rating`.
4. Configure build settings:
   - **Base directory:** `frontend`
   - **Build command:** *(leave blank)*
   - **Publish directory:** `.`
5. Click **Deploy site**.
6. Copy your live Netlify URL (e.g. `https://brew-battle.netlify.app`) and confirm it matches `ALLOWED_ORIGINS` in your Render environment variables.

---

## Screenshots

- **Hero & Coffee Champion Spotlight:** Warm espresso/cream layout highlighting the `#1` ranked coffee.
- **Top 3 Leaderboard & Voting Analytics:** Real-time podium rankings, leader share percentages, and distribution bars.
- **Contenders Voting Grid & Dark Mode:** Responsive 3-column coffee cards with live search and accessible Light/Dark themes.
