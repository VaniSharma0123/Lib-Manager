import 'dotenv/config';
import mongoose from 'mongoose';

const sourceUri = 'mongodb://127.0.0.1:27017/library';
const targetUri = process.env.MONGODB_URI;
const collections = ['authors', 'genres', 'books', 'users', 'borrowals'];

if (!targetUri) {
  throw new Error('MONGODB_URI is required in server/.env');
}
if (!targetUri.startsWith('mongodb+srv://')) {
  throw new Error('MONGODB_URI must point to MongoDB Atlas');
}

const source = await mongoose.createConnection(sourceUri).asPromise();
const target = await mongoose.createConnection(targetUri).asPromise();

try {
  for (const name of collections) {
    const documents = await source.db.collection(name).find({}).toArray();
    await target.db.collection(name).deleteMany({});
    if (documents.length > 0) {
      await target.db.collection(name).insertMany(documents);
    }
    console.log(`Migrated ${documents.length} ${name}`);
  }
  console.log('Local library data is now stored in MongoDB Atlas.');
} finally {
  await source.close();
  await target.close();
}
