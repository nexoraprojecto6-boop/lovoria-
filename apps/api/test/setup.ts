process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://u:p@localhost:5432/test';
process.env.JWT_ACCESS_SECRET = 'test-secret-test-secret-test-secret-123456';
process.env.STORAGE_LOCAL_DIR = './storage-data-test';
process.env.API_PUBLIC_URL = 'http://localhost:4000';
process.env.WEB_PUBLIC_URL = 'http://localhost:3000';
process.env.CORS_ORIGINS = 'http://localhost:3000';
