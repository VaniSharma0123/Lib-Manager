import mongoose from 'mongoose';

const authorSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  biography: { type: String, default: '' },
  photoUrl: { type: String, default: '' }
}, { timestamps: true });

export default mongoose.model('Author', authorSchema);

