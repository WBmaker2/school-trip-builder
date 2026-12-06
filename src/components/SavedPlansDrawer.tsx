import { useEffect } from "react";
import { Copy, FolderOpen, Save, Trash2, X } from "lucide-react";
import type { SavedPlanSnapshot } from "../types/fieldTrip";

interface SavedPlansDrawerProps {
  isOpen: boolean;
  snapshots: SavedPlanSnapshot[];
  activePlanId: string | null;
  hasActivePlan: boolean;
  onClose: () => void;
  onSaveCurrent: () => void;
  onLoadSnapshot: (snapshot: SavedPlanSnapshot) => void;
  onDuplicateSnapshot: (id: string) => void;
  onDeleteSnapshot: (id: string) => void;
}

export function SavedPlansDrawer({
  isOpen,
  snapshots,
  activePlanId,
  hasActivePlan,
  onClose,
  onSaveCurrent,
  onLoadSnapshot,
  onDuplicateSnapshot,
  onDeleteSnapshot,
}: SavedPlansDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="no-print fixed inset-0 z-40 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        aria-label="저장된 계획서 목록"
        className="relative z-10 flex h-full w-[min(92vw,400px)] flex-col border-l border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-4.5 w-4.5 text-[#1E3A8A]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-slate-900">
              저장된 계획서 ({snapshots.length}/10)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3">
          <button
            type="button"
            onClick={onSaveCurrent}
            disabled={!hasActivePlan}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-40"
          >
            <Save className="h-3.5 w-3.5" />
            현재 편집 중인 계획서 스냅샷 저장
          </button>
          <p className="mt-1.5 text-[11px] text-slate-500">
            이 브라우저에 최대 10건까지 자동·수동 보관됩니다.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {snapshots.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 p-6 text-center">
              <p className="text-sm font-medium text-slate-600">
                저장된 계획서가 없습니다
              </p>
              <p className="mt-1 text-xs text-slate-500">
                기안서를 생성하면 자동으로 로컬 스냅샷이 저장되어 무료 API 할당량을 아낄 수 있습니다.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {snapshots.map((snap) => {
                const isActive = snap.id === activePlanId;
                return (
                  <li
                    key={snap.id}
                    className={`rounded-lg border p-3.5 transition-colors ${
                      isActive
                        ? "border-[#1D4ED8] bg-blue-50/50"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onLoadSnapshot(snap);
                        onClose();
                      }}
                      className="block w-full text-left"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="line-clamp-2 text-xs font-bold text-slate-900">
                          {snap.title}
                        </p>
                        {isActive && (
                          <span className="shrink-0 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-[#1E3A8A]">
                            열림
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600">
                        {snap.placeName} · {snap.schoolLevel} {snap.grade} · {snap.studentCount}명
                      </p>
                      <p className="mt-1 text-[11px] tabular-nums text-slate-400">
                        체험일 {snap.tripDate} · 저장{" "}
                        {new Date(snap.updatedAt).toLocaleString("ko-KR", {
                          month: "2-digit",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </button>

                    <div className="mt-2.5 flex items-center justify-end gap-1.5 border-t border-slate-100 pt-2">
                      <button
                        type="button"
                        onClick={() => onDuplicateSnapshot(snap.id)}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      >
                        <Copy className="h-3 w-3" />
                        복제
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSnapshot(snap.id)}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                        삭제
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
