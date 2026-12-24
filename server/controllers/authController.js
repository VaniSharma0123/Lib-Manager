import passport from '../passport-config.js';
import User from '../models/user.js';

export const login = (req, res, next) => {
  passport.authenticate('local', (error, user, info) => {
    if (error) return next(error);
    if (!user) return res.status(401).json({ message: info?.message || 'Login failed.' });
    req.logIn(user, (loginError) => {
      if (loginError) return next(loginError);
      res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
    });
  })(req, res, next);
};

export const logout = (req, res, next) => {
  req.logout((error) => error ? next(error) : res.json({ message: 'Logged out.' }));
};

export const currentUser = (req, res) => {
  res.json(req.user ? { id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role } : null);
};

export const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (req.body.name?.trim()) user.name = req.body.name.trim();
    if (req.body.newPassword) {
      if (!req.body.currentPassword || !(await user.comparePassword(req.body.currentPassword))) {
        return res.status(400).json({ message: 'Current password is incorrect.' });
      }
      if (req.body.newPassword.length < 6) {
        return res.status(400).json({ message: 'New password must be at least 6 characters.' });
      }
      user.password = req.body.newPassword;
    }
    await user.save();
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
  } catch (error) {
    next(error);
  }
};

export const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required.' });
    if (await User.exists({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email is already registered.' });
    const user = await User.create({ name, email, password, role: role === 'librarian' ? 'librarian' : 'member' });
    req.logIn(user, (error) => error ? next(error) : res.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role }));
  } catch (error) {
    next(error);
  }
};

