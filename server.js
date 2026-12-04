import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import userRouter from './routes/userRoutes.js';
import poemRouter from './routes/poemRoutes.js'
import categoryRouter from './routes/categoryController.js'

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));

app.use(express.json());
app.use(cookieParser());

  app.use('/api/', poemRouter);
  app.use('/api/', userRouter)
  app.use('/api/', categoryRouter);


mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to Mongo DB'))
  .catch((err) => console.log('An error has occurred: ', err));


app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
