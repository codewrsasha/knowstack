
import pg from 'pg';

const { Pool } = pg;

const pool = new Pool({
    host: 'localhost',
    port: 5432,
    database: 'knowstack_db',
    user: 'knowstack_user',
    password: '12345678'
});

export default pool;
