import Book from '../models/book.js';

export const listBooks = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.available === 'true') filter.$expr = { $lt: ['$borrowedCopies', '$totalCopies'] };
    const books = await Book.find(filter).populate('author genre').sort({ title: 1 });
    res.json(books.map((book) => ({
      ...book.toObject(),
      availableCopies: Math.max(0, book.totalCopies - book.borrowedCopies),
      available: book.borrowedCopies < book.totalCopies
    })));
  } catch (error) { next(error); }
};

export const getBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id).populate('author genre');
    if (!book) return res.status(404).json({ message: 'Book not found.' });
    res.json({ ...book.toObject(), availableCopies: Math.max(0, book.totalCopies - book.borrowedCopies), available: book.borrowedCopies < book.totalCopies });
  } catch (error) { next(error); }
};

export const createBook = async (req, res, next) => {
  try {
    const book = await Book.create({
      ...req.body,
      totalCopies: req.body.totalCopies === undefined ? 5 : Number(req.body.totalCopies),
      borrowedCopies: 0,
      coverUrl: req.file?.path || req.body.coverUrl || ''
    });
    const populated = await book.populate('author genre');
    res.status(201).json({ ...populated.toObject(), availableCopies: populated.totalCopies, available: true });
  } catch (error) { next(error); }
};

export const updateBook = async (req, res, next) => {
  try {
    const update = { ...req.body };
    if (update.totalCopies !== undefined) update.totalCopies = Number(update.totalCopies);
    if (update.totalCopies !== undefined) {
      const current = await Book.findById(req.params.id);
      if (!current) return res.status(404).json({ message: 'Book not found.' });
      if (!Number.isInteger(update.totalCopies) || update.totalCopies < 1) {
        return res.status(400).json({ message: 'Total copies must be a positive whole number.' });
      }
      if (update.totalCopies < (current.borrowedCopies || 0)) {
        return res.status(400).json({ message: `Total copies cannot be less than the ${current.borrowedCopies} copies currently borrowed.` });
      }
    }
    if (req.file) update.coverUrl = req.file.path;
    const bookQuery = update.totalCopies === undefined
      ? Book.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true })
      : Book.findOneAndUpdate(
        { _id: req.params.id, $expr: { $gte: [update.totalCopies, '$borrowedCopies'] } },
        update,
        { new: true, runValidators: true }
      );
    const book = await bookQuery.populate('author genre');
    if (!book) {
      if (await Book.exists({ _id: req.params.id })) {
        return res.status(400).json({ message: 'Total copies cannot be less than the copies currently borrowed.' });
      }
      return res.status(404).json({ message: 'Book not found.' });
    }
    res.json({ ...book.toObject(), availableCopies: Math.max(0, book.totalCopies - book.borrowedCopies), available: book.borrowedCopies < book.totalCopies });
  } catch (error) { next(error); }
};

export const deleteBook = async (req, res, next) => {
  try {
    const { default: Borrowal } = await import('../models/borrowal.js');
    if (await Borrowal.exists({ book: req.params.id })) return res.status(409).json({ message: 'Book has borrowal records.' });
    const book = await Book.findByIdAndDelete(req.params.id);
    if (!book) return res.status(404).json({ message: 'Book not found.' });
    res.json({ message: 'Book deleted.' });
  } catch (error) { next(error); }
};

