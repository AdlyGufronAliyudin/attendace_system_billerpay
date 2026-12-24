"use client";

import { useEffect, useState } from "react";
import type { EmployeeProfile } from "@/features/employees/types";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"
).replace(/\/+$/, "");

const BASE_URL = `${API_URL}/wilayah`;

export type WilayahOption = { id: string; name: string };
export type WilayahLevel = "province" | "regency" | "district" | "village";

const cache = new Map<string, Promise<WilayahOption[]>>();

function loadOptions(path: string): Promise<WilayahOption[]> {
  let request = cache.get(path);

  if (!request) {
    request = fetch(`${BASE_URL}/${path}`)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(
            `Gagal memuat data wilayah (${response.status})`,
          );
        }

        return response.json() as Promise<WilayahOption[]>;
      })
      .then((items) => {
        if (
          !Array.isArray(items) ||
          items.some(
            (item) =>
              typeof item?.id !== "string" ||
              typeof item?.name !== "string",
          )
        ) {
          throw new Error(`Format response wilayah tidak valid: ${path}`);
        }

        return items;
      });

    cache.set(path, request);
    request.catch(() => {
      cache.delete(path);
    });
  }

  return request;
}

const levels: WilayahLevel[] = [
  "province",
  "regency",
  "district",
  "village",
];

const codeLength: Record<WilayahLevel, number> = {
  province: 2,
  regency: 4,
  district: 7,
  village: 10,
};

const profileField = {
  province: "provinsi",
  regency: "kabupaten",
  district: "kecamatan",
  village: "desa",
} as const;

type Codes = Record<WilayahLevel, string>;
type Options = Record<WilayahLevel, WilayahOption[]>;

const emptyOptions: Options = {
  province: [],
  regency: [],
  district: [],
  village: [],
};

const toDigits = (code: string) => code.replace(/\D/g, "");

function deriveCodes(code: string | null | undefined): Codes {
  const full = toDigits(code ?? "");
  const valid = full.length === codeLength.village ? full : "";

  return {
    province: valid.slice(0, codeLength.province),
    regency: valid.slice(0, codeLength.regency),
    district: valid.slice(0, codeLength.district),
    village: valid,
  };
}

export function useWilayah(profile?: EmployeeProfile | null) {
  const [initial] = useState(() => ({
    codes: deriveCodes(profile?.wilayahKode),
    profile,
  }));

  const [codes, setCodes] = useState<Codes>(initial.codes);
  const [options, setOptions] = useState<Options>(emptyOptions);
  const [error, setError] = useState(false);

  // Load provinsi.
  useEffect(() => {
    let active = true;

    loadOptions("provinces")
      .then((items) => {
        if (active) {
          setOptions((current) => ({
            ...current,
            province: items,
          }));
        }
      })
      .catch(() => {
        if (active) setError(true);
      });

    return () => {
      active = false;
    };
  }, []);

  // Load daftar turunan sesuai kode parent yang dipilih.
  useEffect(() => {
    let active = true;

    const requests: Array<{
      level: Exclude<WilayahLevel, "province">;
      path: string;
    }> = [];

    if (codes.province) {
      requests.push({
        level: "regency",
        path: `regencies/${codes.province}`,
      });
    }

    if (codes.regency) {
      requests.push({
        level: "district",
        path: `districts/${codes.regency}`,
      });
    }

    if (codes.district) {
      requests.push({
        level: "village",
        path: `villages/${codes.district}`,
      });
    }

    for (const { level, path } of requests) {
      loadOptions(path)
        .then((items) => {
          if (active) {
            setOptions((current) => ({
              ...current,
              [level]: items,
            }));
          }
        })
        .catch(() => {
          if (active) setError(true);
        });
    }

    return () => {
      active = false;
    };
  }, [codes.province, codes.regency, codes.district]);

  const effectiveOptions: Options = {
    province: options.province,
    regency: codes.province ? options.regency : [],
    district: codes.regency ? options.district : [],
    village: codes.district ? options.village : [],
  };

  function select(level: WilayahLevel, code: string) {
    const index = levels.indexOf(level);
    const normalizedCode = toDigits(code);

    setCodes((current) => {
      const next = { ...current };

      levels.forEach((item, position) => {
        if (position >= index) next[item] = "";
      });

      next[level] = normalizedCode;
      return next;
    });

    // Buang opsi turunan agar pilihan parent baru tidak menampilkan data lama.
    setOptions((current) => {
      const next = { ...current };

      levels.forEach((item, position) => {
        if (position > index) next[item] = [];
      });

      return next;
    });

    setError(false);
  }

  function resolve() {
    const names = Object.fromEntries(
      levels.map((level) => {
        const code = codes[level];
        const name =
          effectiveOptions[level].find((item) => item.id === code)?.name ??
          (code && code === initial.codes[level]
            ? initial.profile?.[profileField[level]]
            : null) ??
          null;

        return [profileField[level], name];
      }),
    ) as Record<(typeof profileField)[WilayahLevel], string | null>;

    return {
      ...names,
      wilayahKode: codes.village || null,
    };
  }

  return {
    codes,
    options: effectiveOptions,
    error,
    select,
    resolve,
  };
}
