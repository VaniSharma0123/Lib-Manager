import mongoose from 'mongoose';

const bookSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  isbn: { type: String, required: true, unique: true, trim: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'Author', required: true },
  genre: { type: mongoose.Schema.Types.ObjectId, ref: 'Genre', required: true },
  coverUrl: { type: String, default: '' },
  description: { type: String, default: '' },
  totalCopies: { type: Number, min: 1, default: 5, required: true },
  borrowedCopies: { type: Number, min: 0, default: 0, required: true }
}, { timestamps: true });

export default mongoose.model('Book', bookSchema);

