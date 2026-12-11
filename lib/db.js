// MongoDB connection, cached across serverless invocations.
const { MongoClient } = require('mongodb');

let cached = global._dceMongo;
if (!cached) cached = global._dceMongo = { promise: null };

async function getDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  if (!cached.promise) {
    const client = new MongoClient(uri, { maxPoolSize: 5 });
    cached.promise = client.connect().then(c => c.db(process.env.MONGODB_DB || 'dce_website'));
    cached.promise.catch(() => { cached.promise = null; });
  }
  return cached.promise;
}

module.exports = { getDb };
