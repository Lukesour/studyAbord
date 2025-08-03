import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

// Import database connection
import { connectDB } from './database/connection';
import { initPostgresPool, initializeTables } from './database/postgres-connection';

// Import routes
import authRoutes from './routes/auth';
import universityRoutes from './routes/universities';
import majorRoutes from './routes/majors';
import caseRoutes from './routes/cases';
import advisorRoutes from './routes/advisors';
import articleRoutes from './routes/articles';
import scraperRoutes from './routes/scraper';
import enhancedScraperRoutes from './routes/enhancedScraper';
import caseScraperRoutes from './routes/case-scraper';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));



// Routes
app.use('/api/auth', authRoutes);
app.use('/api/universities', universityRoutes);
app.use('/api/majors', majorRoutes);
app.use('/api/cases', caseRoutes);
app.use('/api/advisors', advisorRoutes);
app.use('/api/articles', articleRoutes);
app.use('/api/scraper', scraperRoutes);
app.use('/api/enhanced-scraper', enhancedScraperRoutes);
app.use('/api/case-scraper', caseScraperRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Study Abroad API is running',
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Start server
const startServer = async () => {
  try {
    // Try to connect to MongoDB (non-blocking)
    await connectDB();
    
    // Initialize PostgreSQL connection pool
    try {
      initPostgresPool();
      console.log('PostgreSQL connection pool initialized');
      
      // Initialize PostgreSQL tables
      await initializeTables();
      console.log('PostgreSQL tables initialized');
    } catch (pgError) {
      console.warn('PostgreSQL initialization failed:', pgError);
      console.log('Case scraper features may not work properly');
    }
    
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log('Available endpoints:');
      console.log('  - MongoDB data: /api/majors, /api/cases, /api/universities');
      console.log('  - Case scraper: /api/case-scraper/*');
      console.log('  - Enhanced scraper: /api/enhanced-scraper/*');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();