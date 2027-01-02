"use client";

import { employeesApi } from "@/features/employees/api/employees-api";
import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";

// Foto butuh header Authorization, jadi diambil sebagai blob, bukan lewat <img src> langsung.
function usePhotoUrl(userId: number | undefined, photoKey: string | null | undefined) {
  const [photo, setPhoto] = useState<{ key: string; url: string } | null>(null);

  useEffect(() => {
    if (!userId || !photoKey) return;
    let active = true;
    let url: string | null = null;
    void employeesApi.photo(userId)
      .then((blob) => {
        if (!active) return;
        url = URL.createObjectURL(blob);
        setPhoto({ key: photoKey, url });
      })
      .catch(() => undefined);
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [userId, photoKey]);

  return photo && photo.key === photoKey ? photo.url : null;
}

export function EmployeeAvatar({
  userId,
  photoKey,
  previewUrl,
  name,
  className = "h-8 w-8 rounded-full",
}: {
  userId?: number;
  photoKey?: string | null;
  previewUrl?: string | null;
  name: string;
  className?: string;
}) {
  const savedUrl = usePhotoUrl(userId, photoKey);
  const url = previewUrl ?? savedUrl;

  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden bg-slate-200 text-slate-500 ${className}`}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img draggable={false} src={url} alt={`Foto ${name}`} className="h-full w-full object-cover" />
      ) : (
        <UserRound aria-hidden="true" className="h-3/5 w-3/5" />
      )}
    </span>
  );
}
