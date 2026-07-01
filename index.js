const express = require('express');
const { Pool } = require('pg');
const fs = require('fs');
const app = express();

app.use(express.json());

// Configuración de la conexión a Aiven PostgreSQL
const pool = new Pool({
    user: 'avnadmin',
    password: 'AVNS_dHRa6fPvt9SqsdQusgS', // <--- Pega aquí tu contraseña de Aiven
    host: 'multiplayergame-isaccaccha977-7893.d.aivencloud.com',
    port: 25666,
    database: 'defaultdb',
    ssl: {
        rejectUnauthorized: true,
        ca: fs.readFileSync('./ca.pem').toString(),
    }
});

// Endpoint para recibir las estadísticas desde Unity
app.post('/guardar-stats', async (req, res) => {
    const { uid, victorias, derrotas, dado, recibido } = req.body;
    
    if (!uid) {
        return res.status(400).send("Falta el UID");
    }

    try {
        const query = `
            INSERT INTO usuarios (uid, victorias, derrotas, dano_dado, dano_recibido)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (uid) DO UPDATE 
            SET victorias = usuarios.victorias + $2,
                derrotas = usuarios.derrotas + $3,
                dano_dado = usuarios.dano_dado + $4,
                dano_recibido = usuarios.dano_recibido + $5`;
        
        await pool.query(query, [uid, victorias, derrotas, dado, recibido]);
        
        console.log(`[ÉXITO] Stats actualizadas para UID: ${uid}`);
        res.status(200).send('Stats guardadas correctamente');
    } catch (err) {
        console.error("[ERROR BD]", err);
        res.status(500).send(err.message);
    }
});

// Verificar conexión al iniciar
pool.connect((err, client, done) => {
    if (err) {
        console.error("[ERROR] No se pudo conectar a Aiven:", err.message);
    } else {
        console.log("[OK] Conectado exitosamente a Aiven PostgreSQL");
        done();
    }
});

app.listen(4567, () => console.log('Servidor corriendo en http://localhost:4567'));