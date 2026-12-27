import type { WeeklyObjectSpec } from "../data/streakCollections";

interface RelicAssemblerArtProps {
  shape: WeeklyObjectSpec["artShape"];
  partsCollected: number; // 0..7
  accent: string;
  size?: number;
  className?: string;
}

/**
 * Renders a 24x24 pixel-art cosmic collectible split into 7 distinct layers (parts 1..7).
 * Unlocked parts snap into crisp full color; locked parts appear as translucent blueprint wireframes.
 */
export function RelicAssemblerArt({
  shape,
  partsCollected,
  accent,
  size = 132,
  className = "",
}: RelicAssemblerArtProps) {
  const layerStyle = (partNumber: number) => ({
    opacity: partsCollected >= partNumber ? 1 : 0.16,
    filter:
      partsCollected >= partNumber
        ? "none"
        : "saturate(0.15) brightness(1.4)",
    transition: "opacity 260ms ease, filter 260ms ease",
  });

  const renderShape = () => {
    switch (shape) {
      case "telescope":
        return (
          <>
            {/* Part 3: Tripod Legs */}
            <g style={layerStyle(3)}>
              <rect x="11" y="13" width="2" height="8" fill="#cbd5e1" />
              <rect x="7" y="16" width="2" height="5" fill="#94a3b8" />
              <rect x="9" y="14" width="2" height="3" fill="#94a3b8" />
              <rect x="15" y="16" width="2" height="5" fill="#94a3b8" />
              <rect x="13" y="14" width="2" height="3" fill="#94a3b8" />
              <rect x="6" y="21" width="3" height="1" fill="#ffe45e" />
              <rect x="15" y="21" width="3" height="1" fill="#ffe45e" />
              <rect x="11" y="21" width="2" height="1" fill="#ffe45e" />
            </g>
            {/* Part 4: Moon Dial Mount */}
            <g style={layerStyle(4)}>
              <rect x="10" y="11" width="4" height="3" fill="#ffe45e" />
              <rect x="11" y="12" width="2" height="1" fill="#ff4fd8" />
            </g>
            {/* Part 1: Brass Barrel */}
            <g style={layerStyle(1)}>
              <rect x="5" y="9" width="12" height="4" fill="#d97706" />
              <rect x="7" y="8" width="10" height="4" fill="#f59e0b" />
              <rect x="9" y="7" width="8" height="3" fill="#fbbf24" />
            </g>
            {/* Part 2: Starlight Lens */}
            <g style={layerStyle(2)}>
              <rect x="17" y="5" width="3" height="6" fill="#38f9ff" />
              <rect x="18" y="6" width="1" height="4" fill="#ffffff" />
            </g>
            {/* Part 5: Finder Scope */}
            <g style={layerStyle(5)}>
              <rect x="10" y="4" width="6" height="2" fill="#c084fc" />
              <rect x="12" y="6" width="2" height="2" fill="#e2e8f0" />
            </g>
            {/* Part 6: Nebula Filter Ring */}
            <g style={layerStyle(6)}>
              <rect x="14" y="6" width="2" height="6" fill="#ff4fd8" />
              <rect x="9" y="8" width="1" height="5" fill="#c8ff2e" />
            </g>
            {/* Part 7: Gold Eyepiece + Star Sparkle */}
            <g style={layerStyle(7)}>
              <rect x="3" y="10" width="3" height="3" fill="#ffe45e" />
              <rect x="20" y="2" width="1" height="3" fill="#c8ff2e" />
              <rect x="19" y="3" width="3" height="1" fill="#c8ff2e" />
            </g>
          </>
        );

      case "snowglobe":
        return (
          <>
            {/* Part 2: Crystal Base */}
            <g style={layerStyle(2)}>
              <rect x="5" y="17" width="14" height="4" fill="#7e22ce" />
              <rect x="4" y="20" width="16" height="2" fill="#581c87" />
              <rect x="7" y="18" width="10" height="1" fill="#c084fc" />
            </g>
            {/* Part 1: Glass Dome */}
            <g style={layerStyle(1)}>
              <rect x="6" y="4" width="12" height="13" fill="#1e3a5f" />
              <rect x="4" y="6" width="16" height="10" fill="#1e3a5f" />
              <rect x="5" y="6" width="14" height="10" fill="#0f2942" />
              <rect x="7" y="5" width="3" height="2" fill="#bae6fd" />
            </g>
            {/* Part 3: Tiny Saturn Inside */}
            <g style={layerStyle(3)}>
              <rect x="10" y="9" width="4" height="4" fill="#ffe45e" />
              <rect x="7" y="11" width="10" height="1" fill="#ff4fd8" />
            </g>
            {/* Part 4: Aurora Snow */}
            <g style={layerStyle(4)}>
              <rect x="6" y="14" width="12" height="3" fill="#e0f2fe" />
              <rect x="7" y="7" width="1" height="1" fill="#ffffff" />
              <rect x="15" y="8" width="1" height="1" fill="#ffffff" />
              <rect x="8" y="12" width="1" height="1" fill="#38f9ff" />
              <rect x="16" y="12" width="1" height="1" fill="#c8ff2e" />
            </g>
            {/* Part 5: Wind-Up Key */}
            <g style={layerStyle(5)}>
              <rect x="19" y="18" width="3" height="2" fill="#ffe45e" />
              <rect x="21" y="17" width="1" height="4" fill="#f59e0b" />
            </g>
            {/* Part 6: Comet Trail */}
            <g style={layerStyle(6)}>
              <rect x="13" y="6" width="3" height="1" fill="#38f9ff" />
              <rect x="11" y="7" width="2" height="1" fill="#c8ff2e" />
            </g>
            {/* Part 7: Polar Star Crown */}
            <g style={layerStyle(7)}>
              <rect x="11" y="1" width="2" height="3" fill="#ffe45e" />
              <rect x="10" y="2" width="4" height="1" fill="#ffffff" />
            </g>
          </>
        );

      case "cocoa_bot":
        return (
          <>
            {/* Part 1: Machine Body */}
            <g style={layerStyle(1)}>
              <rect x="5" y="7" width="14" height="13" fill="#be185d" />
              <rect x="6" y="8" width="12" height="11" fill="#ec4899" />
              <rect x="4" y="19" width="16" height="3" fill="#4c1d95" />
            </g>
            {/* Part 2: Marshmallow / Bean Hopper */}
            <g style={layerStyle(2)}>
              <rect x="7" y="3" width="10" height="4" fill="#bae6fd" />
              <rect x="8" y="4" width="2" height="2" fill="#ffffff" />
              <rect x="11" y="5" width="2" height="2" fill="#fde68a" />
              <rect x="14" y="4" width="2" height="2" fill="#ffffff" />
            </g>
            {/* Part 3: Star Mug */}
            <g style={layerStyle(3)}>
              <rect x="8" y="14" width="6" height="5" fill="#ffe45e" />
              <rect x="14" y="15" width="2" height="3" fill="#f59e0b" />
              <rect x="10" y="16" width="2" height="1" fill="#ff2a55" />
            </g>
            {/* Part 4: Frother & Steam Valve */}
            <g style={layerStyle(4)}>
              <rect x="10" y="10" width="2" height="4" fill="#cbd5e1" />
              <rect x="18" y="10" width="2" height="5" fill="#94a3b8" />
            </g>
            {/* Part 5: Cosmic Beans / Foam */}
            <g style={layerStyle(5)}>
              <rect x="8" y="13" width="6" height="1" fill="#ffffff" />
              <rect x="9" y="12" width="4" height="1" fill="#f8fafc" />
            </g>
            {/* Part 6: Neon Gauge */}
            <g style={layerStyle(6)}>
              <rect x="7" y="9" width="3" height="3" fill="#0b071c" />
              <rect x="8" y="10" width="1" height="1" fill="#c8ff2e" />
              <rect x="14" y="9" width="3" height="2" fill="#38f9ff" />
            </g>
            {/* Part 7: Cinnamon Star Crown */}
            <g style={layerStyle(7)}>
              <rect x="11" y="1" width="2" height="2" fill="#ffe45e" />
              <rect x="10" y="2" width="4" height="1" fill="#c8ff2e" />
            </g>
          </>
        );

      case "aurora_sleigh":
        return (
          <>
            {/* Part 1: Moon Runners */}
            <g style={layerStyle(1)}>
              <rect x="4" y="19" width="16" height="2" fill="#ffe45e" />
              <rect x="19" y="16" width="2" height="4" fill="#ffe45e" />
              <rect x="18" y="15" width="2" height="2" fill="#fef08a" />
              <rect x="7" y="16" width="2" height="3" fill="#cbd5e1" />
              <rect x="14" y="16" width="2" height="3" fill="#cbd5e1" />
            </g>
            {/* Part 2: Velvet Sleigh Body */}
            <g style={layerStyle(2)}>
              <rect x="5" y="11" width="13" height="5" fill="#ff2a55" />
              <rect x="4" y="9" width="4" height="6" fill="#be123c" />
              <rect x="16" y="12" width="3" height="4" fill="#ff4fd8" />
            </g>
            {/* Part 3: Starlight Lantern */}
            <g style={layerStyle(3)}>
              <rect x="19" y="10" width="2" height="3" fill="#38f9ff" />
              <rect x="19" y="11" width="1" height="1" fill="#ffffff" />
            </g>
            {/* Part 4: Turbo Thruster */}
            <g style={layerStyle(4)}>
              <rect x="2" y="12" width="3" height="3" fill="#94a3b8" />
              <rect x="1" y="13" width="1" height="1" fill="#c8ff2e" />
            </g>
            {/* Part 5: Ribbon Reins */}
            <g style={layerStyle(5)}>
              <rect x="17" y="8" width="5" height="1" fill="#c8ff2e" />
              <rect x="15" y="9" width="3" height="1" fill="#38f9ff" />
            </g>
            {/* Part 6: Frost Trim */}
            <g style={layerStyle(6)}>
              <rect x="6" y="11" width="10" height="1" fill="#ffffff" />
              <rect x="6" y="15" width="11" height="1" fill="#ffe45e" />
            </g>
            {/* Part 7: Crown Emblem */}
            <g style={layerStyle(7)}>
              <rect x="9" y="6" width="5" height="4" fill="#c084fc" />
              <rect x="10" y="5" width="3" height="1" fill="#ffe45e" />
              <rect x="11" y="7" width="1" height="1" fill="#ffffff" />
            </g>
          </>
        );

      case "arcade_cab":
        return (
          <>
            {/* Part 1: Cabinet Frame & Marquee */}
            <g style={layerStyle(1)}>
              <rect x="6" y="3" width="12" height="18" fill="#4c1d95" />
              <rect x="7" y="4" width="10" height="3" fill="#ff4fd8" />
              <rect x="8" y="5" width="8" height="1" fill="#ffe45e" />
            </g>
            {/* Part 2: CRT Screen */}
            <g style={layerStyle(2)}>
              <rect x="7" y="8" width="10" height="6" fill="#0b071c" />
              <rect x="8" y="9" width="8" height="4" fill="#38f9ff" />
              <rect x="9" y="10" width="2" height="2" fill="#c8ff2e" />
              <rect x="13" y="11" width="2" height="1" fill="#ff4fd8" />
            </g>
            {/* Part 3: Joystick & Buttons */}
            <g style={layerStyle(3)}>
              <rect x="5" y="14" width="14" height="2" fill="#7e22ce" />
              <rect x="8" y="12" width="1" height="2" fill="#e2e8f0" />
              <rect x="7" y="11" width="3" height="2" fill="#ff2a55" />
              <rect x="13" y="14" width="2" height="1" fill="#c8ff2e" />
              <rect x="16" y="14" width="1" height="1" fill="#ffe45e" />
            </g>
            {/* Part 4: Coin Slot */}
            <g style={layerStyle(4)}>
              <rect x="10" y="17" width="4" height="3" fill="#0b071c" />
              <rect x="11" y="18" width="2" height="1" fill="#ff2a55" />
            </g>
            {/* Part 5: Star Side-Art */}
            <g style={layerStyle(5)}>
              <rect x="5" y="6" width="1" height="13" fill="#38f9ff" />
              <rect x="18" y="6" width="1" height="13" fill="#ff4fd8" />
            </g>
            {/* Part 6: Bass Speaker */}
            <g style={layerStyle(6)}>
              <rect x="7" y="17" width="2" height="3" fill="#c084fc" />
              <rect x="15" y="17" width="2" height="3" fill="#c084fc" />
            </g>
            {/* Part 7: Gold High-Score Crown */}
            <g style={layerStyle(7)}>
              <rect x="10" y="1" width="4" height="2" fill="#ffe45e" />
              <rect x="11" y="0" width="2" height="1" fill="#c8ff2e" />
            </g>
          </>
        );

      case "ufo_plush":
        return (
          <>
            {/* Part 1: Glass Dome */}
            <g style={layerStyle(1)}>
              <rect x="8" y="4" width="8" height="6" fill="#38f9ff" />
              <rect x="9" y="5" width="3" height="2" fill="#ffffff" />
            </g>
            {/* Part 3: Silver Saucer Rim */}
            <g style={layerStyle(3)}>
              <rect x="4" y="10" width="16" height="4" fill="#94a3b8" />
              <rect x="6" y="9" width="12" height="2" fill="#cbd5e1" />
            </g>
            {/* Part 2: Tractor Beam */}
            <g style={layerStyle(2)}>
              <rect x="9" y="14" width="6" height="6" fill="#c8ff2e" />
              <rect x="7" y="18" width="10" height="3" fill="#a3e635" />
            </g>
            {/* Part 4: Mini Claw / Payload */}
            <g style={layerStyle(4)}>
              <rect x="11" y="16" width="2" height="3" fill="#ff4fd8" />
              <rect x="10" y="19" width="4" height="1" fill="#ffe45e" />
            </g>
            {/* Part 5: Alien Pilot */}
            <g style={layerStyle(5)}>
              <rect x="10" y="6" width="4" height="3" fill="#c8ff2e" />
              <rect x="10" y="7" width="1" height="1" fill="#0b071c" />
              <rect x="13" y="7" width="1" height="1" fill="#0b071c" />
            </g>
            {/* Part 6: Neon Saucer Lights */}
            <g style={layerStyle(6)}>
              <rect x="5" y="11" width="2" height="2" fill="#ff4fd8" />
              <rect x="11" y="11" width="2" height="2" fill="#ffe45e" />
              <rect x="17" y="11" width="2" height="2" fill="#38f9ff" />
            </g>
            {/* Part 7: Stardust Antenna */}
            <g style={layerStyle(7)}>
              <rect x="11" y="2" width="2" height="2" fill="#ffe45e" />
              <rect x="10" y="1" width="4" height="1" fill="#ff4fd8" />
            </g>
          </>
        );

      case "potion_cauldron":
        return (
          <>
            {/* Part 1: Cast-Iron Pot */}
            <g style={layerStyle(1)}>
              <rect x="5" y="10" width="14" height="9" fill="#3b0764" />
              <rect x="7" y="19" width="10" height="2" fill="#581c87" />
              <rect x="4" y="9" width="16" height="2" fill="#7e22ce" />
            </g>
            {/* Part 2: Glowing Brew */}
            <g style={layerStyle(2)}>
              <rect x="6" y="8" width="12" height="2" fill="#ff4fd8" />
              <rect x="8" y="7" width="8" height="2" fill="#f472b6" />
            </g>
            {/* Part 3: Magic Bubbles */}
            <g style={layerStyle(3)}>
              <rect x="8" y="4" width="2" height="2" fill="#38f9ff" />
              <rect x="13" y="3" width="3" height="3" fill="#c8ff2e" />
              <rect x="11" y="6" width="2" height="1" fill="#ffffff" />
            </g>
            {/* Part 4: Crystal Ladle */}
            <g style={layerStyle(4)}>
              <rect x="15" y="3" width="2" height="6" fill="#ffe45e" />
              <rect x="17" y="2" width="2" height="2" fill="#fbbf24" />
            </g>
            {/* Part 5: Heart Flame Underneath */}
            <g style={layerStyle(5)}>
              <rect x="9" y="21" width="6" height="2" fill="#ff2a55" />
              <rect x="11" y="20" width="2" height="2" fill="#ffe45e" />
            </g>
            {/* Part 6: Moon Runes */}
            <g style={layerStyle(6)}>
              <rect x="8" y="13" width="2" height="3" fill="#38f9ff" />
              <rect x="11" y="14" width="2" height="2" fill="#ffe45e" />
              <rect x="14" y="13" width="2" height="3" fill="#c8ff2e" />
            </g>
            {/* Part 7: Sparkle Aura */}
            <g style={layerStyle(7)}>
              <rect x="4" y="4" width="2" height="2" fill="#ffe45e" />
              <rect x="19" y="6" width="2" height="2" fill="#ff4fd8" />
            </g>
          </>
        );

      case "moon_boombox":
        return (
          <>
            {/* Part 1: Chrome Handle & Chassis */}
            <g style={layerStyle(1)}>
              <rect x="7" y="5" width="10" height="2" fill="#cbd5e1" />
              <rect x="7" y="7" width="2" height="2" fill="#94a3b8" />
              <rect x="15" y="7" width="2" height="2" fill="#94a3b8" />
              <rect x="3" y="9" width="18" height="10" fill="#4c1d95" />
              <rect x="4" y="10" width="16" height="8" fill="#6d28d9" />
            </g>
            {/* Part 2: Left Woofer */}
            <g style={layerStyle(2)}>
              <rect x="4" y="12" width="5" height="5" fill="#0b071c" />
              <rect x="5" y="13" width="3" height="3" fill="#38f9ff" />
              <rect x="6" y="14" width="1" height="1" fill="#ffffff" />
            </g>
            {/* Part 3: Right Woofer */}
            <g style={layerStyle(3)}>
              <rect x="15" y="12" width="5" height="5" fill="#0b071c" />
              <rect x="16" y="13" width="3" height="3" fill="#ff4fd8" />
              <rect x="17" y="14" width="1" height="1" fill="#ffffff" />
            </g>
            {/* Part 4: Cassette Deck */}
            <g style={layerStyle(4)}>
              <rect x="10" y="13" width="4" height="4" fill="#1e1b4b" />
              <rect x="11" y="14" width="2" height="2" fill="#ffe45e" />
            </g>
            {/* Part 5: Neon EQ Bar */}
            <g style={layerStyle(5)}>
              <rect x="9" y="10" width="6" height="2" fill="#0b071c" />
              <rect x="10" y="11" width="1" height="1" fill="#c8ff2e" />
              <rect x="12" y="10" width="1" height="2" fill="#ff4fd8" />
              <rect x="14" y="11" width="1" height="1" fill="#38f9ff" />
            </g>
            {/* Part 6: Antenna Whip */}
            <g style={layerStyle(6)}>
              <rect x="19" y="3" width="1" height="6" fill="#e2e8f0" />
              <rect x="18" y="2" width="3" height="1" fill="#c8ff2e" />
            </g>
            {/* Part 7: Music Sparkles */}
            <g style={layerStyle(7)}>
              <rect x="4" y="4" width="2" height="2" fill="#ffe45e" />
              <rect x="11" y="2" width="2" height="2" fill="#ff4fd8" />
            </g>
          </>
        );

      case "crystal_bonsai":
        return (
          <>
            {/* Part 1: Glazed Pot */}
            <g style={layerStyle(1)}>
              <rect x="6" y="16" width="12" height="4" fill="#0284c7" />
              <rect x="7" y="20" width="10" height="2" fill="#0369a1" />
            </g>
            {/* Part 2: Nebula Soil */}
            <g style={layerStyle(2)}>
              <rect x="7" y="15" width="10" height="1" fill="#c084fc" />
            </g>
            {/* Part 3: Twisted Trunk */}
            <g style={layerStyle(3)}>
              <rect x="11" y="10" width="3" height="6" fill="#92400e" />
              <rect x="9" y="8" width="3" height="3" fill="#b45309" />
              <rect x="13" y="9" width="3" height="2" fill="#b45309" />
            </g>
            {/* Part 4: Emerald Canopy */}
            <g style={layerStyle(4)}>
              <rect x="5" y="5" width="7" height="4" fill="#22c55e" />
              <rect x="12" y="6" width="7" height="4" fill="#4ade80" />
              <rect x="8" y="3" width="8" height="4" fill="#c8ff2e" />
            </g>
            {/* Part 5: Blossom Gems */}
            <g style={layerStyle(5)}>
              <rect x="6" y="6" width="2" height="2" fill="#ff4fd8" />
              <rect x="14" y="7" width="2" height="2" fill="#ff4fd8" />
              <rect x="11" y="4" width="2" height="2" fill="#ffe45e" />
            </g>
            {/* Part 6: Hanging Lantern */}
            <g style={layerStyle(6)}>
              <rect x="17" y="10" width="1" height="2" fill="#e2e8f0" />
              <rect x="16" y="12" width="3" height="3" fill="#ffe45e" />
            </g>
            {/* Part 7: Starlight Fruit */}
            <g style={layerStyle(7)}>
              <rect x="11" y="1" width="2" height="2" fill="#38f9ff" />
              <rect x="10" y="17" width="4" height="2" fill="#ffe45e" />
            </g>
          </>
        );

      case "astro_cat_bed":
        return (
          <>
            {/* Part 1: Moon Cushion */}
            <g style={layerStyle(1)}>
              <rect x="4" y="11" width="16" height="8" fill="#7e22ce" />
              <rect x="6" y="13" width="12" height="5" fill="#ff4fd8" />
            </g>
            {/* Part 2: Velvet Crescent Rim */}
            <g style={layerStyle(2)}>
              <rect x="4" y="7" width="4" height="6" fill="#c084fc" />
              <rect x="16" y="7" width="4" height="6" fill="#c084fc" />
            </g>
            {/* Part 3: Star Pillow */}
            <g style={layerStyle(3)}>
              <rect x="9" y="11" width="6" height="4" fill="#ffe45e" />
              <rect x="11" y="10" width="2" height="6" fill="#ffe45e" />
            </g>
            {/* Part 4: Catnip Charm */}
            <g style={layerStyle(4)}>
              <rect x="17" y="6" width="2" height="2" fill="#38f9ff" />
            </g>
            {/* Part 5: Floating Bell */}
            <g style={layerStyle(5)}>
              <rect x="11" y="4" width="2" height="3" fill="#c8ff2e" />
              <rect x="10" y="6" width="4" height="1" fill="#ffe45e" />
            </g>
            {/* Part 6: Gold Feet */}
            <g style={layerStyle(6)}>
              <rect x="6" y="19" width="3" height="2" fill="#ffe45e" />
              <rect x="15" y="19" width="3" height="2" fill="#ffe45e" />
            </g>
            {/* Part 7: Royal Crown */}
            <g style={layerStyle(7)}>
              <rect x="9" y="2" width="6" height="2" fill="#ffe45e" />
              <rect x="11" y="1" width="2" height="1" fill="#ff4fd8" />
            </g>
          </>
        );

      case "star_ramen":
        return (
          <>
            {/* Part 1: Ceramic Bowl */}
            <g style={layerStyle(1)}>
              <rect x="4" y="12" width="16" height="6" fill="#ff2a55" />
              <rect x="6" y="18" width="12" height="2" fill="#be123c" />
              <rect x="8" y="20" width="8" height="2" fill="#ffe45e" />
            </g>
            {/* Part 2: Golden Broth */}
            <g style={layerStyle(2)}>
              <rect x="5" y="10" width="14" height="3" fill="#f59e0b" />
            </g>
            {/* Part 3: Noodle Swirl */}
            <g style={layerStyle(3)}>
              <rect x="6" y="9" width="6" height="3" fill="#fef08a" />
              <rect x="8" y="8" width="5" height="2" fill="#ffe45e" />
            </g>
            {/* Part 4: Narutomaki Star */}
            <g style={layerStyle(4)}>
              <rect x="13" y="9" width="4" height="3" fill="#ffffff" />
              <rect x="14" y="10" width="2" height="1" fill="#ff4fd8" />
            </g>
            {/* Part 5: Chopsticks */}
            <g style={layerStyle(5)}>
              <rect x="11" y="4" width="9" height="1" fill="#cbd5e1" />
              <rect x="12" y="6" width="8" height="1" fill="#94a3b8" />
            </g>
            {/* Part 6: Steam Clouds */}
            <g style={layerStyle(6)}>
              <rect x="7" y="4" width="2" height="3" fill="#bae6fd" />
              <rect x="10" y="2" width="2" height="4" fill="#ffffff" />
            </g>
            {/* Part 7: Chili Comet */}
            <g style={layerStyle(7)}>
              <rect x="10" y="14" width="4" height="2" fill="#c8ff2e" />
              <rect x="6" y="14" width="2" height="2" fill="#ffe45e" />
              <rect x="16" y="14" width="2" height="2" fill="#ffe45e" />
            </g>
          </>
        );

      case "nebula_terrarium":
      default:
        return (
          <>
            {/* Part 1: Hex Glass */}
            <g style={layerStyle(1)}>
              <rect x="7" y="4" width="10" height="14" fill="#0f2942" />
              <rect x="5" y="7" width="14" height="10" fill="#0f2942" />
            </g>
            {/* Part 2: Star Moss */}
            <g style={layerStyle(2)}>
              <rect x="6" y="14" width="12" height="3" fill="#22c55e" />
              <rect x="8" y="13" width="8" height="2" fill="#c8ff2e" />
            </g>
            {/* Part 3: Quartz Spire */}
            <g style={layerStyle(3)}>
              <rect x="8" y="8" width="3" height="6" fill="#ff4fd8" />
              <rect x="9" y="7" width="1" height="5" fill="#fbcfe8" />
            </g>
            {/* Part 4: Mini Moon */}
            <g style={layerStyle(4)}>
              <rect x="13" y="8" width="3" height="3" fill="#ffe45e" />
              <rect x="14" y="9" width="2" height="1" fill="#0f2942" />
            </g>
            {/* Part 5: Fairy Mist */}
            <g style={layerStyle(5)}>
              <rect x="11" y="11" width="2" height="2" fill="#38f9ff" />
              <rect x="14" y="12" width="1" height="1" fill="#ffffff" />
            </g>
            {/* Part 6: Brass Frame */}
            <g style={layerStyle(6)}>
              <rect x="7" y="3" width="10" height="1" fill="#ffe45e" />
              <rect x="6" y="17" width="12" height="2" fill="#f59e0b" />
              <rect x="4" y="7" width="1" height="10" fill="#ffe45e" />
              <rect x="19" y="7" width="1" height="10" fill="#ffe45e" />
            </g>
            {/* Part 7: Dewdrop Gem Crown */}
            <g style={layerStyle(7)}>
              <rect x="11" y="1" width="2" height="2" fill="#38f9ff" />
              <rect x="10" y="2" width="4" height="1" fill="#c8ff2e" />
            </g>
          </>
        );
    }
  };

  return (
    <div
      className={`relative inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      {partsCollected >= 7 && (
        <div
          aria-hidden="true"
          className="absolute inset-2 rounded-full blur-xl opacity-45 animate-pulse-halo"
          style={{ backgroundColor: accent }}
        />
      )}
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="relative pixel-art"
      >
        {renderShape()}
      </svg>
    </div>
  );
}
