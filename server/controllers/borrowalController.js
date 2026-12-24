import Borrowal from '../models/borrowal.js';
import Book from '../models/book.js';
import User from '../models/user.js';

export const listBorrowals = async (req, res, next) => {
  try {
    const filter = req.user.role === 'librarian' ? {} : { member: req.user.id };
    res.json(await Borrowal.find(filter).populate('member book').sort({ borrowedAt: -1 }));
  } catch (error) { next(error); }
};

export const createBorrowal = async (req, res, next) => {
  let reservedMemberId;
  let reservedBookId;
  try {
    const member = await User.findOneAndUpdate(
      { _id: req.user.id, activeBorrowals: { $lt: 4 } },
      { $inc: { activeBorrowals: 1 } },
      { new: true }
    );
    if (!member) return res.status(409).json({ message: 'You can have no more than 4 active borrowals.' });
    reservedMemberId = member._id;

    const book = await Book.findOneAndUpdate(
      { _id: req.body.book, $expr: { $lt: ['$borrowedCopies', '$totalCopies'] } },
      { $inc: { borrowedCopies: 1 } },
      { new: true }
    );
    if (!book) {
      await User.findByIdAndUpdate(reservedMemberId, { $inc: { activeBorrowals: -1 } });
      reservedMemberId = null;
      if (!(await Book.exists({ _id: req.body.book }))) return res.status(404).json({ message: 'Book not found.' });
      return res.status(409).json({ message: 'All copies of this book are currently borrowed.' });
    }
    reservedBookId = book._id;
    const dueAt = req.body.dueAt || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    const borrowal = await Borrowal.create({ member: req.user.id, book: book.id, dueAt });
    reservedMemberId = null;
    reservedBookId = null;
    res.status(201).json(await borrowal.populate('member book'));
  } catch (error) {
    if (reservedBookId) await Book.findByIdAndUpdate(reservedBookId, { $inc: { borrowedCopies: -1 } });
    if (reservedMemberId) await User.findByIdAndUpdate(reservedMemberId, { $inc: { activeBorrowals: -1 } });
    next(error);
  }
};

export const closeBorrowal = async (req, res, next) => {
  try {
    const borrowal = await Borrowal.findOneAndUpdate(
      { _id: req.params.id, status: 'borrowed' },
      { status: 'returned', returnedAt: new Date() },
      { new: true }
    );
    if (!borrowal) {
      if (await Borrowal.exists({ _id: req.params.id, status: 'returned' })) {
        return res.status(409).json({ message: 'Borrowal has already been returned.' });
      }
      return res.status(404).json({ message: 'Borrowal not found.' });
    }
    await Book.findOneAndUpdate({ _id: borrowal.book, borrowedCopies: { $gt: 0 } }, { $inc: { borrowedCopies: -1 } });
    await User.findOneAndUpdate({ _id: borrowal.member, activeBorrowals: { $gt: 0 } }, { $inc: { activeBorrowals: -1 } });
    res.json(await borrowal.populate('member book'));
  } catch (error) { next(error); }
};

