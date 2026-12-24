"use server";

import { cookies } from "next/headers";
import { ADMIN_COOKIE, isAdmin } from "@/lib/server/adminAuth";
import dbConnect from "@/lib/server/db";
import { parseRoster } from "@/lib/groups";
import Member from "@/models/Member";

// 그해 조 명단을 붙여 넣은 글로 통째로 바꾼다
export async function saveRoster(year: string, text: string): Promise<{ ok: boolean; message: string }> {
  if (!(await isAdmin((await cookies()).get(ADMIN_COOKIE)?.value))) {
    return { ok: false, message: "다시 로그인해 주세요." };
  }
  if (!/^\d{4}$/.test(year) || typeof text !== "string") return { ok: false, message: "잘못된 요청입니다." };

  const { rows, errors } = parseRoster(text);
  // 잘못된 줄이 있으면 아무것도 바꾸지 않는다. 일부만 들어가 명단이 빠지는 일을 막는다
  if (errors.length) return { ok: false, message: `이름과 조가 둘 다 있어야 합니다.\n${errors.slice(0, 10).join("\n")}` };
  if (!rows.length) return { ok: false, message: "명단이 비어 있습니다." };

  await dbConnect();
  // 그해 명단을 지우고 새로 넣는다
  await Member.deleteMany({ year });
  await Member.insertMany(rows.map((row) => ({ ...row, year })));
  return { ok: true, message: `${year}년 조 명단 ${rows.length}명을 저장했습니다.` };
}
