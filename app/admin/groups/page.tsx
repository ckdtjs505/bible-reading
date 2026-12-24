import { requireAdmin } from "@/lib/server/adminAuth";
import dbConnect from "@/lib/server/db";
import { findNameMismatches } from "@/lib/groups";
import { getKstToday } from "@/lib/date";
import Member from "@/models/Member";
import ReadingRecord from "@/models/ReadingRecord";
import GroupsClient from "./groups-client";

export const dynamic = "force-dynamic";

type Params = Record<string, string | string[] | undefined>;

// 조 명단 관리 화면(?year=로 해를 고른다)
export default async function AdminGroupsPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireAdmin();
  const { year: yearParam } = await searchParams;
  const year = typeof yearParam === "string" && /^\d{4}$/.test(yearParam) ? yearParam : String(getKstToday().year); // 잘못된 값이면 올해

  await dbConnect();
  // 그해 명단과, 사이트에서 기록한 적 있는 모든 이름
  const [members, recordNames] = await Promise.all([
    Member.find({ year }).select("name group").lean(),
    ReadingRecord.distinct("name") as Promise<string[]>,
  ]);
  // 명단에는 있는데 기록에는 없는 이름(이름을 다르게 썼을 수 있다)
  const mismatches = findNameMismatches(
    members.map(({ name }) => name),
    recordNames,
  );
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
        <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50 p-4 text-sm text-gray-700 [word-break:keep-all]">
          <p className="font-semibold text-gray-900">왜 조 명단이 필요한가요?</p>
          <p className="mt-1">
            멤버가 &lsquo;앞사람을 위한 기도&rsquo;를 쓸 때, 같은 조 사람이 버튼으로 뜨고 오늘 가장 최근에 기록한 조원이
            &lsquo;추천&rsquo;으로 맨 앞에 나옵니다. 고른 사람에게는 사이트를 열 때 기도가 왔다는 알림이 갑니다.
            명단이 없으면 이름을 직접 쳐서 찾아야 합니다.
          </p>
          <p className="mt-1">{year}년 명단은 {year}년 1월 1일부터 쓰입니다. 이름은 멤버가 사이트에 넣은 이름과 똑같이 써 주세요.</p>
        </div>
        <p className="mt-3 text-sm text-gray-600 [word-break:keep-all]">
          구글 시트에서 &lsquo;이름&rsquo;과 &lsquo;조&rsquo; 두 칸을 복사해 붙여 넣거나, 한 줄에 &lsquo;이름 조&rsquo;로 쳐 주세요.
          저장하면 {year}년 명단을 통째로 바꿉니다.
        </p>
      </div>
      {/* 지금 명단을 "이름\t조" 줄로 바꿔 붙여 넣기 칸에 미리 채운다 */}
      <GroupsClient
        key={year}
        year={year}
        initialText={groups.flatMap(([group, names]) => names.map((name) => `${name}\t${group}`)).join("\n")}
      />
      {mismatches.length > 0 && (
        <section className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-gray-800 [word-break:keep-all]">
          <h2 className="text-base font-semibold text-gray-900">사이트에서 기록한 적 없는 이름 {mismatches.length}명</h2>
          <p className="mt-1">
            아직 사이트를 안 쓰셨거나, 사이트에 다른 이름으로 넣으셨을 수 있어요. 이름이 다르면 조원 버튼과 받은 기도가
            이어지지 않습니다. 비슷한 이름이 보이면 명단을 그 이름으로 고치거나, 그분께 사이트 이름을 바꿔 달라고 알려 주세요.
          </p>
          <ul className="mt-3 space-y-1">
            {mismatches.map(({ name, similar }) => (
              <li key={name}>
                <span className="font-semibold">{name}</span>
                {similar.length > 0 && (
                  <span className="text-gray-600"> → 사이트에는 &lsquo;{similar.join("’, ‘")}&rsquo;(으)로 기록돼 있어요</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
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
