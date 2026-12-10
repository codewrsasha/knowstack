import express from 'express';
import 'dotenv/config';
import pool from './config/db.js';
import cors from 'cors';

const app = express();
app.use(cors({
    origin: 'http://127.0.0.1:5500'
}));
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

app.post('/api/notes', async (req, res) => {
    const { question, answer, answer_type, tags } = req.body;

    // Проверка правильности данных, удаление плохих тегов
    if (
        !question?.trim() ||
        !answer?.trim() ||
        !['definition', 'list', 'characteristic'].includes(answer_type) ||
        !Array.isArray(tags)
    ) {
        return res.status(400).json({
            error: 'Некорректные данные заметки'
        });
    }
    const cleanTags = [...new Set(
        tags
            .filter(tag => typeof tag === 'string')
            .map(tag => tag.trim())
            .filter(tag => tag !== '')
    )];

    // Транзакция для записи заметки
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const noteResult = await client.query(
            `INSERT INTO notes (question, answer, answer_type)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [question.trim(), answer.trim(), answer_type]
        );

        const note = noteResult.rows[0];

        // Связь между тегами и записями
        for (const tagName of cleanTags) {
            await client.query(
                `INSERT INTO tags (name)
                 VALUES ($1)
                 ON CONFLICT (name) DO NOTHING`,
                [tagName]
            );
            const tagResult = await client.query(
                `SELECT id FROM tags WHERE name = $1`,
                [tagName]
            );
            const tagId = tagResult.rows[0].id;

            await client.query(
                `INSERT INTO note_tags (note_id, tag_id)
                 VALUES ($1, $2)`,
                [note.id, tagId]
            );
        }

        await client.query('COMMIT');

        // Возвращаем созданную заметку
        res.status(201).json({
            ...note,
            tags: cleanTags
        });

    } catch (error) {
        await client.query('ROLLBACK');

        console.error('Ошибка создания заметки:', error.message);

        res.status(500).json({
            error: 'Ошибка сервера при создании заметки'
        });

    } finally {
        // Освобождаем соединение
        client.release();
    }
});

app.put('/api/notes/:id', async (req, res) => {
    const { id } = req.params;
    const { question, answer, answer_type, tags } = req.body;

    // Проверка правильности данных, удаление плохих тегов
    if (
        !question?.trim() ||
        !answer?.trim() ||
        !['definition', 'list', 'characteristic'].includes(answer_type) ||
        !Array.isArray(tags)
    ) {
        return res.status(400).json({
            error: 'Некорректные данные заметки'
        });
    }
    const cleanTags = [...new Set(
        tags
            .filter(tag => typeof tag === 'string')
            .map(tag => tag.trim())
            .filter(tag => tag !== '')
    )];

    // Транзакция для записи заметки
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        const noteResult = await client.query(
            `UPDATE notes
             SET question = $1,
                 answer = $2,
                 answer_type = $3,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $4
             RETURNING *`,
            [question.trim(), answer.trim(), answer_type, id]
        );

        if (noteResult.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                error: 'Заметка не найдена'
            });
        }
        const note = noteResult.rows[0];

        // Удаляем старые связи с тегами
        await client.query(
            'DELETE FROM note_tags WHERE note_id = $1',
            [note.id]
        );

        // Связь между тегами и записями
        for (const tagName of cleanTags) {
            const tagResult = await client.query(
                `INSERT INTO tags (name)
                 VALUES ($1)
                 ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
                 RETURNING id`,
                [tagName]
            );
            const tagId = tagResult.rows[0].id;

            await client.query(
                `INSERT INTO note_tags (note_id, tag_id)
                 VALUES ($1, $2)`,
                [note.id, tagId]
            );
        }

        await client.query('COMMIT');

        // Возвращаем обновлённую заметку
        res.json({
            ...note,
            tags: cleanTags
        });

    } catch (error) {
        await client.query('ROLLBACK');

        console.error('Ошибка редактирования заметки:', error.message);

        res.status(500).json({
            error: 'Ошибка сервера при редактировании заметки'
        });

    } finally {
        // Освобождаем соединение
        client.release();
    }
});

app.delete('/api/notes/:id', async (req, res) => {
    const { id } = req.params;

    try {
        // Удаляем заметку по ID
        const result = await pool.query(
            'DELETE FROM notes WHERE id = $1 RETURNING id',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: 'Заметка не найдена'
            });
        }

        // Возвращаем сообщение об успешном удалении
        res.json({
            message: 'Заметка успешно удалена',
            id: result.rows[0].id
        });

    } catch (error) {
        console.error('Ошибка удаления заметки:', error.message);

        res.status(500).json({
            error: 'Ошибка сервера при удалении заметки'
        });
    }
});

// Запускаем сервер
app.listen(PORT, () => {
    console.log(`Knowstack server is running on port ${PORT}`);
});
