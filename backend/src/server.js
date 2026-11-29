
import express from 'express';
import 'dotenv/config';
import pool from './config/db.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Позволяет серверу принимать JSON в теле запросов
app.use(express.json());

// Проверочный маршрут
app.get('/api/health', async (req, res) => {
    try {
        const result = await pool.query('SELECT NOW()');

        res.json({
            status: 'OK',
            database: 'Connected',
            time: result.rows[0].now,
        });
    } catch (error) {
        console.error('Ошибка подключения к БД:', error.message);

        res.status(500).json({
            status: 'Error',
            database: 'Disconnected',
        });
    }
});

app.get('/api/notes', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                notes.id,
                notes.question,
                notes.answer,
                notes.answer_type,
                notes.created_at,
                notes.updated_at,
                COALESCE(
                    ARRAY_AGG(tags.name) FILTER (WHERE tags.id IS NOT NULL),
                    ARRAY[]::VARCHAR[]
                ) AS tags
            FROM notes
            LEFT JOIN note_tags ON notes.id = note_tags.note_id
            LEFT JOIN tags ON note_tags.tag_id = tags.id
            GROUP BY notes.id
            ORDER BY notes.id;
        `);

        res.json(result.rows);
    } catch (error) {
        console.error('Ошибка получения заметок:', error.message);

        res.status(500).json({
            error: 'Ошибка сервера при получении заметок'
        });
    }
});

// Запускаем сервер
app.listen(PORT, () => {
    console.log(`Knowstack server is running on port ${PORT}`);
});
