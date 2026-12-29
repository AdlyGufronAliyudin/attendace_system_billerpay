import { Button } from "@/shared/components/ui/button";
import { Modal } from "@/shared/components/ui/modal";
import { JabatanField } from "@/features/jabatan/components/jabatan-field";
import { JabatanPickerModal } from "@/features/jabatan/components/jabatan-picker-modal";
import { TemplateWizard } from "@/features/shift-templates/components/template-wizard";
import type { useTemplateTab } from "@/features/shift-templates/hooks/use-template-tab";

/** Form template, pemilih jabatan, dan dialog konfirmasi. */
export function TemplateDialogs({ state }: { state: ReturnType<typeof useTemplateTab> }) {
  const { formOpen, setFormOpen, editing, form, setForm, saving, statusTarget, setStatusTarget, deleteTarget, setDeleteTarget, jabatanPickerOpen, setJabatanPickerOpen, closeConfirmOpen, setCloseConfirmOpen, jabatanOptions, reloadJabatanOptions, selectJabatanId, selectedJabatan, handleSave, handleToggleStatus, handleDelete, setRefreshKey } = state;

  return (
    <>
      <Modal
        open={formOpen}
        onClose={() => !saving && setCloseConfirmOpen(true)}
        fixedHeight
        height="h-[min(52rem,calc(100dvh-2rem))]"
        title={editing ? "Edit Template Jadwal" : "Buat Template Jadwal"}
        description="Ikuti 3 langkah berikut: info & masa berlaku, pengaturan shift, lalu review sebelum disimpan."
        width="max-w-5xl"
        closeDisabled={saving}
      >
        {formOpen && (
          <TemplateWizard
            form={form}
            setForm={setForm}
            editing={editing}
            saving={saving}
            jabatanName={selectedJabatan?.name ?? ""}
            jabatanField={
              <JabatanField
                required
                value={selectedJabatan}
                options={jabatanOptions}
                onChange={(item) => selectJabatanId(String(item.id))}
                onClear={() => selectJabatanId("")}
                onManage={() => setJabatanPickerOpen(true)}
                disabled={saving}
              />
            }
            onCancel={() => setCloseConfirmOpen(true)}
            onSave={(payload) => void handleSave(payload)}
          />
        )}
      </Modal>

      <Modal
        open={closeConfirmOpen}
        onClose={() => setCloseConfirmOpen(false)}
        title="Tutup form template?"
        description="Data yang sudah diisi pada form ini belum disimpan dan akan hilang jika ditutup."
        width="max-w-md"
      >
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setCloseConfirmOpen(false)}
          >
            Lanjut mengisi
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={() => {
              setCloseConfirmOpen(false);
              setFormOpen(false);
            }}
          >
            Ya, tutup
          </Button>
        </div>
      </Modal>

      <JabatanPickerModal
        open={jabatanPickerOpen}
        onClose={() => setJabatanPickerOpen(false)}
        selectedId={selectedJabatan?.id}
        onSelect={(item) => {
          selectJabatanId(String(item.id));
          setJabatanPickerOpen(false);
        }}
        onChanged={(event) => {
          void reloadJabatanOptions();
          if (
            event.type === "deleted" &&
            form.jabatanId === String(event.jabatan.id)
          ) {
            selectJabatanId("");
          }
          setRefreshKey((value) => value + 1);
        }}
      />

      <Modal
        open={Boolean(statusTarget)}
        onClose={() => !saving && setStatusTarget(null)}
        title={
          statusTarget?.isActive ? "Nonaktifkan Template" : "Aktifkan Template"
        }
        width="max-w-md"
        closeDisabled={saving}
      >
        {statusTarget && (
          <div className="space-y-5">
            <p className="text-sm leading-6 text-slate-600">
              {statusTarget.isActive ? (
                <>
                  Pegawai jabatan{" "}
                  <strong className="text-slate-800">
                    {statusTarget.jabatan.name}
                  </strong>{" "}
                  tidak lagi mengikuti pola{" "}
                  <strong className="text-slate-800">
                    {statusTarget.name}
                  </strong>
                  ; tanggal tanpa penugasan manual menjadi kosong.
                </>
              ) : (
                <>
                  Template{" "}
                  <strong className="text-slate-800">
                    {statusTarget.name}
                  </strong>{" "}
                  akan kembali berlaku untuk jabatan {statusTarget.jabatan.name}
                  . Ditolak bila rentang bulannya bertabrakan dengan template
                  aktif lain.
                </>
              )}
            </p>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button
                variant="secondary"
                onClick={() => setStatusTarget(null)}
                disabled={saving}
              >
                Batal
              </Button>
              <Button
                variant={statusTarget.isActive ? "danger" : "primary"}
                onClick={() => void handleToggleStatus()}
                loading={saving}
              >
                {statusTarget.isActive ? "Ya, Nonaktifkan" : "Ya, Aktifkan"}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !saving && setDeleteTarget(null)}
        title="Hapus Template"
        width="max-w-md"
        closeDisabled={saving}
      >
        {deleteTarget && (
          <div className="space-y-5">
            <p className="text-sm leading-6 text-slate-600">
              Hapus template{" "}
              <strong className="text-slate-800">{deleteTarget.name}</strong>?
              Penugasan manual yang sudah dibuat tidak terpengaruh.
            </p>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button
                variant="secondary"
                onClick={() => setDeleteTarget(null)}
                disabled={saving}
              >
                Batal
              </Button>
              <Button
                variant="danger"
                onClick={() => void handleDelete()}
                loading={saving}
              >
                Ya, Hapus
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
