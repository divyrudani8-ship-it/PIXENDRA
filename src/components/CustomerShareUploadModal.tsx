"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, Plus, QrCode, Share2, Sparkles, Upload, X } from "lucide-react";

interface GroupSummary {
  id: string;
  name: string;
  group_type: string;
  invite_code: string;
}

interface CustomerShareUploadModalProps {
  open: boolean;
  onClose: () => void;
  defaultGroupId?: string | null;
  onSuccess?: (groupId: string) => void;
}

export function CustomerShareUploadModal({
  open,
  onClose,
  defaultGroupId = null,
  onSuccess,
}: CustomerShareUploadModalProps) {
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string>(defaultGroupId || "");
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupType, setNewGroupType] = useState<"private" | "personal" | "public">("private");

  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    groupId: string;
    groupName: string;
    uploadedCount: number;
    duplicateCount: number;
    joinUrl: string;
    qrDataUrl: string;
    inviteCode: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const loadGroups = useCallback(async () => {
    const res = await fetch("/api/groups");
    if (!res.ok) return;
    const data = await res.json();
    const list: GroupSummary[] = data.myGroups || [];
    setGroups(list);
    if (defaultGroupId) {
      setSelectedGroupId(defaultGroupId);
    } else if (list.length > 0 && !selectedGroupId) {
      setSelectedGroupId(list[0].id);
    } else if (list.length === 0) {
      setCreatingGroup(true);
    }
  }, [defaultGroupId, selectedGroupId]);

  useEffect(() => {
    if (open) {
      setError(null);
      setResult(null);
      setFiles([]);
      if (defaultGroupId) setSelectedGroupId(defaultGroupId);
      void loadGroups();
    }
  }, [open, defaultGroupId, loadGroups]);

  if (!open) return null;

  const handleFilesSelected = (incoming: FileList | null) => {
    if (!incoming) return;
    const arr = Array.from(incoming).slice(0, 50);
    setFiles((prev) => [...prev, ...arr].slice(0, 50));
    setError(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    handleFilesSelected(e.dataTransfer.files);
  };

  const handleUploadAndShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length === 0) {
      setError("Select at least one photo or video to upload.");
      return;
    }

    setUploading(true);
    setError(null);
    try {
      let targetGroupId = selectedGroupId;

      if (creatingGroup || !targetGroupId) {
        if (!newGroupName.trim() || newGroupName.trim().length < 2) {
          setError("Enter a group name (at least 2 characters) to share these photos.");
          setUploading(false);
          return;
        }
        const grpRes = await fetch("/api/groups", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: newGroupName.trim(),
            groupType: newGroupType,
            requireApproval: newGroupType === "private",
          }),
        });
        const grpData = await grpRes.json();
        if (!grpRes.ok) {
          setError(grpData.error || "Could not create sharing group.");
          setUploading(false);
          return;
        }
        targetGroupId = grpData.group.id;
      }

      const form = new FormData();
      form.append("groupId", targetGroupId);
      files.forEach((f) => form.append("files", f));

      const upRes = await fetch("/api/photos/upload", { method: "POST", body: form });
      const upData = await upRes.json();
      if (!upRes.ok) {
        setError(upData.error || "Upload failed");
        setUploading(false);
        return;
      }

      // Fetch share link & QR for this group
      const shareRes = await fetch(`/api/groups/${targetGroupId}`);
      const shareData = shareRes.ok ? await shareRes.json() : null;

      setResult({
        groupId: targetGroupId,
        groupName: shareData?.group?.name || newGroupName.trim() || "Your Group",
        uploadedCount: upData.uploadedCount ?? 0,
        duplicateCount: upData.duplicateCount ?? 0,
        joinUrl: shareData?.joinUrl || `${window.location.origin}/groups/${targetGroupId}`,
        qrDataUrl: shareData?.qrDataUrl || "",
        inviteCode: shareData?.group?.invite_code || "",
      });

      setFiles([]);
      setCreatingGroup(false);
      setNewGroupName("");
      await loadGroups();
      onSuccess?.(targetGroupId);
    } catch {
      setError("Network error while uploading photos.");
    } finally {
      setUploading(false);
    }
  };

  const handleNativeShare = async (url: string, title: string) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Photos in ${title} on PIXSENDRA`,
          text: `View & download shared photos in "${title}" on PIXSENDRA`,
          url,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Upload &amp; Share Photos</h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Share photos in a circle — AI automatically matches friends&apos; faces.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-zinc-800"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {result ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
              <p className="flex items-center gap-1.5 text-sm font-bold">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                Shared {result.uploadedCount} photo(s) in {result.groupName}!
              </p>
              <p className="mt-1">
                Group members have been notified, and AI face matching is automatically tagging people in the background.
                {result.duplicateCount > 0 ? ` (${result.duplicateCount} duplicate(s) skipped.)` : ""}
              </p>
            </div>

            <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200 p-4 dark:border-zinc-800 sm:flex-row">
              {result.qrDataUrl && (
                <img src={result.qrDataUrl} alt="Group QR Code" className="h-24 w-24 shrink-0 rounded-xl border bg-white p-1" />
              )}
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-xs font-bold">Share with Friends</p>
                {result.inviteCode && (
                  <p className="text-xs text-slate-500">
                    Invite Code: <span className="font-mono font-bold text-slate-900 dark:text-white">{result.inviteCode}</span>
                  </p>
                )}
                <p className="truncate rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600 dark:bg-zinc-800 dark:text-zinc-300">
                  {result.joinUrl}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleNativeShare(result.joinUrl, result.groupName)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
                    {copied ? "Link Copied!" : "Share Link"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(result.joinUrl);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold dark:border-zinc-700"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => setResult(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-zinc-700"
              >
                Upload More
              </button>
              <Link
                href={`/groups/${result.groupId}`}
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <QrCode className="h-3.5 w-3.5" /> Open Group Gallery
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleUploadAndShare} className="space-y-4">
            {/* Group Selection or Create Inline */}
            {!defaultGroupId && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold">Share Into Group</label>
                  {groups.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCreatingGroup(!creatingGroup)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {creatingGroup ? "Choose Existing Group" : "New Group"}
                    </button>
                  )}
                </div>

                {creatingGroup || groups.length === 0 ? (
                  <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-zinc-700 dark:bg-zinc-800/40">
                    <input
                      type="text"
                      value={newGroupName}
                      onChange={(e) => setNewGroupName(e.target.value)}
                      placeholder="New group name (e.g. Weekend Trip)"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                    />
                    <div className="grid grid-cols-3 gap-1.5">
                      {(["private", "personal", "public"] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setNewGroupType(t)}
                          className={`rounded-lg py-1.5 text-[11px] font-semibold capitalize ${
                            newGroupType === t
                              ? "bg-slate-900 text-white dark:bg-blue-600"
                              : "border border-slate-200 bg-white dark:border-zinc-700 dark:bg-zinc-900"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <select
                    value={selectedGroupId}
                    onChange={(e) => setSelectedGroupId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium dark:border-zinc-700 dark:bg-zinc-800"
                  >
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} ({g.group_type})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {/* Drag and Drop Area */}
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/60 p-7 text-center transition hover:border-blue-500 hover:bg-blue-50/30 dark:border-zinc-700 dark:bg-zinc-800/40"
            >
              <Upload className="mb-2 h-7 w-7 text-blue-600" />
              <span className="text-xs font-semibold">
                Drag &amp; drop photos here, or click to select
              </span>
              <span className="mt-1 text-[11px] text-slate-500">
                JPEG, PNG, WEBP, or MP4 • Up to 50 files per upload (50 MB max each)
              </span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
                className="hidden"
                onChange={(e) => handleFilesSelected(e.target.files)}
              />
            </label>

            {files.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>{files.length} file(s) ready to share</span>
                  <button type="button" onClick={() => setFiles([])} className="text-red-500 hover:underline">
                    Clear
                  </button>
                </div>
                <div className="max-h-28 space-y-1 overflow-y-auto rounded-xl border border-slate-100 p-2 text-[11px] dark:border-zinc-800">
                  {files.map((f, idx) => (
                    <div key={`${f.name}-${idx}`} className="flex items-center justify-between gap-2">
                      <span className="truncate">{f.name}</span>
                      <span className="shrink-0 text-slate-400">{(f.size / (1024 * 1024)).toFixed(1)} MB</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={uploading || files.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              <Upload className="h-4 w-4" />
              {uploading ? "Uploading & Indexing Faces..." : `Upload & Share ${files.length || ""} Photo(s)`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
