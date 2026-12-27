import { useState } from "react";
import type { AvatarType, GoofyAvatarId } from "../types";

export interface GoofyAvatarOption {
  id: GoofyAvatarId;
  label: string;
  caption: string;
  bgClass: string;
  ringColor: string;
}

export const GOOFY_AVATAR_OPTIONS: GoofyAvatarOption[] = [
  {
    id: "derp_frog",
    label: "Wizard Frog",
    caption: "0 thoughts, 1 blep",
    bgClass: "from-[#1a3a26] via-[#13292f] to-[#0f172a]",
    ringColor: "#c8ff2e",
  },
  {
    id: "tinfoil_cat",
    label: "Tinfoil Cat",
    caption: "Mercury is watching",
    bgClass: "from-[#351b59] via-[#201245] to-[#0e0924]",
    ringColor: "#ff4fd8",
  },
  {
    id: "goblin_toast",
    label: "Toast Goblin",
    caption: "Slightly burnt, thriving",
    bgClass: "from-[#4a2614] via-[#2d171c] to-[#120b24]",
    ringColor: "#ffe45e",
  },
  {
    id: "crying_alien",
    label: "Drama Alien",
    caption: "Sobbing in HD",
    bgClass: "from-[#0f344d] via-[#122245] to-[#0b0a24]",
    ringColor: "#38f9ff",
  },
  {
    id: "chonky_duck",
    label: "Laser Duck",
    caption: "Unbothered menace",
    bgClass: "from-[#443510] via-[#2d193d] to-[#120a29]",
    ringColor: "#ff9f1c",
  },
  {
    id: "cursed_mushroom",
    label: "Sus Shroom",
    caption: "Side-eyeing your chart",
    bgClass: "from-[#4c1428] via-[#2c1238] to-[#100924]",
    ringColor: "#ff4f7b",
  },
  {
    id: "chaotic_rat",
    label: "Pizza Rat",
    caption: "3AM cosmic snacking",
    bgClass: "from-[#2d234a] via-[#1e173a] to-[#0e0921]",
    ringColor: "#c084fc",
  },
];

export const DEFAULT_GOOFY_AVATAR_ID: GoofyAvatarId = "derp_frog";

export function isValidGoofyAvatarId(val: unknown): val is GoofyAvatarId {
  return (
    typeof val === "string" &&
    GOOFY_AVATAR_OPTIONS.some((item) => item.id === val)
  );
}

export function GoofyAvatarSvg({
  iconId,
  size = 44,
  className = "",
}: {
  iconId: GoofyAvatarId;
  size?: number;
  className?: string;
}) {
  switch (iconId) {
    case "derp_frog":
      // Cross-eyed neon astro-frog in a crooked wizard hat sticking out a huge pink blep tongue
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={`pixel-art ${className}`}
        >
          {/* Crooked cosmic wizard hat */}
          <rect x="7" y="0" width="3" height="1" fill="#c084fc" />
          <rect x="6" y="1" width="3" height="1" fill="#9333ea" />
          <rect x="5" y="2" width="5" height="1" fill="#7e22ce" />
          <rect x="3" y="3" width="10" height="1" fill="#ff4fd8" />
          <rect x="7" y="2" width="1" height="1" fill="#ffe45e" />
          {/* Giant bug eye bumps */}
          <rect x="2" y="4" width="4" height="4" fill="#84cc16" />
          <rect x="10" y="4" width="4" height="4" fill="#84cc16" />
          <rect x="3" y="5" width="2" height="2" fill="#ffffff" />
          <rect x="11" y="5" width="2" height="2" fill="#ffffff" />
          {/* Hilariously mismatched derpy pupils looking opposite directions */}
          <rect x="3" y="5" width="1" height="1" fill="#0b071c" />
          <rect x="12" y="6" width="1" height="1" fill="#0b071c" />
          {/* Squishy frog face */}
          <rect x="2" y="7" width="12" height="6" fill="#a3e635" />
          <rect x="3" y="13" width="10" height="2" fill="#84cc16" />
          {/* Blush cheeks */}
          <rect x="2" y="9" width="2" height="1" fill="#ff79e2" />
          <rect x="12" y="9" width="2" height="1" fill="#ff79e2" />
          {/* Wide goofy mouth + big blep tongue */}
          <rect x="4" y="10" width="8" height="1" fill="#0b071c" />
          <rect x="7" y="11" width="3" height="3" fill="#ff4f7b" />
          <rect x="8" y="11" width="1" height="2" fill="#ff94b2" />
        </svg>
      );

    case "tinfoil_cat":
      // Unhinged space cat wearing a crinkly silver tinfoil cone hat with alien antenna
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={`pixel-art ${className}`}
        >
          {/* Antenna */}
          <rect x="7" y="0" width="2" height="1" fill="#c8ff2e" />
          <rect x="7" y="1" width="1" height="1" fill="#e2e8f0" />
          {/* Crinkly silver tinfoil hat */}
          <rect x="6" y="2" width="4" height="1" fill="#cbd5e1" />
          <rect x="5" y="3" width="6" height="1" fill="#f8fafc" />
          <rect x="4" y="4" width="8" height="2" fill="#94a3b8" />
          <rect x="6" y="4" width="2" height="1" fill="#ffffff" />
          <rect x="10" y="5" width="1" height="1" fill="#e2e8f0" />
          {/* Cat ears poking out sideways */}
          <rect x="2" y="5" width="2" height="2" fill="#a855f7" />
          <rect x="12" y="5" width="2" height="2" fill="#a855f7" />
          {/* Cat head */}
          <rect x="2" y="6" width="12" height="8" fill="#c084fc" />
          <rect x="3" y="14" width="10" height="1" fill="#9333ea" />
          {/* Huge manic wide-open saucer eyes */}
          <rect x="3" y="7" width="4" height="4" fill="#ffffff" />
          <rect x="9" y="7" width="4" height="4" fill="#ffffff" />
          <rect x="4" y="8" width="2" height="2" fill="#38f9ff" />
          <rect x="10" y="8" width="2" height="2" fill="#ffe45e" />
          <rect x="5" y="8" width="1" height="1" fill="#0b071c" />
          <rect x="10" y="9" width="1" height="1" fill="#0b071c" />
          {/* Tiny screaming O mouth + whiskers */}
          <rect x="7" y="11" width="2" height="2" fill="#0b071c" />
          <rect x="7" y="12" width="2" height="1" fill="#ff4fd8" />
          <rect x="1" y="11" width="2" height="1" fill="#ffffff" />
          <rect x="13" y="11" width="2" height="1" fill="#ffffff" />
        </svg>
      );

    case "goblin_toast":
      // Slightly burnt buttered toast slice with melting butter crown & manic fang grin
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={`pixel-art ${className}`}
        >
          {/* Crust outline */}
          <rect x="2" y="2" width="12" height="12" fill="#7c2d12" />
          <rect x="1" y="3" width="14" height="4" fill="#7c2d12" />
          {/* Toasty inner bread */}
          <rect x="3" y="3" width="10" height="10" fill="#d97706" />
          <rect x="2" y="4" width="12" height="3" fill="#f59e0b" />
          {/* Burnt corner */}
          <rect x="10" y="3" width="3" height="2" fill="#451a03" />
          {/* Melting pat of butter on forehead */}
          <rect x="6" y="1" width="4" height="3" fill="#ffe45e" />
          <rect x="7" y="4" width="2" height="2" fill="#fef08a" />
          {/* Mismatched goblin eyes (one huge, one tiny) */}
          <rect x="3" y="6" width="4" height="4" fill="#ffffff" />
          <rect x="5" y="7" width="1" height="2" fill="#0b071c" />
          <rect x="10" y="7" width="2" height="2" fill="#ffffff" />
          <rect x="10" y="8" width="1" height="1" fill="#0b071c" />
          {/* Chaotic fang grin */}
          <rect x="4" y="11" width="8" height="2" fill="#0b071c" />
          <rect x="5" y="11" width="1" height="1" fill="#ffffff" />
          <rect x="10" y="11" width="1" height="1" fill="#ffffff" />
          <rect x="7" y="12" width="2" height="1" fill="#ff4fd8" />
        </svg>
      );

    case "crying_alien":
      // Dramatic little cyan alien sobbing sparkly waterfall tears with wiggly antennae
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={`pixel-art ${className}`}
        >
          {/* Wiggly antennae */}
          <rect x="3" y="1" width="2" height="1" fill="#ffe45e" />
          <rect x="4" y="2" width="1" height="2" fill="#38f9ff" />
          <rect x="11" y="1" width="2" height="1" fill="#ff4fd8" />
          <rect x="11" y="2" width="1" height="2" fill="#38f9ff" />
          {/* Alien dome head */}
          <rect x="3" y="4" width="10" height="7" fill="#38f9ff" />
          <rect x="4" y="3" width="8" height="1" fill="#67e8f9" />
          <rect x="5" y="11" width="6" height="3" fill="#22d3ee" />
          {/* Huge glossy dramatic oval eyes */}
          <rect x="4" y="6" width="3" height="4" fill="#0b071c" />
          <rect x="9" y="6" width="3" height="4" fill="#0b071c" />
          <rect x="4" y="6" width="2" height="2" fill="#ffffff" />
          <rect x="9" y="6" width="2" height="2" fill="#ffffff" />
          {/* Waterfall tears streaming down */}
          <rect x="4" y="10" width="2" height="5" fill="#bae6fd" />
          <rect x="10" y="10" width="2" height="5" fill="#bae6fd" />
          <rect x="3" y="14" width="2" height="1" fill="#ffffff" />
          <rect x="11" y="14" width="2" height="1" fill="#ffffff" />
          {/* Quivering tiny frown */}
          <rect x="7" y="11" width="2" height="1" fill="#0b071c" />
          <rect x="6" y="12" width="1" height="1" fill="#0b071c" />
          <rect x="9" y="12" width="1" height="1" fill="#0b071c" />
        </svg>
      );

    case "chonky_duck":
      // Chonky yellow duck wearing oversized pink pixel deal-with-it sunglasses
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={`pixel-art ${className}`}
        >
          {/* Tuft of rebellious hair feathers */}
          <rect x="6" y="1" width="2" height="2" fill="#ffe45e" />
          <rect x="8" y="2" width="2" height="1" fill="#fbbf24" />
          {/* Chonky duck head + body */}
          <rect x="3" y="3" width="10" height="8" fill="#ffe45e" />
          <rect x="2" y="10" width="12" height="5" fill="#facc15" />
          {/* Oversized pink pixel shades */}
          <rect x="1" y="5" width="14" height="1" fill="#0b071c" />
          <rect x="2" y="5" width="5" height="3" fill="#ff4fd8" />
          <rect x="9" y="5" width="5" height="3" fill="#ff4fd8" />
          <rect x="7" y="6" width="2" height="1" fill="#0b071c" />
          {/* Glint on shades */}
          <rect x="3" y="6" width="2" height="1" fill="#ffffff" />
          <rect x="10" y="6" width="2" height="1" fill="#ffffff" />
          {/* Giant goofy orange bill */}
          <rect x="4" y="9" width="8" height="3" fill="#ff9f1c" />
          <rect x="5" y="10" width="6" height="1" fill="#fb923c" />
          <rect x="6" y="11" width="4" height="1" fill="#c2410c" />
          {/* Laser sparkle */}
          <rect x="14" y="3" width="1" height="2" fill="#38f9ff" />
          <rect x="13" y="4" width="3" height="1" fill="#38f9ff" />
        </svg>
      );

    case "cursed_mushroom":
      // Suspicious side-eyeing polka-dot mushroom with a tiny distinguished mustache
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={`pixel-art ${className}`}
        >
          {/* Mushroom cap */}
          <rect x="4" y="1" width="8" height="2" fill="#ff2a55" />
          <rect x="2" y="3" width="12" height="4" fill="#ff2a55" />
          <rect x="1" y="5" width="14" height="3" fill="#e11d48" />
          {/* Polka dots */}
          <rect x="4" y="3" width="2" height="2" fill="#fffbeb" />
          <rect x="10" y="2" width="2" height="2" fill="#fffbeb" />
          <rect x="7" y="5" width="2" height="2" fill="#fffbeb" />
          <rect x="12" y="5" width="2" height="2" fill="#fffbeb" />
          {/* Chubby stem face */}
          <rect x="4" y="8" width="8" height="7" fill="#fef3c7" />
          <rect x="5" y="14" width="6" height="1" fill="#fde68a" />
          {/* Narrow suspicious side-eye */}
          <rect x="5" y="9" width="2" height="1" fill="#0b071c" />
          <rect x="9" y="9" width="2" height="1" fill="#0b071c" />
          <rect x="5" y="10" width="2" height="1" fill="#ffffff" />
          <rect x="9" y="10" width="2" height="1" fill="#ffffff" />
          <rect x="6" y="10" width="1" height="1" fill="#0b071c" />
          <rect x="10" y="10" width="1" height="1" fill="#0b071c" />
          {/* Tiny handlebar mustache */}
          <rect x="4" y="12" width="3" height="1" fill="#451a03" />
          <rect x="9" y="12" width="3" height="1" fill="#451a03" />
          <rect x="6" y="11" width="4" height="1" fill="#451a03" />
          {/* Rosy cheeks */}
          <rect x="4" y="11" width="1" height="1" fill="#ff79e2" />
          <rect x="11" y="11" width="1" height="1" fill="#ff79e2" />
        </svg>
      );

    case "chaotic_rat":
      // Goofy space rat with giant round ears, sparkly eyes, clutching a tiny pizza slice
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={`pixel-art ${className}`}
        >
          {/* Giant round rat ears */}
          <rect x="1" y="2" width="4" height="4" fill="#94a3b8" />
          <rect x="2" y="3" width="2" height="2" fill="#ff79e2" />
          <rect x="11" y="2" width="4" height="4" fill="#94a3b8" />
          <rect x="12" y="3" width="2" height="2" fill="#ff79e2" />
          {/* Pointy rat head */}
          <rect x="4" y="4" width="8" height="6" fill="#cbd5e1" />
          <rect x="5" y="10" width="6" height="2" fill="#cbd5e1" />
          <rect x="6" y="12" width="4" height="1" fill="#94a3b8" />
          {/* Starry chaotic eyes */}
          <rect x="5" y="6" width="2" height="2" fill="#0b071c" />
          <rect x="9" y="6" width="2" height="2" fill="#0b071c" />
          <rect x="5" y="6" width="1" height="1" fill="#c8ff2e" />
          <rect x="10" y="6" width="1" height="1" fill="#c8ff2e" />
          {/* Pink twitchy nose + buck tooth */}
          <rect x="7" y="9" width="2" height="1" fill="#ff4fd8" />
          <rect x="7" y="10" width="1" height="2" fill="#ffffff" />
          {/* Tiny cosmic pizza slice held at bottom right */}
          <rect x="10" y="11" width="5" height="1" fill="#d97706" />
          <rect x="10" y="12" width="4" height="2" fill="#ffe45e" />
          <rect x="11" y="14" width="2" height="1" fill="#ffe45e" />
          <rect x="11" y="12" width="1" height="1" fill="#ff2a55" />
          <rect x="13" y="13" width="1" height="1" fill="#ff2a55" />
        </svg>
      );
  }
}

export function UserAvatar({
  avatarType,
  avatarIconId,
  avatarDataUrl,
  alt = "User avatar",
  size = 44,
  className = "",
}: {
  avatarType: AvatarType;
  avatarIconId: GoofyAvatarId;
  avatarDataUrl: string;
  alt?: string;
  size?: number;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);
  const safeIconId = isValidGoofyAvatarId(avatarIconId)
    ? avatarIconId
    : DEFAULT_GOOFY_AVATAR_ID;
  const meta =
    GOOFY_AVATAR_OPTIONS.find((item) => item.id === safeIconId) ??
    GOOFY_AVATAR_OPTIONS[0];

  const showUpload =
    avatarType === "upload" &&
    Boolean(avatarDataUrl) &&
    avatarDataUrl.startsWith("data:image/") &&
    !imgError;

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative shrink-0 overflow-hidden rounded-2xl border border-edge-strong bg-gradient-to-br ${meta.bgClass} flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] ${className}`}
    >
      {showUpload ? (
        <img
          src={avatarDataUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover block"
        />
      ) : (
        <GoofyAvatarSvg
          iconId={safeIconId}
          size={Math.round(size * 0.78)}
        />
      )}
    </div>
  );
}

/**
 * Center-crops and compresses any uploaded image file on an offscreen canvas
 * so it is crisp, square, lightweight, and guaranteed under Firestore's 32KB avatar limit.
 */
export async function compressUploadedAvatar(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please pick an image file (JPG, PNG, or WebP).");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("That photo is massive! Pick one under 10 MB.");
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read that image."));
    };
    reader.onerror = () => reject(new Error("Could not read that image."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Could not decode that image."));
    el.src = dataUrl;
  });

  const targetSize = 112;
  const canvas = document.createElement("canvas");
  canvas.width = targetSize;
  canvas.height = targetSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Your browser could not process this photo.");
  }

  const minSide = Math.min(img.width, img.height);
  const sx = Math.floor((img.width - minSide) / 2);
  const sy = Math.floor((img.height - minSide) / 2);
  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, targetSize, targetSize);

  const qualities = [0.78, 0.65, 0.52, 0.4];
  for (const q of qualities) {
    const out = canvas.toDataURL("image/jpeg", q);
    if (out.length <= 30000) {
      return out;
    }
  }

  // Final smaller fallback for extremely high-frequency noisy images
  canvas.width = 84;
  canvas.height = 84;
  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, 84, 84);
  const fallback = canvas.toDataURL("image/jpeg", 0.55);
  if (fallback.length > 30000) {
    throw new Error("Could not compress that photo enough. Try another image.");
  }
  return fallback;
}
