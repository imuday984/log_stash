const express = require('express');
const { Client } = require('@elastic/elasticsearch');
// Step 1: Naya staff bulaya - Walkie Talkie ke liye
const http = require('http');
const { Server } = require('socket.io');
const { Kafka } = require('kafkajs');

const app = express();
const server = http.createServer(app); // Express ko HTTP server mein wrap kiya
const io = new Server(server, { // Walkie Talkie (socket.io) ko server se joda
    cors: { origin: '*' },
    allowEIO3: true // Taaki koi bhi website connect kar sake
});

const PORT = 4000;
const esClient = new Client({ node: 'http://elasticsearch:9200' });

// ================== SEARCH WALA FEATURE (No Change) ==================
app.get('/search', async (req, res) => {
    // ... (yeh poora code same to same hai jaisa pehle tha)
    const query = req.query.q;
    if (!query) return res.status(400).json({ error: 'Query is required' });
    try {
        const result = await esClient.search({
            index: 'logs',
            body: { query: { match: { message: query } } }
        });
        res.json(result.hits.hits.map(h => h._source));
    } catch (error) {
        res.status(500).json({ error: 'Search failed' });
    }
});

// ================== LIVE FEED WALA MAGIC IDHAR HAI ==================

// Step 2: Control Room ab Conveyor Belt (Kafka) ko bhi sunega
const kafka = new Kafka({
    clientId: 'dashboard-api',
    brokers: ['kafka:9092']
});
const consumer = kafka.consumer({ groupId: 'dashboard-group' });

// Walkie Talkie ka main function
const runRealTimeFeed = async () => {
    // === SMART RETRY LOGIC IDHAR HAI ===
    let retries = 5;
    while (retries > 0) {
        try {
            console.log("Dashboard connect kar raha hai Kafka se...");
            await consumer.connect();
            console.log("Dashboard ka Kafka se connection jud gaya!");
            break;
        } catch (err) {
            console.error(`Dashboard ka connection fail hua, ${retries - 1} baar aur try karega...`);
            retries -= 1;
            await new Promise(res => setTimeout(res, 5000)); // 5 SECOND RUK!
        }
    }
    if (retries === 0) process.exit(1);
    // === RETRY LOGIC KHATAM ===

    await consumer.subscribe({ topic: 'new-logs-topic', fromBeginning: true });

    await consumer.run({
        eachMessage: async ({ message }) => {
            const logData = JSON.parse(message.value.toString());
            console.log('Dashboard ko Naye log ki khabar aayi hai! Sabko bhej raha hoon...');
            io.emit('new-log', logData);
        }
    });
};

// Jaise hi koi user (browser) walkie talkie se connect karega...
io.on('connection', (socket) => {
    console.log('Ek naya user control room se connect hua hai!', socket.id);
});

// Server chalu karne se pehle, Live Feed chalu karo
runRealTimeFeed().catch(console.error);

server.listen(PORT, () => {
    console.log(`Control Room (Dashboard API) port ${PORT} pe chalu ho gaya hai!`);
});