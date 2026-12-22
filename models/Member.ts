import mongoose from 'mongoose';

// 해마다 관리자가 넣는 조 명단. 앞사람 기도 받는 사람 자동완성에서 같은 조를 먼저 보여 준다
export interface IMember {
    year: string; // 명단의 해
    name: string;
    group: string; // 조 이름
}

const MemberSchema = new mongoose.Schema<IMember>({
    year: { type: String, required: true },
    name: { type: String, required: true },
    group: { type: String, required: true },
});

// 한 해에 한 사람은 한 조에만 있다. 이름으로 내 조를 찾을 때도 쓴다
MemberSchema.index({ name: 1, year: -1 }, { unique: true });
// 같은 조 사람들을 찾을 때
MemberSchema.index({ year: 1, group: 1 });

// 개발 중 다시 불러올 때 모델을 두 번 만들면 오류가 나서, 이미 있으면 그것을 쓴다
const Member: mongoose.Model<IMember> =
    mongoose.models.Member || mongoose.model<IMember>('Member', MemberSchema);

export default Member;
