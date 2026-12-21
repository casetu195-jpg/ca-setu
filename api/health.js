import mongoose from 'mongoose';
import { connectDB } from '../server/config/db.js';

export default async function handler(req, res) {
  const hasMongoUri = Boolean(process.env.MONGO_URI);

  if (hasMongoUri && mongoose.connection.readyState !== 1) {
    try {
      await connectDB();
    } catch (err) {
      console.error('Atlas connection error in /api/health:', err.message);
    }
  }

  const isDbConnected = mongoose.connection.readyState === 1;

  res.setHeader('Content-Type', 'application/json');
  return res.status(200).json({
    status: 'ok',
    message: 'CA Dwar API Gateway Operational',
    hasMongoUri,
    database: isDbConnected ? 'connected' : 'disconnected',
    environment: process.env.NODE_ENV || 'production',
    serverless: true,
    timestamp: new Date().toISOString(),
  });
}
