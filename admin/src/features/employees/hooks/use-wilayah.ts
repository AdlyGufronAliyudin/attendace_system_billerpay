"use client";

import { useEffect, useState } from "react";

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

const nameField = {
  province: "provinsi",
  regency: "kabupaten",
  district: "kecamatan",
  village: "desa",
} as const;

export type WilayahValue = Partial<
  Record<(typeof nameField)[WilayahLevel] | "wilayahKode", string | null>
>;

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
  const take = (level: WilayahLevel) =>
    full.length >= codeLength[level] ? full.slice(0, codeLength[level]) : "";

  return {
    province: take("province"),
    regency: take("regency"),
    district: take("district"),
    village: take("village"),
  };
}

export function useWilayah(saved: WilayahValue) {
  const [initial] = useState(() => ({
    codes: deriveCodes(saved.wilayahKode),
    saved,
  }));
  const [touched, setTouched] = useState(false);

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
    setTouched(true);
  }

  function resolve(): WilayahValue {
    // Pilihan tidak diubah: kembalikan data tersimpan apa adanya, termasuk
    // data lama yang punya nama wilayah tetapi belum punya kode.
    if (!touched) {
      const { wilayahKode, provinsi, kabupaten, kecamatan, desa } = initial.saved;
      return {
        provinsi: provinsi ?? null,
        kabupaten: kabupaten ?? null,
        kecamatan: kecamatan ?? null,
        desa: desa ?? null,
        wilayahKode: wilayahKode ?? null,
      };
    }

    const names: WilayahValue = {};
    for (const level of levels) {
      const code = codes[level];
      names[nameField[level]] =
        effectiveOptions[level].find((item) => item.id === code)?.name ??
        (code && code === initial.codes[level]
          ? initial.saved[nameField[level]]
          : null) ??
        null;
    }

    const deepest = [...levels].reverse().find((level) => codes[level]);
    return { ...names, wilayahKode: deepest ? codes[deepest] : null };
  }

  // Nama tersimpan yang tidak bisa ditampilkan di dropdown karena tanpa kode.
  const unmatched =
    !touched && !initial.codes.province
      ? levels
          .map((level) => initial.saved[nameField[level]])
          .filter(Boolean)
          .reverse()
          .join(", ")
      : "";

  return {
    codes,
    options: effectiveOptions,
    error,
    unmatched,
    select,
    resolve,
  };
}
