const express = require('express');
const { Pool } = require('pg');
const fs = require('fs');
const WebSocket = require('ws'); // Librería de sockets
const http = require('http');

const app = express();
app.use(express.json());

// Servidor HTTP para REST y Servidor WS para Sockets
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Configuración de PostgreSQL
const pool = new Pool({
    user: 'avnadmin',
    password: 'AVNS_dHRa6fPvt9SqsdQusgS', 
    host: 'multiplayergame-isaccaccha977-7893.d.aivencloud.com',
    port: 25666,
    database: 'defaultdb',
    ssl: {
        rejectUnauthorized: true,
        ca: fs.readFileSync('./ca.pem').toString(),
    }
});

// Broadcast: Enviar mensaje a todos los clientes conectados por socket
function broadcast(title, message) {
    const data = JSON.stringify({ title, message });
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(data);
        }
    });
}

// Endpoint HTTP (Guardar stats)
app.post('/guardar-stats', async (req, res) => {
    const { uid, victorias, derrotas, dado, recibido } = req.body;
    try {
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

        // IMPORTANTE: Si es fin de partida, notificamos a todos los sockets
        if (victorias > 0 || derrotas > 0) {
            broadcast("Partida Terminada", "¡Las estadísticas han sido actualizadas!");
        }
    } catch (err) {
        console.error(err);
        res.status(500).send(err.message);
    }
});

// Manejo de conexiones WebSocket
wss.on('connection', (ws) => {
    console.log("Cliente conectado por Sockets");
    ws.send(JSON.stringify({ message: "Conectado al servidor de notificaciones" }));
});

server.listen(4567, () => console.log('Servidor (HTTP + Sockets) corriendo en puerto 4567'));