import { requireAdmin } from "@/lib/adminAuth";
import dbConnect from "@/lib/db";
import { getKstToday } from "@/lib/readingRecord";
import Member from "@/models/Member";
import GroupsClient from "./groups-client";

export const dynamic = "force-dynamic";

type Params = Record<string, string | string[] | undefined>;

export default async function AdminGroupsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const { year: yearParam } = await searchParams;
  const year = typeof yearParam === "string" && /^\d{4}$/.test(yearParam) ? yearParam : String(getKstToday().year);

  await dbConnect();
  const members = await Member.find({ year }).select("name group").lean();
  // 조 이름에 든 숫자 순서로(1조, 2조, … 10조)
  const groups = Object.entries(
    members.reduce<Record<string, string[]>>((acc, { name, group }) => {
      (acc[group] ??= []).push(name);
      return acc;
    }, {}),
  ).sort(([a], [b]) => a.localeCompare(b, "ko", { numeric: true }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{year} 조 명단</h1>
        <p className="mt-2 text-sm text-gray-600 [word-break:keep-all]">
          구글 시트에서 &lsquo;이름&rsquo;과 &lsquo;조&rsquo; 두 칸을 복사해 붙여 넣으세요. 저장하면 {year}년 명단을 통째로 바꿉니다.
          멤버가 앞사람을 위한 기도의 받는 사람 칸을 누르면 같은 조 사람이 먼저 보입니다.
        </p>
      </div>
      <GroupsClient
        key={year}
        year={year}
        initialText={groups.flatMap(([group, names]) => names.map((name) => `${name}\t${group}`)).join("\n")}
      />
      <section>
        <h2 className="text-lg font-semibold text-gray-900">
          지금 명단 {members.length}명 · {groups.length}개 조
        </h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map(([group, names]) => (
            <li key={group} className="rounded-lg border border-gray-200 bg-white p-4">
              <p className="font-semibold text-gray-900">
                {group} <span className="text-sm font-normal text-gray-500">{names.length}명</span>
              </p>
              <p className="mt-1 text-sm text-gray-700 [word-break:keep-all]">{names.join(", ")}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
