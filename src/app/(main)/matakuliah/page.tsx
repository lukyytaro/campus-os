"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useApp } from "@/components/AppShell";
import { Icon } from "@/components/icons";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  Field,
  Input,
  Modal,
  Select,
  Skeleton,
  useToast,
} from "@/components/ui";
import { fetchCourses } from "@/lib/data";
import { translateError } from "@/lib/errors";
import {
  COURSE_COLORS,
  COURSE_COLOR_NAMES,
  type Course,
} from "@/lib/types";
import { useMountLoad } from "@/lib/use-mount-load";

interface FormState {
  name: string;
  code: string;
  lecturer: string;
  semester: number;
  sks: number;
  color: string;
}

const EMPTY_FORM: FormState = {
  name: "",
  code: "",
  lecturer: "",
  semester: 1,
  sks: 3,
  color: COURSE_COLORS[0],
};

export default function MataKuliahPage() {
  const { supabase, user, profile } = useApp();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [courses, setCourses] = useState<Course[]>([]);

  // Filter semester
  const [semesterFilter, setSemesterFilter] = useState<string>("semua");

  // Form tambah/ubah
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // Hapus
  const [deleting, setDeleting] = useState<Course | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  async function load() {
    try {
      const c = await fetchCourses(supabase, user.id);
      setCourses(c);
    } catch (err) {
      setError(
        translateError(
          err,
          "Gagal memuat mata kuliah. Periksa koneksi dan pastikan schema.sql sudah dijalankan di Supabase.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  function handleRetry() {
    setLoading(true);
    setError("");
    void load();
  }

  useMountLoad(load);

  // Daftar semester yang ada di data, urut naik.
  const semesters = useMemo(() => {
    const set = new Set(courses.map((c) => c.semester));
    return [...set].sort((a, b) => a - b);
  }, [courses]);

  const filtered = useMemo(() => {
    if (semesterFilter === "semua") return courses;
    return courses.filter((c) => c.semester === Number(semesterFilter));
  }, [courses, semesterFilter]);

  // Kelompokkan per semester untuk tampilan.
  const grouped = useMemo(() => {
    const map = new Map<number, Course[]>();
    for (const c of filtered) {
      const list = map.get(c.semester) ?? [];
      list.push(c);
      map.set(c.semester, list);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [filtered]);

  const totalSks = useMemo(
    () => filtered.reduce((sum, c) => sum + c.sks, 0),
    [filtered],
  );

  function openAdd() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, semester: profile.active_semester });
    setFormError("");
    setFormOpen(true);
  }

  function openEdit(course: Course) {
    setEditing(course);
    setForm({
      name: course.name,
      code: course.code,
      lecturer: course.lecturer,
      semester: course.semester,
      sks: course.sks,
      color: course.color,
    });
    setFormError("");
    setFormOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!form.name.trim()) {
      setFormError("Nama mata kuliah wajib diisi.");
      return;
    }
    if (form.sks < 1 || form.sks > 6) {
      setFormError("SKS harus antara 1 dan 6.");
      return;
    }
    if (form.semester < 1 || form.semester > 14) {
      setFormError("Semester harus antara 1 dan 14.");
      return;
    }
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      code: form.code.trim(),
      lecturer: form.lecturer.trim(),
      semester: form.semester,
      sks: form.sks,
      color: form.color,
    };
    if (editing) {
      const { data, error } = await supabase
        .from("courses")
        .update(payload)
        .eq("id", editing.id)
        .select("*")
        .single();
      setSaving(false);
      if (error || !data) {
        setFormError(translateError(error, "Gagal menyimpan mata kuliah."));
        return;
      }
      setCourses((prev) =>
        prev.map((c) => (c.id === editing.id ? (data as Course) : c)),
      );
      toast("Mata kuliah diperbarui.");
    } else {
      const { data, error } = await supabase
        .from("courses")
        .insert({ ...payload, user_id: user.id })
        .select("*")
        .single();
      setSaving(false);
      if (error || !data) {
        setFormError(translateError(error, "Gagal menambah mata kuliah."));
        return;
      }
      setCourses((prev) =>
        [...prev, data as Course].sort(
          (a, b) => a.semester - b.semester || a.name.localeCompare(b.name),
        ),
      );
      toast("Mata kuliah ditambahkan.");
    }
    setFormOpen(false);
    setEditing(null);
  }

  async function handleDelete() {
    if (!deleting) return;
    setDeleteLoading(true);
    const { error } = await supabase
      .from("courses")
      .delete()
      .eq("id", deleting.id);
    setDeleteLoading(false);
    if (error) {
      toast(translateError(error, "Gagal menghapus mata kuliah."), "error");
      return;
    }
    setCourses((prev) => prev.filter((c) => c.id !== deleting.id));
    setDeleting(null);
    toast("Mata kuliah dihapus.");
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <h1 className="font-serif text-2xl font-semibold tracking-tight">
          Mata Kuliah
        </h1>
        <ErrorBanner message={error} onRetry={handleRetry} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="animate-rise-in flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight">
            Mata Kuliah
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {courses.length === 0
              ? "Belum ada mata kuliah tersimpan."
              : `${courses.length} mata kuliah · ${totalSks} SKS total`}
          </p>
        </div>
        <Button onClick={openAdd}>
          <Icon name="plus" className="h-4 w-4" /> Tambah mata kuliah
        </Button>
      </header>

      {/* Filter semester */}
      {courses.length > 0 && (
        <div className="animate-rise-in anim-delay-1 flex flex-wrap items-center gap-2">
          <label
            htmlFor="semester-filter"
            className="text-sm font-medium text-zinc-600 dark:text-zinc-300"
          >
            Semester:
          </label>
          <Select
            id="semester-filter"
            value={semesterFilter}
            onChange={(e) => setSemesterFilter(e.target.value)}
            className="w-auto"
          >
            <option value="semua">Semua semester</option>
            {semesters.map((s) => (
              <option key={s} value={s}>
                Semester {s}
              </option>
            ))}
          </Select>
        </div>
      )}

      {courses.length === 0 ? (
        <div className="animate-rise-in anim-delay-1 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <EmptyState
            icon={<Icon name="book" className="h-6 w-6" />}
            title="Belum ada mata kuliah"
            message="Tambahkan mata kuliah yang kamu ambil agar jadwal, tugas, dan nilai bisa terhubung ke mata kuliahnya."
            action={
              <Button onClick={openAdd}>
                <Icon name="plus" className="h-4 w-4" /> Tambah mata kuliah
              </Button>
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="animate-rise-in anim-delay-1 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <EmptyState
            icon={<Icon name="book" className="h-6 w-6" />}
            title="Tidak ada mata kuliah di semester ini"
            message="Coba pilih semester lain atau tambah mata kuliah baru."
          />
        </div>
      ) : (
        grouped.map(([semester, list], gi) => (
          <section
            key={semester}
            aria-label={`Semester ${semester}`}
            className="animate-rise-in min-w-0"
            style={{ animationDelay: `${(gi + 1) * 60}ms` }}
          >
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-serif text-xl font-semibold text-zinc-900 dark:text-zinc-50">
                Semester {semester}
                {semester === profile.active_semester && (
                  <span className="ml-2 rounded-md bg-gold-100 px-2 py-0.5 align-middle text-[11px] font-bold tracking-wide text-gold-600 uppercase dark:bg-gold-500/15 dark:text-gold-400">
                    Aktif
                  </span>
                )}
              </h2>
              <span className="text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
                {list.length} matkul ·{" "}
                {list.reduce((s, c) => s + c.sks, 0)} SKS
              </span>
            </div>
            <ul className="mt-2.5 space-y-2.5">
              {list.map((course) => (
                <li
                  key={course.id}
                  className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg font-bold text-white"
                    style={{ backgroundColor: course.color }}
                  >
                    {course.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold text-zinc-900 dark:text-zinc-50">
                      {course.name}
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] text-zinc-500 dark:text-zinc-400">
                      {[
                        course.code || null,
                        course.lecturer || null,
                        `${course.sks} SKS`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(course)}
                      aria-label={`Ubah ${course.name}`}
                      title="Ubah"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                    >
                      <Icon name="pencil" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(course)}
                      aria-label={`Hapus ${course.name}`}
                      title="Hapus"
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-zinc-400 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                    >
                      <Icon name="trash" className="h-4 w-4" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {/* Modal tambah/ubah */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Ubah mata kuliah" : "Tambah mata kuliah"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Field label="Nama mata kuliah" required>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="cth. Akuntansi Dasar"
              autoFocus
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Kode">
              <Input
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="cth. AKT101"
              />
            </Field>
            <Field label="SKS" required>
              <Input
                type="number"
                min={1}
                max={6}
                value={form.sks}
                onChange={(e) =>
                  setForm({ ...form, sks: Number(e.target.value) })
                }
              />
            </Field>
          </div>
          <Field label="Dosen pengampu">
            <Input
              value={form.lecturer}
              onChange={(e) => setForm({ ...form, lecturer: e.target.value })}
              placeholder="Nama dosen"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Semester" required>
              <Input
                type="number"
                min={1}
                max={14}
                value={form.semester}
                onChange={(e) =>
                  setForm({ ...form, semester: Number(e.target.value) })
                }
              />
            </Field>
            <Field label="Warna">
              <div
                className="flex items-center gap-2 pt-2"
                role="radiogroup"
                aria-label="Warna mata kuliah"
              >
                {COURSE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={form.color === c}
                    aria-label={COURSE_COLOR_NAMES[c] ?? c}
                    title={COURSE_COLOR_NAMES[c] ?? c}
                    onClick={() => setForm({ ...form, color: c })}
                    className={`h-8 w-8 rounded-full transition-transform ${
                      form.color === c
                        ? "scale-110 ring-2 ring-zinc-900 ring-offset-2 dark:ring-zinc-100"
                        : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </Field>
          </div>
          {formError && (
            <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">
              {formError}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setFormOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Menyimpan…" : editing ? "Simpan perubahan" : "Tambah"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Konfirmasi hapus */}
      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Hapus mata kuliah?"
        message={
          deleting
            ? `"${deleting.name}" akan dihapus. Jadwal, tugas, dan nilai yang terhubung ke mata kuliah ini akan kehilangan kaitannya.`
            : ""
        }
        confirmLabel="Hapus"
        onConfirm={handleDelete}
        loading={deleteLoading}
      />
    </div>
  );
}
