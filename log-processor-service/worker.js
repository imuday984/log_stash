const { Kafka } = require('kafkajs');
const { Client } = require('@elastic/elasticsearch');

const esClient = new Client({ node: 'http://elasticsearch:9200' });
const kafka = new Kafka({
    clientId: 'log-processor',
    brokers: ['kafka:9092']
});
const consumer = kafka.consumer({ groupId: 'log-processors-group' });
const producer = kafka.producer();

const runWorker = async () => {
    // === SMART RETRY LOGIC IDHAR HAI ===
    let retries = 5;
    while (retries > 0) {
        try {
            console.log("Worker connect kar raha hai Kafka se...");
            await consumer.connect();
            await producer.connect();
            console.log("Worker ka Kafka se connection jud gaya!");
            break;
        } catch (err) {
            console.error(`Worker ka connection fail hua, ${retries - 1} baar aur try karega...`);
            retries -= 1;
            await new Promise(res => setTimeout(res, 5000)); // 5 SECOND RUK!
        }
    }
    if (retries === 0) process.exit(1);
    // === RETRY LOGIC KHATAM ===

    await consumer.subscribe({ topic: 'logs', fromBeginning: true });

    await consumer.run({
        eachMessage: async ({ message }) => {
            const logData = JSON.parse(message.value.toString());
            console.log("Worker ne naya log uthaya:", logData);
            try {
                await esClient.index({
                    index: 'logs',
                    document: { ...logData, received_at: new Date() }
                });
                console.log("Worker ne Godown mein daal diya!");
                await producer.send({
                    topic: 'new-logs-topic',
                    messages: [{ value: JSON.stringify(logData) }]
                });
                console.log("Worker ne Control room ko khabar bhej di!");
            } catch (error) { console.error("Worker mein error aaya:", error); }
        },
    });
};
runWorker().catch(console.error);