import { MongoClient, ObjectId } from 'mongodb';
import fs from 'fs';
import path from 'path';

const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = 'LEDGER';

let mongoClient: MongoClient | null = null;
let dbConnected = false;

const FALLBACK_FILE = path.join(process.cwd(), 'data-fallback.json');

function ensureFallbackFile() {
    if (!fs.existsSync(FALLBACK_FILE)) {
        fs.writeFileSync(FALLBACK_FILE, JSON.stringify({ locations: [] }, null, 2));
    }
}

function readFallback() {
    try {
        ensureFallbackFile();
        const data = JSON.parse(fs.readFileSync(FALLBACK_FILE, 'utf8'));
        if (!Array.isArray(data.locations)) {
            data.locations = [];
        }
        return data;
    } catch {
        return { locations: [] };
    }
}

function writeFallback(data: { locations: any[] }) {
    try {
        fs.writeFileSync(FALLBACK_FILE, JSON.stringify(data, null, 2));
    } catch (e) {
        console.error('Failed to write to fallback file database', e);
    }
}

const globalWithMongo = global as typeof globalThis & {
    _mongoClientPromise?: Promise<MongoClient>;
};

async function connectToMongo(): Promise<MongoClient | null> {
    if (!MONGODB_URI) {
        dbConnected = false;
        return null;
    }

    if (dbConnected && mongoClient) {
        return mongoClient;
    }

    if (globalWithMongo._mongoClientPromise) {
        try {
            mongoClient = await globalWithMongo._mongoClientPromise;
            dbConnected = true;
            return mongoClient;
        } catch (e) {
            console.error('Cached MongoDB connection failed', e);
        }
    }

    try {
        const client = new MongoClient(MONGODB_URI);
        const promise = client.connect();
        globalWithMongo._mongoClientPromise = promise;
        mongoClient = await promise;
        dbConnected = true;
        return mongoClient;
    } catch (e) {
        console.error('MongoDB connection failed. Falling back to local file database.', e);
        dbConnected = false;
        return null;
    }
}

async function getDb() {
    try {
        const client = await connectToMongo();
        if (client) {
            return client.db(DB_NAME);
        }
    } catch {
        dbConnected = false;
    }
    return null;
}

export const dbOps = {
    async getStatus() {
        try {
            const db = await getDb();
            return {
                mongodbConnected: db !== null && dbConnected,
                mode: db !== null && dbConnected ? 'MongoDB Cloud Storage' : 'Local File Storage',
            };
        } catch {
            return {
                mongodbConnected: false,
                mode: 'Local File Storage',
            };
        }
    },

    async getLocations(userId: string) {
        const activeDb = await getDb();
        if (activeDb) {
            const items = await activeDb.collection('locations').find({ userId }).sort({ timestamp: -1 }).toArray();
            return items.map((item) => ({ ...item, id: item._id.toString() }));
        }
        const fb = readFallback();
        return fb.locations
            .filter((l: any) => l.userId === userId)
            .sort((a: any, b: any) => b.timestamp - a.timestamp);
    },

    async createLocation(userId: string, record: any) {
        const activeDb = await getDb();
        const id = new ObjectId().toString();
        const newRecord = {
            _id: id,
            id,
            userId,
            latitude: Number(record.latitude),
            longitude: Number(record.longitude),
            areaName: String(record.areaName),
            timestamp: Number(record.timestamp) || Date.now(),
            createdAt: new Date().toISOString(),
        };
        if (activeDb) {
            await activeDb.collection('locations').insertOne(newRecord as any);
        } else {
            const fb = readFallback();
            fb.locations.push(newRecord);
            writeFallback(fb);
        }
        return newRecord;
    },

    async deleteLocation(userId: string, recordId: string) {
        const activeDb = await getDb();
        if (activeDb) {
            const query: any = ObjectId.isValid(recordId)
                ? { _id: { $in: [recordId, new ObjectId(recordId)] }, userId }
                : { _id: recordId, userId };
            const res = await activeDb.collection('locations').deleteOne(query);
            return res.deletedCount > 0;
        }
        const fb = readFallback();
        const lengthBefore = fb.locations.length;
        fb.locations = fb.locations.filter((l: any) => !(l._id === recordId && l.userId === userId));
        writeFallback(fb);
        return fb.locations.length < lengthBefore;
    },
};
