# Knowstack

Knowstack is a personal knowledge base for saving questions and answers, organizing them with tags, and practicing with quizzes.

## Structure

- `frontend/` contains the static application pages, styles, scripts, and assets.
- `backend/` contains the Express API, PostgreSQL access layer, and schema.
- `docker-compose.yml` starts PostgreSQL with the project schema.

## Run

1. Clone the repository:
   ```bash
   git clone https://github.com/codewrsasha/knowstack.git
   cd knowstack
   ```

2. Start PostgreSQL:
   ```bash
   docker compose up -d
   ```

3. Install backend dependencies:
   ```bash
   cd backend
   npm install
   ```

4. Start the server:
   ```bash
   npm run dev
   ```

5. Open `frontend/index.html` using VS Code Live Server.
