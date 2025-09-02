const express = require('express');
const { Kafka } = require('kafkajs'); // Kafka ko bulaya

const app = express();
const PORT = 3001;

app.use(express.json());

// Step 1: Kafka (Conveyor Belt) se connection banao
const kafka = new Kafka({
    clientId: 'log-ingester',
    brokers: ['kafka:9092'] // Yeh hamare Kafka ka address hai
});

// Step 2: Ek "Producer" tayyar karo. Yeh woh haath hai jo samaan belt pe rakhega.
const producer = kafka.producer();

// ## ASLI KAAM ##
app.post('/log', async (req, res) => { // 'async' lagana zaroori hai ab
    const logData = req.body;

    try {
        // Samaan ko belt pe daal do
        await producer.send({
            topic: 'logs', // Belt ka naam 'logs' hai
            messages: [
                { value: JSON.stringify(logData) } // Samaan ko aache se pack karke
            ],
        });

        console.log("Log conveyor belt (Kafka) pe daal diya:", logData);

        // Driver ko receipt de do
        res.status(200).json({ status: "success", message: "Log received" });

    } catch (error) {
        console.error("Kafka mein daalte time error aaya, mam!", error);
        res.status(500).json({ status: "error", message: "Failed to process log" });
    }
});

// Main Function: Pehle producer (haath) ko ready karo, phir gate kholo
const startServer = async () => {
    console.log("Conveyor belt se connect karne ki koshish...");

    // NAYA SMART CONNECTION LOGIC
    let retries = 5;
    while (retries > 0) {
        try {
            await producer.connect(); // Connect karne ki koshish kar
            console.log("Conveyor belt se connection jud gaya!");
            break; // Agar jud gaya, toh loop se bahar aa jaa
        } catch (err) {
            console.error(`Connection fail hua, ${retries - 1} baar aur try karunga...`);
            retries -= 1;
            await new Promise(res => setTimeout(res, 5000)); // 5 SECOND RUKNE KA
        }
    }

    if (retries === 0) {
        console.error("Connection nahi ho paya, app band kar raha hoon.");
        process.exit(1); // App ko band kar de agar connect nahi hua
    }

    // Agar connection ho gaya, tabhi gate khol
    app.listen(PORT, () => {
        console.log(`Log Ingestion Service ka gate port ${PORT} pe khul gaya hai!`);
    });
};

startServer();