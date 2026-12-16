
import mongoose, { Schema, Document } from 'mongoose';

export interface IAdmin extends Document {
    username: string;
    passwordHash: string;
    // 로그인한 기기마다 하나씩, 최근 5개만 둔다
    sessionTokens: { token: string; expiresAt: Date }[];
}

const AdminSchema = new Schema<IAdmin>(
    {
        username: { type: String, required: true, unique: true, trim: true },
        passwordHash: { type: String, required: true },
        sessionTokens: [{ token: String, expiresAt: Date, _id: false }],
    },
    {
        timestamps: true,
    }
);

const Admin = mongoose.models.Admin || mongoose.model<IAdmin>('Admin', AdminSchema);

export default Admin;
