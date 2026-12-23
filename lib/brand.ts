/** The public name of the website, spelled exactly like this. Internal identifiers keep the old word "angkor". */
export const BRAND = "Dlowfinancial";
/** The name in its two colours: one word, no space between the parts. Looks: `.brand` in app/shell.css and `.name` in lib/server/html.ts. */
export const BRAND_PARTS = [BRAND.slice(0, 4), BRAND.slice(4)] as const;
/** The owner's official round logo, made smaller from docs/brand. It is never a person's picture: those are in components/Avatar.tsx. */
export const LOGO = "/brand/logo.webp";
export const ICONS = { small: "/brand/icon-32.png", large: "/brand/icon-192.png", apple: "/brand/apple-touch-icon.png" };
