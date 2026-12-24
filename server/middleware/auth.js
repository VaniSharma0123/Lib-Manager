export const requireAuth = (req, res, next) =>
  req.isAuthenticated() ? next() : res.status(401).json({ message: 'Authentication required.' });

export const requireLibrarian = (req, res, next) =>
  req.isAuthenticated() && req.user.role === 'librarian'
    ? next()
    : res.status(403).json({ message: 'Librarian access required.' });
