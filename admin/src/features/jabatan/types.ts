export type Jabatan = {
  id: number;
  name: string;
  description: string | null;
  userCount: number;
  scheduleTemplates: { id: number; name: string; isActive: boolean }[];
  createdAt: string;
  updatedAt: string;
};

export type JabatanListResponse = {
  data: Jabatan[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export type JabatanOption = { id: number; name: string };
