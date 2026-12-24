import Author from '../models/author.js';
import Book from '../models/book.js';

export const listAuthors = async (req, res, next) => {
  try { res.json(await Author.find().sort({ name: 1 })); } catch (error) { next(error); }
};

export const getAuthor = async (req, res, next) => {
  try {
    const author = await Author.findById(req.params.id);
    if (!author) return res.status(404).json({ message: 'Author not found.' });
    res.json(author);
  } catch (error) { next(error); }
};

export const createAuthor = async (req, res, next) => {
  try {
    const author = await Author.create({ ...req.body, photoUrl: req.file?.path || req.body.photoUrl || '' });
    res.status(201).json(author);
  } catch (error) { next(error); }
};

export const updateAuthor = async (req, res, next) => {
  try {
    const update = { ...req.body };
    if (req.file) update.photoUrl = req.file.path;
    const author = await Author.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!author) return res.status(404).json({ message: 'Author not found.' });
    res.json(author);
  } catch (error) { next(error); }
};

export const deleteAuthor = async (req, res, next) => {
  try {
    if (await Book.exists({ author: req.params.id })) return res.status(409).json({ message: 'Author is in use by a book.' });
    const author = await Author.findByIdAndDelete(req.params.id);
    if (!author) return res.status(404).json({ message: 'Author not found.' });
    res.json({ message: 'Author deleted.' });
  } catch (error) { next(error); }
};

