import { useRef, useState } from "react";
import { ImagePlus, Loader2, RotateCcw } from "lucide-react";
import { soundEngine } from "../lib/sound";
import type { AvatarType, GoofyAvatarId } from "../types";
import {
  compressUploadedAvatar,
  GOOFY_AVATAR_OPTIONS,
  GoofyAvatarSvg,
  UserAvatar,
} from "./GoofyAvatars";

interface AvatarPickerProps {
  avatarType: AvatarType;
  avatarIconId: GoofyAvatarId;
  avatarDataUrl: string;
  onChange: (next: {
    avatarType: AvatarType;
    avatarIconId: GoofyAvatarId;
    avatarDataUrl: string;
  }) => void;
  label?: string;
  compact?: boolean;
}

export function AvatarPicker({
  avatarType,
  avatarIconId,
  avatarDataUrl,
  onChange,
  label = "Profile Avatar",
  compact = false,
}: AvatarPickerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const selectedOption =
    GOOFY_AVATAR_OPTIONS.find((item) => item.id === avatarIconId) ??
    GOOFY_AVATAR_OPTIONS[0];

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadError(null);
    setIsUploading(true);
    try {
      const compressed = await compressUploadedAvatar(file);
      soundEngine.playStreakSparkle();
      onChange({
        avatarType: "upload",
        avatarIconId,
        avatarDataUrl: compressed,
      });
    } catch (err) {
      soundEngine.playBonk();
      setUploadError(
        err instanceof Error ? err.message : "Could not upload that photo."
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-arcade text-xs font-bold uppercase tracking-wider text-[#c084fc]">
          {label}
        </span>
        <span className="text-[11.5px] font-medium text-[#b9abe8]">
          {avatarType === "upload"
            ? "Custom photo"
            : `${selectedOption.label} · ${selectedOption.caption}`}
        </span>
      </div>

      {/* Live Preview + Upload Custom Photo Controls */}
      <div className="flex items-center gap-3.5 rounded-2xl glass-sub p-3">
        <UserAvatar
          avatarType={avatarType}
          avatarIconId={avatarIconId}
          avatarDataUrl={avatarDataUrl}
          alt="Selected profile avatar"
          size={compact ? 52 : 60}
          className="border-white/35"
        />

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />
            <button
              type="button"
              data-sfx="custom"
              disabled={isUploading}
              onClick={() => {
                soundEngine.playMysticalClick("bubble");
                fileInputRef.current?.click();
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-white/[0.11] hover:bg-white/[0.18] border border-white/25 px-3 py-1.5 text-xs font-bold text-white transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {isUploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#c8ff2e]" />
              ) : (
                <ImagePlus className="h-3.5 w-3.5 text-[#38f9ff]" />
              )}
              <span>
                {avatarType === "upload"
                  ? "Change Photo"
                  : "Upload Custom Photo"}
              </span>
            </button>

            {avatarType === "upload" && (
              <button
                type="button"
                onClick={() => {
                  onChange({
                    avatarType: "icon",
                    avatarIconId,
                    avatarDataUrl: "",
                  });
                }}
                className="min-h-[38px] inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11.5px] font-bold text-[#d2c5fa] hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Use Goofy Icon</span>
              </button>
            )}
          </div>
          <p className="text-[11.5px] text-[#afa0dc] leading-snug">
            Upload your own photo (separate from Google) or pick a goofy icon
            below.
          </p>
        </div>
      </div>

      {/* 7 Goofy Custom Default Icons Grid */}
      <div
        role="radiogroup"
        aria-label="Choose one of 7 goofy default icons"
        className="grid grid-cols-7 gap-1.5 sm:gap-2"
      >
        {GOOFY_AVATAR_OPTIONS.map((option) => {
          const isSelected =
            avatarType === "icon" && avatarIconId === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              title={`${option.label} — ${option.caption}`}
              data-sfx="custom"
              onClick={() => {
                soundEngine.playMysticalClick("bubble");
                setUploadError(null);
                onChange({
                  avatarType: "icon",
                  avatarIconId: option.id,
                  avatarDataUrl: "",
                });
              }}
              className={`group relative flex flex-col items-center justify-center rounded-xl sm:rounded-2xl p-1.5 sm:p-2 border transition-all duration-150 cursor-pointer bg-gradient-to-br ${
                option.bgClass
              } min-h-[48px] sm:min-h-[54px] ${
                isSelected
                  ? "border-[#c8ff2e] ring-2 ring-[#c8ff2e]/50 scale-[1.04] shadow-[0_0_18px_rgba(200,255,46,0.3)]"
                  : "border-white/15 hover:border-white/40 hover:-translate-y-0.5 opacity-85 hover:opacity-100"
              }`}
            >
              <GoofyAvatarSvg
                iconId={option.id}
                size={compact ? 28 : 34}
                className="transition-transform duration-150 group-hover:scale-110"
              />
            </button>
          );
        })}
      </div>

      {uploadError && (
        <p
          role="alert"
          className="rounded-xl bg-[#ff2a55]/15 border border-[#ff2a55] px-3 py-2 text-xs font-bold text-[#ffb4c4]"
        >
          {uploadError}
        </p>
      )}
    </div>
  );
}
