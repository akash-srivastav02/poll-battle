# Live Poll Battle 🎉

A real-time polling application that allows users to **create or join poll rooms** and **vote live**. Results update instantly across all users in the same room, making it perfect for fun battles, classroom interactions, or team activities.  

---

## 🚀 Features
- Create custom polls with your own **questions and options**  
- Join existing polls using a **room code**  
- **Real-time voting updates** via WebSockets  
- Customizable **timer (1–10 minutes)**  
- **Vote persistence** using `localStorage`  
- **Winner highlighting** when voting ends  
- **Responsive design** for both mobile and desktop  

---

## 🛠 Tech Stack
- **Frontend**: React.js  
- **Backend**: Node.js with WebSockets  
- **Additional Libraries**: UUID (for room ID generation)  

---

## 📂 Project Structure
poll-battle/
├── client/ # React frontend
│ ├── public/
│ ├── src/
│ │ ├── components/
│ │ │ ├── RoomEntry.js
│ │ │ └── VotingRoom.js
│ │ ├── App.js
│ │ ├── App.css
│ │ └── index.js
│ └── package.json
├── server/ # Node.js backend
│ ├── index.js
│ └── package.json
├── .gitignore
└── README.md

## ⚙️ Setup Instructions

### ✅ Prerequisites
- [Node.js](https://nodejs.org/) (v14 or higher)  
- npm or yarn  

### 📥 Installation
Clone the repository:
```bash
git clone <your-repository-url>
cd poll-battle

Install server dependencies:
cd server
npm install

Install client dependencies:
cd ../client
npm install

▶️ Running the Application

-- Start the server:
cd server
node index.js
The server will run on port 8080.

-- Start the client (in a new terminal):
cd client
npm start
The client will run on port 3000.
Open your browser and go to 👉 http://localhost:3000

🎮 How to Use

Enter your name

Choose between:

Creating a new poll

Joining an existing poll

If creating:

Select between quick poll (Cats vs Dogs) or custom poll

Set the timer (1–10 minutes)

For custom polls, enter your question and options

If joining:

Enter the room code provided by the poll creator

Vote for your preferred option

Watch real-time results update instantly

See the winner highlighted when the timer ends

🏗 Architecture Details
🔄 Vote State Sharing

Uses WebSockets for real-time communication.

When a user votes:

Vote is sent to the server

Server updates room state

Results are broadcast to all connected clients in the same room.

🏠 Room Management

Rooms stored in memory using a Map.

Each room contains:

Question & options

Vote counts

Set of voters (to prevent duplicate voting)

Timer details

Status (active/ended)

Room IDs generated via UUID, shortened to 6 characters for easy sharing.

🚀 Deployment
Option 1: Local Deployment

Follow the setup instructions above.

Option 2: Cloud Deployment

You can deploy on platforms like:

Heroku, Vercel (Frontend), Railway (Backend), DigitalOcean App Platform