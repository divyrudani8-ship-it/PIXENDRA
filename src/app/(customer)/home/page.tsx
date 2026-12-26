"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Images, QrCode, ScanFace, Upload } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CustomerShareUploadModal } from "@/components/CustomerShareUploadModal";
import type { GalleryPhotoItem } from "@/components/PhotoGalleryGrid";

export default function CustomerHomePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState<Array<{ id: string; name: string; group_type: string; member_count: number; photo_count: number }>>([]);
  const [events, setEvents] = useState<Array<{ id: string; title: string; event_date: string; location: string | null; photo_count: number; studio_name: string | null }>>([]);
  const [matches, setMatches] = useState<GalleryPhotoItem[]>([]);
  const [faceProfiles, setFaceProfiles] = useState<Array<{ id: string; profile_name: string; selfieUrl: string | null }>>([]);
  const [showJoinInput, setShowJoinInput] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [joinMsg, setJoinMsg] = useState<string | null>(null);

  const loadHome = useCallback(() => {
    Promise.all([
      fetch("/api/ai/face-profiles").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/groups").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/events").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/photos?scope=matches&sort=newest").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([fp, gr, ev, ph]) => {
        setFaceProfiles(fp?.profiles || []);
        setGroups((gr?.myGroups || []).slice(0, 4));
        setEvents((ev?.events || []).slice(0, 4));
        setMatches((ph?.photos || []).slice(0, 6));
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  const handleQuickJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setJoinMsg(null);
    const res = await fetch("/api/groups/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inviteCode: joinCode.trim() }),
    });
    const d = await res.json();
    if (!res.ok) {
      setJoinMsg(d.error || "Could not join with that code");
      return;
    }
    if (d.status === "joined" || d.status === "already_member") {
      router.push(`/groups/${d.groupId}`);
      return;
    }
    setJoinMsg(`Access request submitted for "${d.groupName}".`);
    setJoinCode("");
  };

  const hasEnrolledFace = !loading && faceProfiles.length > 0;

  return (
    <AppShell
      mode="customer"
      title="Welcome to PIXSENDRA"
      subtitle="Your private event circles and matched moments."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowUploadModal(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Upload className="h-4 w-4 shrink-0" /> Upload &amp; Share
          </button>
          <button
            type="button"
            onClick={() => setShowJoinInput((prev) => !prev)}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <QrCode className="h-4 w-4 shrink-0 text-blue-600" /> Join Code
          </button>
          <Link
            href={hasEnrolledFace ? "/my-photos" : "/selfie-search"}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-zinc-800"
          >
            {hasEnrolledFace ? (
              <>
                <Images className="h-4 w-4 shrink-0" /> My Photos
              </>
            ) : (
              <>
                <ScanFace className="h-4 w-4 shrink-0" /> Face Scan &amp; Search
              </>
            )}
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {/* First sign-in only: Prompt user to scan their face before hiding onboarding */}
        {!loading && faceProfiles.length === 0 && (
          <div className="flex flex-col justify-between gap-4 rounded-3xl border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-6 dark:border-blue-900 dark:from-blue-950/50 dark:to-indigo-950/40 sm:flex-row sm:items-center">
            <div>
              <span className="rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                STEP 1 • FACE SCAN REQUIRED
              </span>
              <h2 className="mt-2 text-lg font-bold">Scan &amp; Analyze Your Face First</h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-zinc-300">
                Complete a quick camera scan or selfie upload so our AI can automatically find every event photo you appear in.
              </p>
            </div>
            <Link
              href="/selfie-search?onboarding=1"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600"
            >
              <ScanFace className="h-4 w-4" /> Start Face Scan Now
            </Link>
          </div>
        )}

        {/* Quick Join by Invite Code: shown on first sign-in or when toggled via Join Code button */}
        {(showJoinInput || (!loading && faceProfiles.length === 0)) && (
          <form onSubmit={handleQuickJoin} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:flex-row sm:items-center">
            <div className="flex shrink-0 items-center gap-2 text-xs font-bold">
              <QrCode className="h-4 w-4 shrink-0 text-blue-600" /> Have an Invite Code?
            </div>
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder="Paste group or QR invite code..."
              className="h-9 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs dark:border-zinc-700 dark:bg-zinc-800"
            />
            <button
              type="submit"
              className="h-9 shrink-0 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600"
            >
              Join Circle
            </button>
            {joinMsg && <span className="text-xs text-blue-600">{joinMsg}</span>}
          </form>
        )}

        {/* Show matched photos only when actual matches exist */}
        {!loading && matches.length > 0 && (
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold">Recent Photo Matches</h2>
              <Link href="/my-photos" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline">
                View Personal Gallery <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {matches.map((m) => (
                <Link key={m.id} href="/my-photos" className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
                  <img src={m.thumbnailUrl} alt={m.originalFilename} className="aspect-square w-full object-cover transition group-hover:scale-105" />
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Minimal Core View: Groups & Events */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-base font-bold">Recently Joined Groups</h2>
              <Link href="/groups" className="shrink-0 text-xs font-semibold text-blue-600 hover:underline">Manage Groups</Link>
            </div>
            <div className="space-y-3">
              {groups.map((g) => (
                <Link
                  key={g.id}
                  href={`/groups/${g.id}`}
                  className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 px-4 py-3 hover:bg-slate-50 dark:border-zinc-800 dark:hover:bg-zinc-800/60"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{g.name}</p>
                    <p className="mt-0.5 text-xs capitalize text-slate-500">{g.group_type} • <span className="tabular-nums">{g.member_count}</span> members</p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium tabular-nums dark:bg-zinc-800">
                    {g.photo_count} photos
                  </span>
                </Link>
              ))}
              {!loading && groups.length === 0 && <p className="text-xs text-slate-500">No groups joined yet.</p>}
            </div>
          </section>

          <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-base font-bold">Recent Events</h2>
            </div>
            <div className="space-y-3">
              {events.map((e) => (
                <Link
                  key={e.id}
                  href={`/events/${e.id}`}
                  className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 px-4 py-3 hover:bg-slate-50 dark:border-zinc-800 dark:hover:bg-zinc-800/60"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{e.title}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      <span className="tabular-nums">{e.event_date?.slice(0, 10)}</span> {e.studio_name ? `• ${e.studio_name}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    {e.photo_count} photos
                  </span>
                </Link>
              ))}
              {!loading && events.length === 0 && <p className="text-xs text-slate-500">No recent events available.</p>}
            </div>
          </section>
        </div>
      </div>

      <CustomerShareUploadModal
        open={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        onSuccess={() => loadHome()}
      />
    </AppShell>
  );
}
