import Genre from '../models/genre.js';
import Book from '../models/book.js';

export const listGenres = async (req, res, next) => {
  try { res.json(await Genre.find().sort({ name: 1 })); } catch (error) { next(error); }
};

export const createGenre = async (req, res, next) => {
  try { res.status(201).json(await Genre.create(req.body)); } catch (error) { next(error); }
};

export const updateGenre = async (req, res, next) => {
  try {
    const genre = await Genre.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!genre) return res.status(404).json({ message: 'Genre not found.' });
    res.json(genre);
  } catch (error) { next(error); }
};

export const deleteGenre = async (req, res, next) => {
  try {
    if (await Book.exists({ genre: req.params.id })) return res.status(409).json({ message: 'Genre is in use by a book.' });
    const genre = await Genre.findByIdAndDelete(req.params.id);
    if (!genre) return res.status(404).json({ message: 'Genre not found.' });
    res.json({ message: 'Genre deleted.' });
  } catch (error) { next(error); }
};

