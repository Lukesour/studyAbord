import mongoose from 'mongoose';

/**
 * 连接MongoDB数据库
 */
export const connectDB = async (): Promise<void> => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/studyabroad';
    await mongoose.connect(mongoURI);
    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    console.log('Application will continue without database connection');
    console.log('Note: Database-dependent features may not work properly');
  }
};

/**
 * 断开数据库连接
 */
export const disconnectDB = async (): Promise<void> => {
  try {
    await mongoose.disconnect();
    console.log('MongoDB disconnected successfully');
  } catch (error) {
    console.error('MongoDB disconnection error:', error);
  }
};

/**
 * 检查数据库连接状态
 */
export const isDBConnected = (): boolean => {
  return mongoose.connection.readyState === 1;
};