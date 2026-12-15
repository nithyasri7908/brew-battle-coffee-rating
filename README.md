☕ BREW BATTLE

Every Cup Has a Champion!

BREW BATTLE is a web-based Coffee Rating and Voting Application that allows users to explore different coffee varieties, cast their votes, and view a live leaderboard based on voting results.

🚀 Features

- View a collection of coffee varieties.
- Vote for your favourite coffee.
- Real-time voting count updates.
- Dynamic leaderboard sorted by highest votes.
- Coffee Champion – highlights the most-voted coffee.
- Search and filter coffee items.
- Responsive design for mobile, tablet, and desktop.
- SQLite database for storing voting information.
- Flask REST API for backend operations.

🛠️ Technologies Used

Frontend

- HTML5
- CSS3
- JavaScript

Backend

- Python
- Flask
- REST API

Database

- SQLite

Deployment

- GitHub
- Netlify – Frontend
- Render – Backend

☕ Coffee Collection

The application includes:

1. Cappuccino
2. Espresso
3. Latte
4. Mocha
5. Americano
6. Macchiato

⚙️ Application Workflow

1. User opens the BREW BATTLE website.
2. The frontend fetches coffee items from the Flask API.
3. Coffee details and current vote counts are displayed.
4. User selects a coffee and clicks the Vote button.
5. The backend updates the vote count in the SQLite database.
6. The leaderboard displays coffees in descending order of votes.
7. The Coffee Champion is identified based on the highest vote count.

🔗 API Endpoints

Method| Endpoint| Description
GET| "/items"| Retrieve all coffee items
POST| "/items/<id>/vote"| Vote for a coffee item

API Functionality

- Returns all available coffee items.
- Increments the selected coffee's vote count.
- Updates voting information in SQLite.
- Sorts coffee items by vote count.
- Returns HTTP 404 if the requested coffee item does not exist.

📁 Project Structure

brew-battle-coffee-rating/
│
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── backend/
│   ├── app.py
│   ├── requirements.txt
│   └── database.db
│
├── screenshots/
│
└── README.md

Note: Keep the actual project structure consistent with your GitHub repository. The runtime SQLite database should be stored using persistent storage in deployment, not committed as a live database file.

💻 Local Installation

1. Clone the Repository

git clone https://github.com/YOUR-USERNAME/brew-battle-coffee-rating.git

2. Navigate to Backend

cd brew-battle-coffee-rating/backend

3. Install Dependencies

pip install -r requirements.txt

4. Run the Backend

python app.py

5. Open the Frontend

Open "frontend/index.html" in your browser or run it using a local development server.

🌐 Deployment

Frontend – Netlify

- Connect the GitHub repository to Netlify.
- Set the correct frontend folder as the publish directory.
- Deploy the website.

Backend – Render

- Connect the GitHub repository to Render.
- Select the backend folder as the root directory.
- Install dependencies using "pip install -r requirements.txt".
- Start the application using "gunicorn app:app".
- Configure the frontend API URL and CORS settings.
- Configure persistent storage for the SQLite database.

🎯 Project Objective

The main objective of BREW BATTLE is to create an interactive platform where users can vote for their favourite coffee varieties and discover the most popular coffee through a dynamic voting and ranking system.

🔮 Future Enhancements

- User login and registration.
- One vote per user.
- Admin dashboard.
- Coffee reviews and ratings.
- Voting analytics and charts.
- More coffee varieties.

👨‍💻 Project Information

Project Name: BREW BATTLE
Category: Web Development
Repository: "brew-battle-coffee-rating"

---

⭐ Every Cup Has a Champion!

Discover. Vote. Celebrate Your Favourite Coffee.
