import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  provider: { type: String, enum: ['google', 'facebook'], required: true },
  providerId: { type: String, required: true },
  email: { type: String, trim: true, lowercase: true },
  displayName: { type: String, trim: true },
  avatarUrl: String
}, { timestamps: true });
userSchema.index({ provider: 1, providerId: 1 }, { unique: true });

const medicalRecordSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  recordType: { type: String, enum: ['lab', 'prescription', 'discharge', 'other'], default: 'other' },
  notes: { type: String, maxlength: 12000 },
  fileUrl: String,
  recordedAt: Date
}, { timestamps: true });

const reminderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  kind: { type: String, enum: ['Medication', 'Doctor appointment', 'Health check', 'Other'], default: 'Other' },
  scheduledAt: { type: Date, required: true, index: true },
  notifiedAt: Date,
  status: { type: String, enum: ['scheduled', 'sent', 'cancelled'], default: 'scheduled' }
}, { timestamps: true });

export const User = mongoose.models.User || mongoose.model('User', userSchema);
export const MedicalRecord = mongoose.models.MedicalRecord || mongoose.model('MedicalRecord', medicalRecordSchema);
export const Reminder = mongoose.models.Reminder || mongoose.model('Reminder', reminderSchema);
