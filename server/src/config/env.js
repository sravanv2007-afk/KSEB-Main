const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'kseb_complaints',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-only-kseb-jwt-secret-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  },
  upload: {
    dir: path.resolve(__dirname, '../../', process.env.UPLOAD_DIR || 'uploads'),
    maxFileSizeBytes: (Number(process.env.MAX_FILE_SIZE_MB) || 5) * 1024 * 1024,
  },
  notifications: {
    enableFcmStub: process.env.ENABLE_FCM_STUB !== 'false',
    enableSmsStub: process.env.ENABLE_SMS_STUB !== 'false',
    fcmServerKey: process.env.FCM_SERVER_KEY || '',
    smsGatewayApiKey: process.env.SMS_GATEWAY_API_KEY || '',
    smsSenderId: process.env.SMS_SENDER_ID || 'KSEBKL',
  },
};

module.exports = config;
