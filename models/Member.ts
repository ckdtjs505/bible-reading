import mongoose from 'mongoose';

// 해마다 관리자가 넣는 조 명단. 앞사람 기도 받는 사람 자동완성에서 같은 조를 먼저 보여 준다
export interface IMember {
    year: string;
    name: string;
    group: string;
}

const MemberSchema = new mongoose.Schema<IMember>({
    year: { type: String, required: true },
    name: { type: String, required: true },
    group: { type: String, required: true },
});

MemberSchema.index({ name: 1, year: -1 }, { unique: true });
MemberSchema.index({ year: 1, group: 1 });

const Member: mongoose.Model<IMember> =
    mongoose.models.Member || mongoose.model<IMember>('Member', MemberSchema);

export default Member;
