// safezone.mjs: the parts of a 9:16 frame that Reels, TikTok and Shorts cover with their own text and buttons.
//
// Shares of the frame (1080×1920: top 269 px, bottom 384 px, sides 65 px, the button column x ≥ 896 below y 1152):
//   top 14 % and sides 6 %: Meta's Reels safe zone, published as percentages (as reported by Hopper HQ's "Instagram
//     Reel Size in 2026", read 14 Dec 2026). Artem Novitckii's animation skills draw a similar frame (220 px top).
//   bottom 20 %: the platform's caption and account line (recipes/social.md, "the bottom fifth"). Meta asks ads for 35 %;
//     an organic film's own captions sit in the middle band (35–65 %), which clears both.
//   the button column: like, comment, share and the audio disc stack along the right edge, x above ~900
//     (recipes/social.md), from about 60 % down (Meta: "bottom right 40 %").
// Only 9:16 frames have these; 16:9 and 1:1 films are left alone.
export const SAFE_9X16 = { top: 0.14, bottom: 0.2, side: 0.06, buttonsX: 0.83, buttonsY: 0.6 };

/** Is a w×h frame 9:16 (within 2 %)? */
export const isPortrait = (w, h) => w > 0 && Math.abs(h / w - 16 / 9) / (16 / 9) < 0.02;

/** The covered zones of a w×h 9:16 frame, as rectangles in its pixels: [{ name, x, y, w, h }]. Empty for other shapes. */
export function coveredZones(w, h, z = SAFE_9X16) {
  if (!isPortrait(w, h)) return [];
  const top = Math.round(h * z.top), bottom = Math.round(h * z.bottom), side = Math.round(w * z.side);
  const bx = Math.round(w * z.buttonsX), by = Math.round(h * z.buttonsY);
  return [
    { name: 'top bar', x: 0, y: 0, w, h: top },
    { name: 'bottom caption area', x: 0, y: h - bottom, w, h: bottom },
    { name: 'left edge', x: 0, y: 0, w: side, h },
    { name: 'right edge', x: w - side, y: 0, w: side, h },
    { name: 'button column', x: bx, y: by, w: w - bx, h: h - by },
  ];
}

/** Which covered zones a box { x, y, w, h } enters, by name (by more than 1 px, so a box touching the line passes). */
export function zonesEntered(box, w, h, z = SAFE_9X16) {
  return coveredZones(w, h, z).filter((r) => box.x + box.w > r.x + 1 && box.x < r.x + r.w - 1 && box.y + box.h > r.y + 1 && box.y < r.y + r.h - 1).map((r) => r.name);
}
