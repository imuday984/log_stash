const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { Client } = require('@elastic/elasticsearch');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(express.json());

const PORT = 4000;
const esClient = new Client({ node: 'http://elasticsearch:9200' });

app.get('/health', (req, res) => res.status(200).json({ status: 'UP' }));

app.get('/search', async (req, res) => {
    const query = req.query.q;
    if (!query) return res.status(400).json({ error: 'Query is required' });
    try {
        const result = await esClient.search({
            index: 'logs',
            body: { query: { match: { message: query } } }
        });
        res.json(result.hits.hits.map(h => h._source));
    } catch (error) { res.status(500).json({ error: 'Search failed' }); }
});

app.post('/log', async (req, res) => {
    const logData = req.body;
    console.log("Naya log aaya hai:", logData);
    
    try {
        await esClient.index({
            index: 'logs',
            document: { ...logData, received_at: new Date() }
        });
        io.emit('new-log', logData);
        res.status(200).json({ status: 'success' });
    } catch (error) {
        console.error("Log daalte time error:", error);
        res.status(500).json({ status: 'failed' });
    }
});

io.on('connection', (socket) => {
    console.log('Ek naya user control room se connect hua hai!', socket.id);
});

const startServer = async () => {
    console.log("Godown (Elasticsearch) ka wait kar raha hoon...");
    let retries = 15;
    while(retries > 0) {
        try {
            await esClient.info();
            console.log("Godown (Elasticsearch) se connection jud gaya!");
            break;
        } catch(e) {
            console.log("Godown abhi ready nahi... 5 second mein wapas try karega.");
            retries--;
            await new Promise(res => setTimeout(res, 5000));
        }
    }
    if(retries === 0) {
        console.error("Godown se connect nahi ho paya!");
        process.exit(1);
    }

    const indexExists = await esClient.indices.exists({ index: 'logs' });
    if (!indexExists) {
        console.log("'logs' naam ki shelf bana raha hoon...");
        await esClient.indices.create({ index: 'logs' });
    }
    
    server.listen(PORT, () => {
        console.log(`High-Tech Control Room port ${PORT} pe chalu ho gaya hai!`);
    });
};

startServer();