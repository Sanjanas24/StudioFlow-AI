# StudioFlow AI

**An AI-powered creative studio for image generation and creative workflows.**

StudioFlow AI is a web application designed to provide a simple workspace for creating AI generated images. Users can explore prompts, configure generation settings, generate images, download creations, and manage their accounts.

## Project Status

### Version 1 — Current Implementation

- User registration and login.
- Secure password hashing and JWT based authentication.
- Persistent login sessions using HTTP only cookies.
- User specific conversation and generation history in the browser.
- AI image generation powered by the fal.ai API.
- Multiple image generation models.
- Image aspect ratio and style selection.
- Standard and high quality generation options.
- Prompt library with reusable creative prompts.
- Image preview and download functionality.
- Dark-themed, responsive creative workspace.

**Note:** Image editing integration is present in the backend and requires final model compatibility validation.

### Version 2 — Planned Enhancements

- AI video generation when supported model access becomes available.
- Enhanced image editing workflows.
- More creative models and styles.
- Improved conversation and project management.
- Expanded generation history and organization.
- Additional AI powered creative tools.

Video generation is not currently enabled in Version 1 because the available API credentials do not provide access to an approved video generation model.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | CSS |
| Backend | Node.js, Express, TypeScript |
| AI Integration | fal.ai Client |
| Authentication | JWT, bcrypt |
| Database | SQLite |
| Development Tools | VS Code, npm, Git, GitHub |

## Project Structure

```text
StudioFlow-AI/
│
├── backend/
│   ├── src/
│   │   ├── auth.ts
│   │   └── server.ts
│   ├── dataset/
│   │   └── prompts.json
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── assets/
│   │   ├── App.tsx
│   │   ├── App.css
│   │   └── index.css
│   └── package.json
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js and npm
- A fal.ai account with access to an approved image generation model
- A fal.ai API key

### 1. Clone the Repository

```bash
git clone https://github.com/Sanjanas24/StudioFlow-AI.git
cd StudioFlow-AI
```

### 2. Configure the Backend

```bash
cd backend
npm install
```

Create a `.env` file in the backend directory using `.env.example` as a template.

Configure the following variables:

```env
PORT=5000
FAL_KEY=YOUR_FAL_API_KEY
FRONTEND_URL=http://localhost:5173
APP_MODE=demo
JWT_SECRET=YOUR_LONG_RANDOM_SECRET
```

Never share or commit your actual API key or JWT secret.

Start the backend using the development script configured in `backend/package.json`.

### 3. Configure the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the frontend at [http://localhost:5173](http://localhost:5173).

The backend runs at [http://localhost:5000](http://localhost:5000).

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Backend health check |
| GET | `/api/prompts` | Retrieve prompt library |
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Authenticate a user |
| GET | `/api/auth/me` | Retrieve current session |
| POST | `/api/auth/logout` | Log out a user |
| POST | `/api/generate` | Generate an AI image |
| POST | `/api/edit-image` | Image editing endpoint |
| POST | `/api/chat` | Chat request endpoint |

## Security

- Passwords are hashed using bcrypt.
- Authentication uses JWT tokens.
- Session cookies are HTTP-only.
- Environment variables are kept outside the source code.
- Local database files and environment files are excluded through `.gitignore`.

## AI Integration

StudioFlow AI integrates with fal.ai through its JavaScript client to access supported image generation models.

The application uses the fal.ai subscription workflow for image generation. Model availability depends on the API credentials and account permissions.

## Future Scope

The project is designed to evolve into a broader AI powered creative workspace with support for video generation, advanced image editing, improved project organization, and additional creative workflows.

## Repository

**GitHub:** [https://github.com/Sanjanas24/StudioFlow-AI](https://github.com/Sanjanas24/StudioFlow-AI)

**Project:** StudioFlow AI

**Developer:** Sanjana S

*Built as a Product Engineering assignment for GoStudio.ai.*