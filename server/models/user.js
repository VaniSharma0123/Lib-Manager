import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['librarian', 'member'], default: 'member' },
  activeBorrowals: { type: Number, min: 0, default: 0 }
}, { timestamps: true });

userSchema.pre('save', async function () {
  if (this.isModified('password') && !this.password.startsWith('$2')) {
    this.password = await bcrypt.hash(this.password, 12);
  }
});

userSchema.methods.comparePassword = function (password) {
  if (!this.password.startsWith('$2')) return password === this.password;
  return bcrypt.compare(password, this.password);
};

export default mongoose.model('User', userSchema);

