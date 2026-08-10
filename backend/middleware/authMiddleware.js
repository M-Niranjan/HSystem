import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Protect Routes - verify JWT
export const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'jwt_super_secret_123');

      // Attach decoded payload directly to req.user
      // This ensures that even in offline/sandbox mode, the user info is accessible
      req.user = {
        _id: decoded.id,
        id: decoded.id,
        email: decoded.email,
        role: decoded.role,
        fullName: decoded.fullName
      };

      return next();
    } catch (error) {
      console.error('JWT Token Verification Fail:', error.message);
      return res.status(401).json({ message: 'Not authorized, token validation failed' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, token is missing' });
  }
};

// Role Authorization Check - check role permissions
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: `Forbidden: Access restricted. Required role: [${roles.join(', ')}]. Current role: [${req.user ? req.user.role : 'Guest'}]` 
      });
    }
    next();
  };
};
