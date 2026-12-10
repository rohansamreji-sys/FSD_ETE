# Circle – Community Discussion Platform


## Live Deployment

🌐 **Live Website:** - https://circle-frontend-3go3.onrender.com/

🚀 **Frontend:** React + Vite  
⚙️ **Backend:** Node.js + Express  
🗄️ **Database:** MongoDB Atlas
A small Reddit-inspired full-stack application built for the Full Stack Development practical examination.

## Features
- Register and log in using JWT authentication.
- Browse, search, and filter community posts.
- Sort posts by latest or popularity.
- Create posts and comment on discussions.
- Upvote and downvote posts.
- Save posts and view saved discussions in My Activity.
- Select interests to personalise the feed.
- Responsive layout for desktop and mobile.
- MongoDB persistence through Mongoose.

## Requirements
- Node.js (18 or newer recommended)
- MongoDB Community Server running locally, or a MongoDB Atlas connection string.

## Setup

Open a terminal in the project root:

```bash
npm install
npm run install:all
```

Create `server/.env` by copying `server/.env.example`. Update the values if needed:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/circle_community
JWT_SECRET=replace_this_with_a_long_random_secret
CLIENT_URL=http://localhost:5173
```

Start MongoDB Community Server first. Then run both applications from the root folder:

```bash
npm run dev
```

Frontend: http://localhost:5173  
Backend health check: http://localhost:5000/api/health

If you prefer separate terminals:

```bash
npm run dev --prefix server
```

```bash
npm run dev --prefix client
```

## First use
Register an account. The backend inserts a few example discussions automatically when the posts collection is empty.

## Main API routes
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/posts`
- `POST /api/posts`
- `GET /api/posts/:id`
- `POST /api/posts/:id/comments`
- `POST /api/posts/:id/vote`
- `POST /api/posts/:id/save`
- `GET /api/users/me/activity`
- `PUT /api/users/me/interests`

## Notes
- This is an examination-sized MVP, not a production Reddit replacement.
- Authentication is required to create posts, comment, vote, save, and update interests.
- Votes are stored per user to prevent repeated voting by the same account.
