"use client";

import { useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useApp } from "@/components/AppShell";
import { TaskDonutChart, WaveBar, WeekBars } from "@/components/charts";
import { Icon } from "@/components/icons";
import {
  EmptyState,
  ErrorBanner,
  Skeleton,
  useToast,
} from "@/components/ui";
import {
  fetchCourses,
  fetchGoals,
  fetchGrades,
  fetchNotes,
  fetchSchedules,
  fetchStudyLogs,
  fetchTasks,
} from "@/lib/data";
import { semesterGpa } from "@/lib/gpa";
import {
  dueLabel,
  formatDate,
  formatHours,
  formatScore,
  formatTime,
  formatTimeRange,
  isOverdue,
  startOfWeek,
  toDateInputValue,
} from "@/lib/format";
import { translateError } from "@/lib/errors";
import { useMountLoad } from "@/lib/use-mount-load";
import {
  DAY_NAMES,
  SCHEDULE_TYPE_LABEL,
  type Course,
  type Goal,
  type Grade,
  type Note,
  type Schedule,
  type StudyLog,
  type Task,
} from "@/lib/types";

/** Status jadwal hari ini berdasarkan jam sekarang. */
function scheduleStatus(
  s: Schedule,
  now: Date,
  isNext: boolean,
): { label: string; gold: boolean } {
  const [sh, sm] = s.start_time.split(":").map(Number);
  const [eh, em] = s.end_time.split(":").map(Number);
  const start = new Date(now);
  start.setHours(sh, sm, 0, 0);
  const end = new Date(now);
  end.setHours(eh, em, 0, 0);
  const nowMs = now.getTime();
  if (nowMs > end.getTime()) return { label: "Selesai", gold: false };
  if (nowMs >= start.getTime()) return { label: "Berlangsung", gold: true };
  if (isNext) return { label: "Berikutnya", gold: true };
  if (sh < 11) return { label: "Pagi", gold: true };
  if (sh < 15) return { label: "Siang", gold: true };
  return { label: "Sore", gold: true };
}

export default function DashboardPage() {
  const { supabase, user, profile } = useApp();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [courses, setCourses] = useState<Course[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [studyLogs, setStudyLogs] = useState<StudyLog[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);

  // Memuat data. State loading/error sudah benar di awal (true/""),
  // jadi load() tidak memanggil setState secara sinkron — semua
  // pembaruan state terjadi setelah await.
  async function load() {
    try {
      const [c, s, t, g, go, sl, n] = await Promise.all([
        fetchCourses(supabase, user.id),
        fetchSchedules(supabase, user.id),
        fetchTasks(supabase, user.id),
        fetchGrades(supabase, user.id),
        fetchGoals(supabase, user.id),
        fetchStudyLogs(supabase, user.id),
        fetchNotes(supabase, user.id),
      ]);
      setCourses(c);
      setSchedules(s);
      setTasks(t);
      setGrades(g);
      setGoals(go);
      setStudyLogs(sl);
      setNotes(n);
      // Pengingat deadline kini diperiksa AppShell (semua halaman),
      // bukan lagi dari Dashboard saja.
    } catch (err) {
      setError(
        translateError(
          err,
          "Gagal memuat data. Periksa koneksi dan pastikan schema.sql sudah dijalankan di Supabase.",
        ),
      );
    } finally {
      setLoading(false);
    }
  }

  // Coba lagi setelah gagal: reset state dulu (dari event handler,
  // bukan dari effect), lalu muat ulang.
  function handleRetry() {
    setLoading(true);
    setError("");
    void load();
  }

  // Muat data sekali saat mount.
  useMountLoad(load);

  // Tanggal "hari ini" dihitung sekali saat mount agar render tetap murni.
  const today = useMemo(() => new Date(), []);
  const todayName = DAY_NAMES[(today.getDay() + 6) % 7];

  const coursesById = useMemo(
    () => new Map(courses.map((c) => [c.id, c])),
    [courses],
  );

  const activeSemester = profile.active_semester;
  const ipSemester = useMemo(
    () =>
      semesterGpa(
        grades.filter((g) => g.semester === activeSemester),
        coursesById,
      ),
    [grades, coursesById, activeSemester],
  );

  // Meta hero: matkul & SKS semester aktif.
  const semesterCourses = useMemo(
    () => courses.filter((c) => c.semester === activeSemester),
    [courses, activeSemester],
  );
  const semesterSks = useMemo(
    () => semesterCourses.reduce((sum, c) => sum + c.sks, 0),
    [semesterCourses],
  );

  // Sapaan konsep berdasarkan jam.
  const salam =
    today.getHours() < 11
      ? "Selamat pagi,"
      : today.getHours() < 15
        ? "Selamat siang,"
        : today.getHours() < 19
          ? "Selamat sore,"
          : "Selamat malam,";

  // Jadwal hari ini: kelas rutin hari ini + agenda bertanggal hari ini.
  const todaySchedules = useMemo(() => {
    const jsDay = today.getDay(); // 0 = Minggu
    const dayOfWeek = jsDay === 0 ? 7 : jsDay;
    const todayStr = toDateInputValue(today);
    return schedules
      .filter(
        (s) =>
          s.day_of_week === dayOfWeek ||
          (s.event_date !== null && s.event_date === todayStr),
      )
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
  }, [schedules, today]);

  // Kelas berikutnya (banner konsep): sisa hari ini, lalu 6 hari ke depan.
  const nextClass = useMemo(() => {
    const toMin = (t: string) => {
      const [h, m] = t.split(":").map(Number);
      return h * 60 + m;
    };
    const nowMin = today.getHours() * 60 + today.getMinutes();
    for (const s of todaySchedules) {
      if (toMin(s.end_time) > nowMin) {
        return {
          schedule: s,
          dayLabel: "Hari ini",
          ongoing: toMin(s.start_time) <= nowMin,
        };
      }
    }
    for (let k = 1; k <= 6; k++) {
      const d = new Date(today);
      d.setDate(d.getDate() + k);
      const jsDay = d.getDay();
      const dow = jsDay === 0 ? 7 : jsDay;
      const daySchedules = schedules
        .filter((s) => s.day_of_week === dow)
        .sort((a, b) => a.start_time.localeCompare(b.start_time));
      if (daySchedules.length > 0) {
        return {
          schedule: daySchedules[0],
          dayLabel: DAY_NAMES[dow - 1],
          ongoing: false,
        };
      }
    }
    return null;
  }, [todaySchedules, schedules, today]);

  // Deadline mendekat: belum selesai, jatuh tempo dalam 7 hari (termasuk terlewat).
  const upcomingDeadlines = useMemo(() => {
    const in7Days = today.getTime() + 7 * 86_400_000;
    return tasks
      .filter(
        (t) =>
          t.status !== "selesai" && new Date(t.due_date).getTime() <= in7Days,
      )
      .sort((a, b) => +new Date(a.due_date) - +new Date(b.due_date))
      .slice(0, 5);
  }, [tasks, today]);

  // Progres target minggu ini.
  const weekGoal = useMemo(
    () => goals.find((g) => g.semester === activeSemester),
    [goals, activeSemester],
  );
  const minutesThisWeek = useMemo(() => {
    const monday = startOfWeek(new Date());
    const mondayStr = toDateInputValue(monday);
    return studyLogs
      .filter((log) => log.log_date >= mondayStr)
      .reduce((sum, log) => sum + log.minutes, 0);
  }, [studyLogs]);

  // Jam belajar per hari minggu ini (Senin..Minggu) untuk week-bars konsep.
  const weekHours = useMemo(() => {
    const monday = startOfWeek(new Date());
    const hours = [0, 0, 0, 0, 0, 0, 0];
    for (const log of studyLogs) {
      const d = new Date(`${log.log_date}T12:00:00`);
      const diff = Math.floor(
        (d.getTime() - monday.getTime()) / 86_400_000,
      );
      if (diff >= 0 && diff < 7) hours[diff] += log.minutes / 60;
    }
    return hours;
  }, [studyLogs]);
  const todayIdx = (new Date().getDay() + 6) % 7;

  const taskCounts = useMemo(
    () => ({
      selesai: tasks.filter((t) => t.status === "selesai").length,
      proses: tasks.filter((t) => t.status === "proses").length,
      belum: tasks.filter((t) => t.status === "belum").length,
    }),
    [tasks],
  );

  async function markTaskDone(task: Task) {
    const { error: err } = await supabase
      .from("tasks")
      .update({ status: "selesai" })
      .eq("id", task.id);
    if (err) {
      toast(translateError(err, "Gagal memperbarui tugas."), "error");
      return;
    }
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: "selesai" } : t)),
    );
    toast("Tugas ditandai selesai.");
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-11 w-56" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <h1 className="font-serif text-2xl font-semibold tracking-tight">
          Beranda
        </h1>
        <ErrorBanner message={error} onRetry={handleRetry} />
      </div>
    );
  }

  // Cincin IPK konsep: r=40 → keliling 251,3; predikat standar Indonesia.
  const ipkPct =
    ipSemester === null ? 0 : Math.round((ipSemester / 4) * 100);
  const ipkRingOffset = 251.3 * (1 - (ipSemester ?? 0) / 4);
  const ipkPredikat =
    ipSemester === null
      ? "Belum ada nilai semester ini"
      : ipSemester >= 3.5
        ? "Predikat Sangat Memuaskan"
        : ipSemester >= 3
          ? "Predikat Memuaskan"
          : ipSemester >= 2.5
            ? "Predikat Cukup"
            : "Predikat Kurang";

  return (
    <div className="space-y-4">
      {/* Sapaan konsep: salam + nama lengkap + chip meta. */}
      <header className="m3-greet animate-rise-in">
        <p className="salam">{salam}</p>
        <h1>{profile.full_name || "Mahasiswa"}</h1>
        <div className="meta">
          <span className="m3-chip primary">
            <Icon name="cap" className="h-4 w-4" />
            Semester {activeSemester}
          </span>
          <span className="m3-chip">
            {semesterCourses.length} mata kuliah
          </span>
          <span className="m3-chip">{semesterSks} SKS ditempuh</span>
        </div>
      </header>

      {/* Banner kelas berikutnya konsep (tertiary-container). */}
      {nextClass && (
        <Link
          href="/jadwal"
          aria-label="Kelas berikutnya, lihat jadwal"
          className="m3-next-banner animate-rise-in anim-delay-1 pressable ripple"
        >
          <span className="m3-nb-ic">
            <Icon name="clock" className="h-6 w-6" />
          </span>
          <span className="m3-nb-txt">
            <span className="m3-nb-label">
              {nextClass.ongoing
                ? "Kelas sedang berlangsung"
                : "Kelas berikutnya"}
            </span>
            <span className="m3-nb-main">
              {nextClass.schedule.course_id
                ? coursesById.get(nextClass.schedule.course_id)?.name ??
                  nextClass.schedule.title
                : nextClass.schedule.title}
              {` • ${SCHEDULE_TYPE_LABEL[nextClass.schedule.type]}`}
            </span>
            <span className="m3-nb-sub">
              {`${nextClass.dayLabel} • ${formatTimeRange(nextClass.schedule.start_time, nextClass.schedule.end_time)}${nextClass.schedule.room ? ` • ${nextClass.schedule.room}` : ""}`}
            </span>
          </span>
          <Icon name="chevronRight" className="h-6 w-6 shrink-0" />
        </Link>
      )}

      {/* Aksi cepat */}
      <div className="animate-rise-in anim-delay-2 flex flex-wrap gap-2">
        <Link
          href="/tugas?baru=1"
          className="inline-flex h-[42px] items-center gap-2 rounded-full bg-blue-600 px-5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition-colors hover:bg-blue-700"
        >
          <Icon name="plus" className="h-4 w-4" /> Tambah tugas
        </Link>
        <Link
          href="/catatan?baru=1"
          className="inline-flex h-[42px] items-center gap-2 rounded-full bg-blue-100 px-5 text-sm font-semibold text-blue-800 transition-colors hover:bg-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25"
        >
          <Icon name="plus" className="h-4 w-4" /> Tambah catatan
        </Link>
        <Link
          href="/target?catat=1"
          className="inline-flex h-[42px] items-center gap-2 rounded-full bg-blue-100 px-5 text-sm font-semibold text-blue-800 transition-colors hover:bg-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25"
        >
          <Icon name="clock" className="h-4 w-4" /> Catat jam belajar
        </Link>
      </div>

      {/* Grid beranda konsep: IPK 7 + Target 5 / Jadwal 7 + Tugas 5 /
          Catatan 12 / Progres 12. grid-cols-1 + min-w-0 mencegah kolom
          implisit `auto` melebar mengikuti min-content di layar sempit. */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
      {/* Hero IPK — kartu primary-container ala konsep (biru muda, teks
          biru gelap, cincin progres di kanan, lingkaran dekoratif). */}
      <section
        aria-label="IPK semester ini"
        className="animate-rise-in anim-delay-1 relative min-w-0 overflow-hidden rounded-[32px] md:col-span-7 bg-blue-50 p-6 text-blue-800 shadow-sm ring-1 ring-black/5 dark:bg-[#1d497c] dark:text-[#cfe4fc] dark:ring-white/10"
      >
        <div
          aria-hidden="true"
          className="absolute -top-14 -right-14 h-[190px] w-[190px] rounded-full bg-blue-800/10 dark:bg-white/10"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-[84px] right-9 h-[150px] w-[150px] rounded-full bg-blue-800/5 dark:bg-white/5"
        />
        <div className="relative z-[1] flex items-center gap-5">
          <div className="min-w-0">
            <p className="text-[11.5px] font-bold tracking-[2.4px] uppercase opacity-70">
              IPK Semester Ini
            </p>
            <p className="mt-2.5 flex items-baseline gap-2.5">
              <span className="text-[clamp(3rem,9vw,3.9rem)] leading-none font-extrabold tracking-[-1px] tabular-nums">
                {ipSemester === null ? "—" : formatScore(ipSemester)}
              </span>
              <span className="text-[15px] opacity-70">dari 4,00</span>
            </p>
            <p className="mt-2 text-[13.5px] opacity-85">{ipkPredikat}</p>
          </div>
          <span className="relative ml-auto h-24 w-24 shrink-0">
            <svg
              width="96"
              height="96"
              viewBox="0 0 96 96"
              className="-rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="48"
                cy="48"
                r="40"
                fill="none"
                strokeWidth="9"
                className="stroke-blue-800/15 dark:stroke-white/20"
              />
              <circle
                cx="48"
                cy="48"
                r="40"
                fill="none"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray="251.3"
                strokeDashoffset={ipkRingOffset}
                className="stroke-current transition-[stroke-dashoffset] duration-1000 ease-out"
              />
            </svg>
            <span className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <b className="text-[15px] leading-tight font-extrabold tabular-nums">
                {ipkPct}%
              </b>
              <span className="text-[10px] font-semibold opacity-70">
                dari 4,00
              </span>
            </span>
          </span>
        </div>
        <div className="mt-[18px]">
          <Link
            href="/nilai"
            className="inline-flex h-[42px] items-center gap-1.5 rounded-full bg-blue-100 px-5 text-[15px] font-semibold text-blue-800 transition-colors hover:bg-blue-200 dark:bg-white/15 dark:text-[#cfe4fc] dark:hover:bg-white/25"
          >
            Lihat rincian nilai
            <Icon name="chevronRight" className="h-4 w-4" />
          </Link>
        </div>
      </section>


        {/* Target minggu ini — wavebar + week-bars konsep. */}
        <section
          aria-label="Target belajar minggu ini"
          className="m3-card animate-rise-in anim-delay-2 min-w-0 md:col-span-5"
        >
          <div className="m3-card-head">
            <span className="m3-head-ic">
              <Icon name="target" className="h-5 w-5" />
            </span>
            <h3>Target belajar minggu ini</h3>
            <Link href="/target" className="m3-link-arrow">
              Statistik
              <Icon name="chevronRight" className="h-4 w-4" />
            </Link>
          </div>
          {weekGoal ? (
            <div>
              <p className="m3-target-big">
                <b>{formatHours(minutesThisWeek)}</b>
                <span>
                  dari {weekGoal.target_hours_per_week.toLocaleString("id-ID")}{" "}
                  jam
                </span>
              </p>
              <p className="text-[15px] text-zinc-500 dark:text-zinc-400">
                {minutesThisWeek >= weekGoal.target_hours_per_week * 60
                  ? "Target minggu ini tercapai."
                  : `Kurang ${formatHours(Math.max(0, weekGoal.target_hours_per_week * 60 - minutesThisWeek))} lagi untuk mencapai target.`}
              </p>
              <WaveBar
                pct={
                  weekGoal.target_hours_per_week > 0
                    ? (minutesThisWeek /
                        (weekGoal.target_hours_per_week * 60)) *
                      100
                    : 0
                }
              />
              <WeekBars hours={weekHours} todayIdx={todayIdx} />
            </div>
          ) : (
            <EmptyState
              icon={<Icon name="target" className="h-6 w-6" />}
              title="Belum ada target minggu ini"
              message={`Tentukan target jam belajarmu untuk Semester ${activeSemester} agar progresmu tercatat.`}
              action={
                <Link
                  href="/target"
                  className="inline-flex h-[42px] items-center rounded-full bg-blue-600 px-5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition-colors hover:bg-blue-700"
                >
                  Atur target
                </Link>
              }
            />
          )}
        </section>

        {/* Jadwal hari ini — class-row konsep. */}
        <section
          aria-label={`Jadwal hari ini, ${todayName}`}
          className="m3-card animate-rise-in anim-delay-3 min-w-0 md:col-span-7"
        >
          <div className="m3-card-head">
            <span className="m3-head-ic">
              <Icon name="calendar" className="h-5 w-5" />
            </span>
            <h3>Jadwal hari ini</h3>
            <Link href="/jadwal" className="m3-link-arrow">
              Semua
              <Icon name="chevronRight" className="h-4 w-4" />
            </Link>
          </div>
          {todaySchedules.length === 0 ? (
            <EmptyState
              icon={<Icon name="calendar" className="h-6 w-6" />}
              title="Tidak ada jadwal hari ini"
              message={`Tidak ada kuliah atau agenda pada hari ${todayName}. Nikmati waktu luangmu — atau pakai untuk mengejar tugas.`}
            />
          ) : (
            <div>
              {todaySchedules.map((s) => {
                const course = s.course_id
                  ? coursesById.get(s.course_id)
                  : undefined;
                const status = scheduleStatus(s, today, false);
                const ongoing = status.label === "Berlangsung";
                const done = status.label === "Selesai";
                return (
                  <div
                    key={s.id}
                    className={`m3-class-row ripple${done ? " opacity-60" : ""}`}
                  >
                    <span className="m3-class-time">
                      <b>{formatTime(s.start_time)}</b>
                      <span>{formatTime(s.end_time)}</span>
                    </span>
                    <span
                      className="m3-class-rail"
                      style={{ backgroundColor: course?.color ?? "#1E66B8" }}
                      aria-hidden="true"
                    />
                    <span className="m3-class-info">
                      <b>{s.title}</b>
                      <span>
                        {[
                          s.room || null,
                          course ? `${course.sks} SKS` : null,
                        ]
                          .filter(Boolean)
                          .join(" • ") || "Tanpa mata kuliah"}
                      </span>
                    </span>
                    {ongoing ? (
                      <span className="m3-chip tertiary self-center">
                        Berlangsung
                      </span>
                    ) : (
                      <span
                        className={`m3-chip self-center${
                          s.type === "uts" || s.type === "uas"
                            ? " error"
                            : s.type === "agenda"
                              ? " tertiary"
                              : ""
                        }`}
                      >
                        {SCHEDULE_TYPE_LABEL[s.type]}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Tugas mendesak — task-row konsep. */}
        <section
          aria-label="Tugas mendesak"
          className="m3-card animate-rise-in anim-delay-4 min-w-0 md:col-span-5"
        >
          <div className="m3-card-head">
            <span className="m3-head-ic">
              <Icon name="tasks" className="h-5 w-5" />
            </span>
            <h3>Tugas mendesak</h3>
            <Link href="/tugas" className="m3-link-arrow">
              Semua
              <Icon name="chevronRight" className="h-4 w-4" />
            </Link>
          </div>
          {upcomingDeadlines.length === 0 ? (
            <EmptyState
              icon={<Icon name="tasks" className="h-6 w-6" />}
              title="Tidak ada deadline minggu ini"
              message="Semua tugas sudah selesai atau deadline-nya masih jauh. Kerja bagus."
            />
          ) : (
            <div>
              {upcomingDeadlines.map((t) => {
                const overdue = isOverdue(t.due_date);
                const course = t.course_id
                  ? coursesById.get(t.course_id)
                  : undefined;
                return (
                  <div key={t.id} className="m3-task-row">
                    <button
                      type="button"
                      onClick={() => markTaskDone(t)}
                      aria-label={`Tandai selesai: ${t.title}`}
                      title="Tandai selesai"
                      className="m3-cbx"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="m4.5 12.6 5 5L19.5 6.8" />
                      </svg>
                    </button>
                    <span className="min-w-0 flex-1">
                      <Link
                        href={`/tugas?fokus=${t.id}`}
                        className="m3-task-title"
                      >
                        {t.title}
                      </Link>
                      <span className="m3-task-meta">
                        {course && (
                          <span className="m3-chip">
                            <span
                              className="m3-dot-sep"
                              style={{ backgroundColor: course.color }}
                            />
                            {course.name}
                          </span>
                        )}
                        <span className={`m3-chip${overdue ? " error" : ""}`}>
                          <Icon name="clock" className="h-4 w-4" />
                          {dueLabel(t.due_date)}
                        </span>
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Catatan terbaru — note-card konsep. */}
        <section
          aria-label="Catatan terbaru"
          className="m3-card animate-rise-in anim-delay-5 min-w-0 md:col-span-12"
        >
          <div className="m3-card-head">
            <span className="m3-head-ic">
              <Icon name="notes" className="h-5 w-5" />
            </span>
            <h3>Catatan terbaru</h3>
            <Link href="/catatan" className="m3-link-arrow">
              Semua
              <Icon name="chevronRight" className="h-4 w-4" />
            </Link>
          </div>
          {notes.length === 0 ? (
            <EmptyState
              icon={<Icon name="notes" className="h-6 w-6" />}
              title="Belum ada catatan"
              message="Tulis ringkasan materi kuliah agar bisa dibaca cepat dari beranda."
              action={
                <Link
                  href="/catatan?baru=1"
                  className="inline-flex h-[42px] items-center rounded-full bg-blue-600 px-5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition-colors hover:bg-blue-700"
                >
                  Tambah catatan
                </Link>
              }
            />
          ) : (
            <div className="m3-notes-grid">
              {notes.slice(0, 3).map((n) => {
                const course = n.course_id
                  ? coursesById.get(n.course_id)
                  : undefined;
                const excerpt = n.content.replace(/\s+/g, " ").trim();
                return (
                  <Link
                    key={n.id}
                    href={`/catatan?buka=${n.id}`}
                    className="m3-note-card"
                    style={
                      {
                        "--nc": course?.color ?? "#1E66B8",
                      } as CSSProperties
                    }
                  >
                    <span className="nt">{n.title}</span>
                    {excerpt && <span className="nb">{excerpt}</span>}
                    <span className="nf">
                      {course && (
                        <span
                          className="m3-dot-sep"
                          style={{ backgroundColor: course.color }}
                        />
                      )}
                      {course ? course.name : "Tanpa mata kuliah"}
                      {` • Diperbarui ${formatDate(n.updated_at)}`}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Progres tugas — donat + legenda. */}
        <section
          aria-label="Progres tugas"
          className="m3-card animate-rise-in anim-delay-6 min-w-0 md:col-span-12"
        >
          <div className="m3-card-head">
            <span className="m3-head-ic">
              <Icon name="chart" className="h-5 w-5" />
            </span>
            <h3>Progres tugas</h3>
            <span className="text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
              {taskCounts.selesai} dari {tasks.length} selesai
            </span>
          </div>
          {tasks.length === 0 ? (
            <EmptyState
              icon={<Icon name="tasks" className="h-6 w-6" />}
              title="Belum ada tugas"
              message="Tambahkan tugas pertamamu agar progresnya bisa dipantau di sini."
              action={
                <Link
                  href="/tugas?baru=1"
                  className="inline-flex h-[42px] items-center rounded-full bg-blue-600 px-5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition-colors hover:bg-blue-700"
                >
                  Tambah tugas
                </Link>
              }
            />
          ) : (
            <TaskDonutChart
              data={[
                { status: "selesai", count: taskCounts.selesai },
                { status: "proses", count: taskCounts.proses },
                { status: "belum", count: taskCounts.belum },
              ]}
            />
          )}
        </section>
      </div>
    </div>
  );
}
