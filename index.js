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
  
  try {
    // Si es registro, victorias/derrotas/daño serán 0 y el INSERT funcionará.
    // Si es fin de partida, el ON CONFLICT hará el incremento.
    const query = `
      INSERT INTO usuarios (uid, victorias, derrotas, dano_dado, dano_recibido)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (uid) DO UPDATE 
      SET victorias = usuarios.victorias + EXCLUDED.victorias,
          derrotas = usuarios.derrotas + EXCLUDED.derrotas,
          dano_dado = usuarios.dano_dado + EXCLUDED.dano_dado,
          dano_recibido = usuarios.dano_recibido + EXCLUDED.dano_recibido`;
    
    await pool.query(query, [uid, victorias, derrotas, dado, recibido]);
    res.status(200).send('Stats procesadas');
  } catch (err) {
    console.error(err);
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