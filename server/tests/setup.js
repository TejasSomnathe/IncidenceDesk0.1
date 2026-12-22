const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create({
    instance: {
      port: 27017,
      dbName: 'stockpilot-test',
      args: ['--replSet', 'rs0']
    }
  });

  const uri = mongod.getUri() + '?replicaSet=rs0';
  process.env.MONGODB_URI = uri;
  process.env.JWT_SECRET = 'test-secret-key-for-testing-only';
  process.env.JWT_EXPIRES_IN = '1h';
  process.env.BCRYPT_SALT_ROUNDS = '4';
  process.env.ADMIN_EMAIL = 'admin@test.com';
  process.env.ADMIN_PASSWORD = 'adminpassword123';
  process.env.ADMIN_NAME = 'Test Admin';
  process.env.CLIENT_URL = 'http://localhost:5173';

  await mongoose.connect(uri);
  await mongoose.connection.db.admin().command({ replSetInitiate: { _id: 'rs0', members: [{ _id: 0, host: 'localhost:27017' }] } });
  await new Promise(resolve => setTimeout(resolve, 1000));
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});
