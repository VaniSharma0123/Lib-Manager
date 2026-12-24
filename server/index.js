import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import MongoStore from 'connect-mongo';
import passport from './passport-config.js';
import authRouter from './routes/authRouter.js';
import authorRouter from './routes/authorRouter.js';
import bookRouter from './routes/bookRouter.js';
import genreRouter from './routes/genreRouter.js';
import userRouter from './routes/userRouter.js';
import borrowalRouter from './routes/borrowalRouter.js';
import { requireAuth, requireLibrarian } from './middleware/auth.js';
import User from './models/user.js';
import Author from './models/author.js';
import Genre from './models/genre.js';
import Book from './models/book.js';
import Borrowal from './models/borrowal.js';

const app = express();
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
const configuredClientOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
app.use(cors({
  origin(origin, callback) {
    const isLocalDevelopmentOrigin = process.env.NODE_ENV !== 'production' &&
      /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin || '');
    if (!origin || origin === configuredClientOrigin || isLocalDevelopmentOrigin) return callback(null, true);
    return callback(new Error('Origin is not allowed by CORS.'));
  },
  credentials: true
}));
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || (process.env.NODE_ENV === 'production'
    ? (() => { throw new Error('SESSION_SECRET is required in production.'); })()
    : 'library-development-secret'),
  resave: false,
  saveUninitialized: false,
  store: process.env.MONGODB_URI
    ? MongoStore.create({ mongoUrl: process.env.MONGODB_URI, collectionName: 'sessions' })
    : undefined,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000
  }
}));
app.use(passport.initialize());
app.use(passport.session());

app.get('/api/health', (req, res) => res.status(200).json({ status: 'ok' }));

app.use('/api/auth', authRouter);
app.use('/api/books', bookRouter);
app.use('/api/authors', authorRouter);
app.use('/api/genres', genreRouter);
app.use('/api/users', requireAuth, requireLibrarian, userRouter);
app.use('/api/borrowals', requireAuth, borrowalRouter);

app.use((error, req, res, next) => {
  if (error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: 'Image must be 2 MB or smaller.' });
  if (error.name === 'ValidationError') return res.status(400).json({ message: error.message });
  if (error.code === 11000) return res.status(409).json({ message: 'A record with that value already exists.' });
  console.error(error);
  res.status(error.status || 500).json({ message: error.message || 'Server error.' });
});

const port = process.env.PORT || 5000;
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/library';

if (process.env.NODE_ENV === 'production' && !process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI is required in production.');
}

async function seedLibrary() {
  const demoAccounts = [
    { name: 'Alex Morgan', email: 'librarian@lib-manager.com', role: 'librarian' },
    { name: 'Sarah Chen', email: 'member@lib-manager.com', role: 'member' }
  ];
  for (const account of demoAccounts) {
    await User.updateOne(
      { email: account.email },
      { $set: { ...account, password: await bcrypt.hash('demo123', 12) } },
      { upsert: true }
    );
  }
  const member = await User.findOne({ email: 'member@lib-manager.com' });

  await Book.updateMany({ totalCopies: { $exists: false } }, { $set: { totalCopies: 5 } });
  const activeBorrowals = await Borrowal.aggregate([
    { $match: { status: 'borrowed' } },
    { $group: { _id: '$book', count: { $sum: 1 } } }
  ]);
  await Book.updateMany({}, { $set: { borrowedCopies: 0 } });
  for (const row of activeBorrowals) {
    await Book.findByIdAndUpdate(row._id, {
      $set: { borrowedCopies: row.count },
      $max: { totalCopies: row.count }
    });
  }
  await Book.updateMany({ totalCopies: { $gt: 5 }, borrowedCopies: { $lte: 5 } }, { $set: { totalCopies: 5 } });
  await User.updateMany({}, { $set: { activeBorrowals: 0 } });
  const activeByMember = await Borrowal.aggregate([
    { $match: { status: 'borrowed' } },
    { $group: { _id: '$member', count: { $sum: 1 } } }
  ]);
  for (const row of activeByMember) {
    await User.findByIdAndUpdate(row._id, { activeBorrowals: row.count });
  }

  if (await Book.countDocuments() > 0) return;

  const authorNames = ['Matt Haig', 'James Clear', 'Paulo Coelho', 'Morgan Housel', 'Stephen Hawking', 'Rick Rubin'];
  const genreNames = ['Fiction', 'Self Development', 'Finance', 'Science', 'Arts'];
  const authors = {};
  for (const name of authorNames) {
    authors[name] = await Author.findOneAndUpdate({ name }, { name, biography: `${name} is featured in the Lib-Manager collection.` }, { upsert: true, new: true });
  }
  const genres = {};
  for (const name of genreNames) {
    genres[name] = await Genre.findOneAndUpdate({ name }, { name, description: `${name} books in the library collection.` }, { upsert: true, new: true });
  }

  const samples = [
    ['The Midnight Library', '9780735219106', 'Matt Haig', 'Fiction', 'A novel about regrets, choices, and the lives we might have lived.', 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=600&q=80', true],
    ['Atomic Habits', '9780735211292', 'James Clear', 'Self Development', 'A practical guide to building good habits and breaking bad ones.', 'https://images.unsplash.com/photo-1553729459-efe14ef6055d?auto=format&fit=crop&w=600&q=80', true],
    ['The Alchemist', '9780061122415', 'Paulo Coelho', 'Fiction', 'A timeless fable about following your dreams and listening to your heart.', 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&w=600&q=80', false],
    ['The Psychology of Money', '9780857197689', 'Morgan Housel', 'Finance', 'Timeless lessons on wealth, greed, and happiness.', 'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=600&q=80', true],
    ['A Brief History of Time', '9780553380163', 'Stephen Hawking', 'Science', 'An exploration of cosmology, time, black holes, and the universe.', 'https://images.unsplash.com/photo-1511108690759-009324a90311?auto=format&fit=crop&w=600&q=80', false],
    ['The Creative Act', '9780593652886', 'Rick Rubin', 'Arts', 'A philosophical guide to creativity and living as an artist.', 'https://images.unsplash.com/photo-1495640452828-3df6795cf69b?auto=format&fit=crop&w=600&q=80', true]
  ];
  for (const [title, isbn, authorName, genreName, description, coverUrl, available] of samples) {
    const book = await Book.findOneAndUpdate(
      { isbn },
      {
        title, isbn, author: authors[authorName]._id, genre: genres[genreName]._id,
        description, coverUrl, totalCopies: 5, borrowedCopies: available ? 0 : 1
      },
      { upsert: true, new: true }
    );
    if (!available && !(await Borrowal.exists({ book: book._id, status: 'borrowed' }))) {
      await Borrowal.create({
        member: member._id,
        book: book._id,
        dueAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        status: 'borrowed'
      });
    }
  }
  console.log('Library seed data is ready.');
}

mongoose.connect(mongoUri)
  .then(async () => {
    if (process.env.NODE_ENV !== 'production') await seedLibrary();
    app.listen(port, () => console.log(`Library server listening on port ${port}`));
  })
  .catch((error) => {
    console.error('Could not connect to MongoDB:', error.message);
    process.exit(1);
  });

