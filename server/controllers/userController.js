import User from '../models/user.js';
import Borrowal from '../models/borrowal.js';

export const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required.' });
    const user = await User.create({ name, email, password, role: role === 'librarian' ? 'librarian' : 'member' });
    res.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role });
  } catch (error) { next(error); }
};

export const listUsers = async (req, res, next) => {
  try { res.json(await User.find().select('-password').sort({ name: 1 })); } catch (error) { next(error); }
};

export const updateUser = async (req, res, next) => {
  try {
    const update = { ...req.body };
    delete update.password;
    const user = await User.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true }).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found.' });
    res.json(user);
  } catch (error) { next(error); }
};

export const deleteUser = async (req, res, next) => {
  try {
    if (await Borrowal.exists({ member: req.params.id })) return res.status(409).json({ message: 'User has borrowal records.' });
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    res.json({ message: 'User deleted.' });
  } catch (error) { next(error); }
};

