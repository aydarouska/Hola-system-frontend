"use client";
import { api } from "@/store/store";
import { cls } from "@/lib/format";

// صورة المستخدم الحالي، ولو مفيش صورة بيظهر أول حرف من الاسم
export default function UserAvatar({ me, size = 36, className, ring }) {
  const { data } = api.useGetAvatarQuery(undefined, { skip: !me?.has_avatar });
  const src = me?.has_avatar ? data?.avatar : null;
  return (
    <span style={{ width: size, height: size, fontSize: size * 0.42 }}
      className={cls("grid shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-royal-600 to-flag font-bold text-white", ring && "ring-4 ring-white shadow-xl", className)}>
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : (me?.name || "م").trim()[0]}
    </span>
  );
}
