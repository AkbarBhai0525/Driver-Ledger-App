import { MongoClient, ObjectId } from 'mongodb';
import fs from 'fs';
import path from 'path';

const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = 'LEDGER';

let mongoClient: MongoClient | null = null;
let dbConnected = false;

const FALLBACK_FILE = path.join(process.cwd(), 'data-fallback.json');

// Ensure fallback file exists on initialization
if (!fs.existsSync(FALLBACK_FILE)) {
    fs.writeFileSync(
        FALLBACK_FILE,
        JSON.stringify(
            {
                users: [],
                kilometers: [],
                received_money: [],
                expenses: [],
                toll_parking: [],
                attendance: [],
            },
            null,
            2
        )
    );
}

function readFallback() {
    try {
        const data = JSON.parse(fs.readFileSync(FALLBACK_FILE, 'utf8'));
        if (!data.attendance) {
            data.attendance = [];
        }
        return data;
    } catch (e) {
        return { users: [], kilometers: [], received_money: [], expenses: [], toll_parking: [], attendance: [] };
    }
}

function writeFallback(data: any) {
    try {
        fs.writeFileSync(FALLBACK_FILE, JSON.stringify(data, null, 2));
    } catch (e) {
        console.error('Failed to write to fallback file database', e);
    }
}

// Global cache for development hot reloading
let globalWithMongo = global as typeof globalThis & {
    _mongoClientPromise?: Promise<MongoClient>;
};

async function connectToMongo(): Promise<MongoClient | null> {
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
        console.log('Connected successfully to MongoDB Atlas database:', DB_NAME);
        return mongoClient;
    } catch (e) {
        console.error('MongoDB Atlas connection failed. Falling back to local file database.', e);
        dbConnected = false;
        return null;
    }
}

// Try to connect early - commented out to make production build page collection safe
// connectToMongo().catch(() => { });

// Helper: Get Active DB
async function getDb() {
    try {
        const client = await connectToMongo();
        if (client) {
            return client.db(DB_NAME);
        }
    } catch (e) {
        dbConnected = false;
    }
    return null;
}

export const dbOps = {
    // Verify connection status
    async getStatus() {
        try {
            const db = await getDb();
            return {
                mongodbConnected: db !== null && dbConnected,
                mode: (db !== null && dbConnected) ? 'MongoDB Cloud Storage' : 'Resilient Local Storage Fallback',
            };
        } catch (e) {
            return {
                mongodbConnected: false,
                mode: 'Resilient Local Storage Fallback',
            };
        }
    },

    // --- USERS ---
    async findUserByEmail(email: string) {
        const activeDb = await getDb();
        if (activeDb) {
            return await activeDb.collection('users').findOne({ email: email.toLowerCase() });
        } else {
            const fb = readFallback();
            return fb.users.find((u: any) => u.email.toLowerCase() === email.toLowerCase()) || null;
        }
    },

    async createUser(user: any) {
        const activeDb = await getDb();
        const newUser = {
            _id: new ObjectId().toString(),
            ...user,
            email: user.email.toLowerCase(),
            createdAt: new Date().toISOString(),
        };
        if (activeDb) {
            await activeDb.collection('users').insertOne(newUser);
        } else {
            const fb = readFallback();
            fb.users.push(newUser);
            writeFallback(fb);
        }
        return newUser;
    },

    async findUserById(id: string) {
        const activeDb = await getDb();
        if (activeDb) {
            const query: any = ObjectId.isValid(id) ? { _id: { $in: [id, new ObjectId(id)] } } : { _id: id };
            return await activeDb.collection('users').findOne(query);
        } else {
            const fb = readFallback();
            return fb.users.find((u: any) => u._id === id) || null;
        }
    },

    // --- KILOMETERS ---
    async getKilometers(userId: string) {
        const activeDb = await getDb();
        if (activeDb) {
            const items = await activeDb.collection('kilometers').find({ userId }).sort({ date: -1 }).toArray();
            return items.map((item) => ({ ...item, id: item._id.toString() }));
        } else {
            const fb = readFallback();
            return fb.kilometers
                .filter((k: any) => k.userId === userId)
                .sort((a: any, b: any) => b.date.localeCompare(a.date));
        }
    },

    async createKilometer(userId: string, record: any) {
        const activeDb = await getDb();
        const id = new ObjectId().toString();
        const newRecord = {
            _id: id,
            id,
            userId,
            date: record.date,
            morningKm: Number(record.morningKm),
            nightKm: Number(record.nightKm),
            totalKm: Number(record.nightKm) - Number(record.morningKm),
            createdAt: new Date().toISOString(),
        };
        if (activeDb) {
            await activeDb.collection('kilometers').insertOne(newRecord as any);
        } else {
            const fb = readFallback();
            fb.kilometers.push(newRecord);
            writeFallback(fb);
        }
        return newRecord;
    },

    async updateKilometer(userId: string, recordId: string, record: any) {
        const activeDb = await getDb();
        const updateData = {
            date: record.date,
            morningKm: Number(record.morningKm),
            nightKm: Number(record.nightKm),
            totalKm: Number(record.nightKm) - Number(record.morningKm),
        };
        if (activeDb) {
            const query: any = ObjectId.isValid(recordId) ? { _id: { $in: [recordId, new ObjectId(recordId)] }, userId } : { _id: recordId, userId };
            await activeDb.collection('kilometers').updateOne(query, { $set: updateData });
            return { id: recordId, ...updateData };
        } else {
            const fb = readFallback();
            const idx = fb.kilometers.findIndex((k: any) => k._id === recordId && k.userId === userId);
            if (idx !== -1) {
                fb.kilometers[idx] = { ...fb.kilometers[idx], ...updateData };
                writeFallback(fb);
                return fb.kilometers[idx];
            }
            return null;
        }
    },

    async deleteKilometer(userId: string, recordId: string) {
        const activeDb = await getDb();
        if (activeDb) {
            const query: any = ObjectId.isValid(recordId) ? { _id: { $in: [recordId, new ObjectId(recordId)] }, userId } : { _id: recordId, userId };
            const res = await activeDb.collection('kilometers').deleteOne(query);
            return res.deletedCount > 0;
        } else {
            const fb = readFallback();
            const lengthBefore = fb.kilometers.length;
            fb.kilometers = fb.kilometers.filter((k: any) => !(k._id === recordId && k.userId === userId));
            writeFallback(fb);
            return fb.kilometers.length < lengthBefore;
        }
    },

    // --- RECEIVED MONEY ---
    async getMoney(userId: string) {
        const activeDb = await getDb();
        if (activeDb) {
            const items = await activeDb.collection('received_money').find({ userId }).sort({ date: -1, time: -1 }).toArray();
            return items.map((item) => ({ ...item, id: item._id.toString() }));
        } else {
            const fb = readFallback();
            return fb.received_money
                .filter((m: any) => m.userId === userId)
                .sort((a: any, b: any) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
        }
    },

    async createMoney(userId: string, record: any) {
        const activeDb = await getDb();
        const id = new ObjectId().toString();
        const newRecord = {
            _id: id,
            id,
            userId,
            date: record.date,
            time: record.time,
            amount: Number(record.amount),
            paymentMethod: record.paymentMethod,
            notes: record.notes || '',
            createdAt: new Date().toISOString(),
        };
        if (activeDb) {
            await activeDb.collection('received_money').insertOne(newRecord as any);
        } else {
            const fb = readFallback();
            fb.received_money.push(newRecord);
            writeFallback(fb);
        }
        return newRecord;
    },

    async updateMoney(userId: string, recordId: string, record: any) {
        const activeDb = await getDb();
        const updateData = {
            date: record.date,
            time: record.time,
            amount: Number(record.amount),
            paymentMethod: record.paymentMethod,
            notes: record.notes || '',
        };
        if (activeDb) {
            const query: any = ObjectId.isValid(recordId) ? { _id: { $in: [recordId, new ObjectId(recordId)] }, userId } : { _id: recordId, userId };
            await activeDb.collection('received_money').updateOne(query, { $set: updateData });
            return { id: recordId, ...updateData };
        } else {
            const fb = readFallback();
            const idx = fb.received_money.findIndex((m: any) => m._id === recordId && m.userId === userId);
            if (idx !== -1) {
                fb.received_money[idx] = { ...fb.received_money[idx], ...updateData };
                writeFallback(fb);
                return fb.received_money[idx];
            }
            return null;
        }
    },

    async deleteMoney(userId: string, recordId: string) {
        const activeDb = await getDb();
        if (activeDb) {
            const query: any = ObjectId.isValid(recordId) ? { _id: { $in: [recordId, new ObjectId(recordId)] }, userId } : { _id: recordId, userId };
            const res = await activeDb.collection('received_money').deleteOne(query);
            return res.deletedCount > 0;
        } else {
            const fb = readFallback();
            const lengthBefore = fb.received_money.length;
            fb.received_money = fb.received_money.filter((m: any) => !(m._id === recordId && m.userId === userId));
            writeFallback(fb);
            return fb.received_money.length < lengthBefore;
        }
    },

    // --- EXPENSES ---
    async getExpenses(userId: string) {
        const activeDb = await getDb();
        if (activeDb) {
            const items = await activeDb.collection('expenses').find({ userId }).sort({ date: -1, time: -1 }).toArray();
            return items.map((item) => ({ ...item, id: item._id.toString() }));
        } else {
            const fb = readFallback();
            return fb.expenses
                .filter((e: any) => e.userId === userId)
                .sort((a: any, b: any) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
        }
    },

    async createExpense(userId: string, record: any) {
        const activeDb = await getDb();
        const id = new ObjectId().toString();
        const newRecord = {
            _id: id,
            id,
            userId,
            date: record.date,
            time: record.time,
            category: record.category,
            amount: Number(record.amount),
            notes: record.notes || '',
            createdAt: new Date().toISOString(),
        };
        if (activeDb) {
            await activeDb.collection('expenses').insertOne(newRecord as any);
        } else {
            const fb = readFallback();
            fb.expenses.push(newRecord);
            writeFallback(fb);
        }
        return newRecord;
    },

    async updateExpense(userId: string, recordId: string, record: any) {
        const activeDb = await getDb();
        const updateData = {
            date: record.date,
            time: record.time,
            category: record.category,
            amount: Number(record.amount),
            notes: record.notes || '',
        };
        if (activeDb) {
            const query: any = ObjectId.isValid(recordId) ? { _id: { $in: [recordId, new ObjectId(recordId)] }, userId } : { _id: recordId, userId };
            await activeDb.collection('expenses').updateOne(query, { $set: updateData });
            return { id: recordId, ...updateData };
        } else {
            const fb = readFallback();
            const idx = fb.expenses.findIndex((e: any) => e._id === recordId && e.userId === userId);
            if (idx !== -1) {
                fb.expenses[idx] = { ...fb.expenses[idx], ...updateData };
                writeFallback(fb);
                return fb.expenses[idx];
            }
            return null;
        }
    },

    async deleteExpense(userId: string, recordId: string) {
        const activeDb = await getDb();
        if (activeDb) {
            const query: any = ObjectId.isValid(recordId) ? { _id: { $in: [recordId, new ObjectId(recordId)] }, userId } : { _id: recordId, userId };
            const res = await activeDb.collection('expenses').deleteOne(query);
            return res.deletedCount > 0;
        } else {
            const fb = readFallback();
            const lengthBefore = fb.expenses.length;
            fb.expenses = fb.expenses.filter((e: any) => !(e._id === recordId && e.userId === userId));
            writeFallback(fb);
            return fb.expenses.length < lengthBefore;
        }
    },

    // --- TOLL & PARKING ---
    async getTollParking(userId: string) {
        const activeDb = await getDb();
        if (activeDb) {
            const items = await activeDb.collection('toll_parking').find({ userId }).sort({ date: -1, time: -1 }).toArray();
            return items.map((item) => ({ ...item, id: item._id.toString() }));
        } else {
            const fb = readFallback();
            return fb.toll_parking
                .filter((tp: any) => tp.userId === userId)
                .sort((a: any, b: any) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
        }
    },

    async createTollParking(userId: string, record: any) {
        const activeDb = await getDb();
        const id = new ObjectId().toString();
        const newRecord = {
            _id: id,
            id,
            userId,
            date: record.date,
            time: record.time,
            type: record.type,
            amount: Number(record.amount),
            location: record.location,
            notes: record.notes || '',
            createdAt: new Date().toISOString(),
        };
        if (activeDb) {
            await activeDb.collection('toll_parking').insertOne(newRecord as any);
        } else {
            const fb = readFallback();
            fb.toll_parking.push(newRecord);
            writeFallback(fb);
        }
        return newRecord;
    },

    async updateTollParking(userId: string, recordId: string, record: any) {
        const activeDb = await getDb();
        const updateData = {
            date: record.date,
            time: record.time,
            type: record.type,
            amount: Number(record.amount),
            location: record.location,
            notes: record.notes || '',
        };
        if (activeDb) {
            const query: any = ObjectId.isValid(recordId) ? { _id: { $in: [recordId, new ObjectId(recordId)] }, userId } : { _id: recordId, userId };
            await activeDb.collection('toll_parking').updateOne(query, { $set: updateData });
            return { id: recordId, ...updateData };
        } else {
            const fb = readFallback();
            const idx = fb.toll_parking.findIndex((tp: any) => tp._id === recordId && tp.userId === userId);
            if (idx !== -1) {
                fb.toll_parking[idx] = { ...fb.toll_parking[idx], ...updateData };
                writeFallback(fb);
                return fb.toll_parking[idx];
            }
            return null;
        }
    },

    async deleteTollParking(userId: string, recordId: string) {
        const activeDb = await getDb();
        if (activeDb) {
            const query: any = ObjectId.isValid(recordId) ? { _id: { $in: [recordId, new ObjectId(recordId)] }, userId } : { _id: recordId, userId };
            const res = await activeDb.collection('toll_parking').deleteOne(query);
            return res.deletedCount > 0;
        } else {
            const fb = readFallback();
            const lengthBefore = fb.toll_parking.length;
            fb.toll_parking = fb.toll_parking.filter((tp: any) => !(tp._id === recordId && tp.userId === userId));
            writeFallback(fb);
            return fb.toll_parking.length < lengthBefore;
        }
    },

    // --- ATTENDANCE ---
    async getAttendance(userId: string) {
        const activeDb = await getDb();
        if (activeDb) {
            const items = await activeDb.collection('attendance').find({ userId }).sort({ date: -1 }).toArray();
            return items.map((item) => ({ ...item, id: item._id.toString() }));
        } else {
            const fb = readFallback();
            return (fb.attendance || [])
                .filter((a: any) => a.userId === userId)
                .sort((a: any, b: any) => b.date.localeCompare(a.date));
        }
    },

    async createAttendance(userId: string, record: any) {
        const activeDb = await getDb();
        const id = new ObjectId().toString();
        const newRecord = {
            _id: id,
            id,
            userId,
            date: record.date,
            status: record.status, // 'Present' | 'Absent'
            category: record.status === 'Present' ? record.category : undefined, // 'TATA' | 'REGO'
            trips: record.status === 'Present' && record.trips !== undefined ? Number(record.trips) : undefined,
            notes: record.notes || '',
            createdAt: new Date().toISOString(),
        };
        if (activeDb) {
            await activeDb.collection('attendance').insertOne(newRecord as any);
        } else {
            const fb = readFallback();
            if (!fb.attendance) fb.attendance = [];
            fb.attendance.push(newRecord);
            writeFallback(fb);
        }
        return newRecord;
    },

    async updateAttendance(userId: string, recordId: string, record: any) {
        const activeDb = await getDb();
        const updateData: any = {
            date: record.date,
            status: record.status,
            category: record.status === 'Present' ? record.category : undefined,
            trips: record.status === 'Present' && record.trips !== undefined ? Number(record.trips) : undefined,
            notes: record.notes || '',
        };
        if (activeDb) {
            const query: any = ObjectId.isValid(recordId) ? { _id: { $in: [recordId, new ObjectId(recordId)] }, userId } : { _id: recordId, userId };
            const unsetFields: any = {};
            const setFields: any = { ...updateData };
            if (!updateData.category) {
                delete setFields.category;
                unsetFields.category = "";
            }
            if (updateData.trips === undefined || updateData.trips === null) {
                delete setFields.trips;
                unsetFields.trips = "";
            }
            const updateDoc: any = { $set: setFields };
            if (Object.keys(unsetFields).length > 0) {
                updateDoc.$unset = unsetFields;
            }
            await activeDb.collection('attendance').updateOne(query, updateDoc);
            return { id: recordId, ...updateDoc.$set };
        } else {
            const fb = readFallback();
            if (!fb.attendance) fb.attendance = [];
            const idx = fb.attendance.findIndex((a: any) => a._id === recordId && a.userId === userId);
            if (idx !== -1) {
                const updatedObj = { ...fb.attendance[idx], ...updateData };
                if (updatedObj.status === 'Absent') {
                    delete updatedObj.category;
                    delete updatedObj.trips;
                }
                fb.attendance[idx] = updatedObj;
                writeFallback(fb);
                return fb.attendance[idx];
            }
            return null;
        }
    },

    async deleteAttendance(userId: string, recordId: string) {
        const activeDb = await getDb();
        if (activeDb) {
            const query: any = ObjectId.isValid(recordId) ? { _id: { $in: [recordId, new ObjectId(recordId)] }, userId } : { _id: recordId, userId };
            const res = await activeDb.collection('attendance').deleteOne(query);
            return res.deletedCount > 0;
        } else {
            const fb = readFallback();
            const lengthBefore = (fb.attendance || []).length;
            fb.attendance = (fb.attendance || []).filter((a: any) => !(a._id === recordId && a.userId === userId));
            writeFallback(fb);
            return fb.attendance.length < lengthBefore;
        }
    },

    // --- LOCATIONS ---
    async getLocations(userId: string) {
        const activeDb = await getDb();
        if (activeDb) {
            const items = await activeDb.collection('locations').find({ userId }).sort({ timestamp: -1 }).toArray();
            return items.map((item) => ({ ...item, id: item._id.toString() }));
        } else {
            const fb = readFallback();
            return (fb.locations || [])
                .filter((l: any) => l.userId === userId)
                .sort((a: any, b: any) => b.timestamp - a.timestamp);
        }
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
            areaName: record.areaName,
            timestamp: Number(record.timestamp) || Date.now(),
            createdAt: new Date().toISOString(),
        };
        if (activeDb) {
            await activeDb.collection('locations').insertOne(newRecord as any);
        } else {
            const fb = readFallback();
            if (!fb.locations) fb.locations = [];
            fb.locations.push(newRecord);
            writeFallback(fb);
        }
        return newRecord;
    },

    async deleteLocation(userId: string, recordId: string) {
        const activeDb = await getDb();
        if (activeDb) {
            const query: any = ObjectId.isValid(recordId) ? { _id: { $in: [recordId, new ObjectId(recordId)] }, userId } : { _id: recordId, userId };
            const res = await activeDb.collection('locations').deleteOne(query);
            return res.deletedCount > 0;
        } else {
            const fb = readFallback();
            const lengthBefore = (fb.locations || []).length;
            fb.locations = (fb.locations || []).filter((l: any) => !(l._id === recordId && l.userId === userId));
            writeFallback(fb);
            return fb.locations.length < lengthBefore;
        }
    },
};

