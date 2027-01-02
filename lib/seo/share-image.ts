// Share images. Naver, Google and messengers crop them to a square, so everything stays in the middle square.
// Naver's guide asks for an image of its own on each page and may not use a logo repeated on many pages, so
// pages people search for have their own card (scripts/build-share-cards.mjs); the home page and the remaining
// pages use the logo (scripts/build-og-logo.mjs). Use a new file name when a picture changes: Naver and
// KakaoTalk keep the old picture for the same address.
const origin = "https://resetedu.kr";

export const shareImage = {
  url: origin + "/images/brand/og-logo-v2.png",
  width: 1200,
  height: 630,
  alt: "리셋재범방지교육센터 로고",
};

export const shareCard = (name: string, title: string) => ({
  url: `${origin}/images/og/cards/${name}.png`,
  width: 1200,
  height: 630,
  alt: title,
});
