"use client";

import { useEffect, useState } from "react";
import type { EmployeeProfile } from "./types";

const BASE_URL = "https://emsifa.github.io/api-wilayah-indonesia/api";

export type WilayahOption = { id: string; name: string };
export type WilayahLevel = "province" | "regency" | "district" | "village";

const cache = new Map<string, Promise<WilayahOption[]>>();

function loadOptions(path: string) {
  let request = cache.get(path);
  if (!request) {
    request = fetch(`${BASE_URL}/${path}.json`).then((response) => {
      if (!response.ok) throw new Error("Gagal memuat data wilayah");
      return response.json() as Promise<WilayahOption[]>;
    });
    request.catch(() => cache.delete(path));
    cache.set(path, request);
  }
  return request;
}

const levels: WilayahLevel[] = ["province", "regency", "district", "village"];
const codeLength: Record<WilayahLevel, number> = { province: 2, regency: 4, district: 7, village: 10 };
const profileField = { province: "provinsi", regency: "kabupaten", district: "kecamatan", village: "desa" } as const;

type Codes = Record<WilayahLevel, string>;
type Options = Record<WilayahLevel, WilayahOption[]>;

const emptyOptions: Options = { province: [], regency: [], district: [], village: [] };

function deriveCodes(code: string | null | undefined): Codes {
  const full = code && code.length === codeLength.village ? code : "";
  return {
    province: full.slice(0, codeLength.province),
    regency: full.slice(0, codeLength.regency),
    district: full.slice(0, codeLength.district),
    village: full,
  };
}

export function useWilayah(profile?: EmployeeProfile | null) {
  const [initial] = useState(() => ({ codes: deriveCodes(profile?.wilayahKode), profile }));
  const [codes, setCodes] = useState<Codes>(initial.codes);
  const [options, setOptions] = useState<Options>(emptyOptions);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    loadOptions("provinces").then((items) => { if (active) setOptions((current) => ({ ...current, province: items })); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);

  const parents: Record<Exclude<WilayahLevel, "province">, { parent: string; path: string }> = {
    regency: { parent: codes.province, path: `regencies/${codes.province}` },
    district: { parent: codes.regency, path: `districts/${codes.regency}` },
    village: { parent: codes.district, path: `villages/${codes.district}` },
  };

  useEffect(() => {
    let active = true;
    for (const level of ["regency", "district", "village"] as const) {
      const { parent, path } = parents[level];
      if (!parent) continue;
      loadOptions(path).then((items) => { if (active) setOptions((current) => ({ ...current, [level]: items })); }).catch(() => { if (active) setError(true); });
    }
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codes.province, codes.regency, codes.district]);

  const effectiveOptions: Options = {
    province: options.province,
    regency: codes.province ? options.regency : [],
    district: codes.regency ? options.district : [],
    village: codes.district ? options.village : [],
  };

  function select(level: WilayahLevel, code: string) {
    const index = levels.indexOf(level);
    setCodes((current) => {
      const next = { ...current };
      levels.forEach((item, position) => { if (position >= index) next[item] = ""; });
      next[level] = code;
      return next;
    });
  }

  function resolve() {
    const names = Object.fromEntries(levels.map((level) => {
      const code = codes[level];
      const name = effectiveOptions[level].find((item) => item.id === code)?.name
        ?? (code && code === initial.codes[level] ? initial.profile?.[profileField[level]] : null)
        ?? null;
      return [profileField[level], name];
    })) as Record<(typeof profileField)[WilayahLevel], string | null>;
    return { ...names, wilayahKode: codes.village || null };
  }

  return { codes, options: effectiveOptions, error, select, resolve };
}
