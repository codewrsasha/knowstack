
import pg from 'pg';
import 'dotenv/config';

const { Pool } = pg;

// Создаём пул подключений к PostgreSQL
const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

// Экспортируем пул, чтобы использовать его в других файлах
export default pool;
