export type BannerHue = "blue" | "teal" | "green" | "yellow" | "gray" | "ai";
export type BannerShape = 0 | 1 | 2 | 3;

export const shapeFor = (key: string): BannerShape => ([...key].reduce((n, c) => n + c.charCodeAt(0), 0) % 4) as BannerShape;

export const bannerDialogClass = "gap-0 overflow-hidden p-0 sm:max-w-lg";
