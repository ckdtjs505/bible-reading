
import mongoose, { Schema, Document } from 'mongoose';

// 관리자 계정. 비밀번호는 bcrypt 해시로만 둔다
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
        sessionTokens: [{ token: String, expiresAt: Date, _id: false }], // _id: false — 토큰마다 따로 id를 만들지 않는다
    },
    {
        timestamps: true, // createdAt, updatedAt을 자동으로 넣는다
    }
);

// 이미 만든 모델이 있으면 그것을 쓴다(개발 중 다시 불러올 때 중복 오류 방지)
const Admin = mongoose.models.Admin || mongoose.model<IAdmin>('Admin', AdminSchema);

export default Admin;
