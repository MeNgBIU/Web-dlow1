import { BRAND_PARTS, LOGO } from "@/lib/brand";

/** The official logo and the name in two colours. The sign-in, account and admin pages show the same from lib/server/html.ts. */
export function Brand() {
  return (
    <>
      <img src={LOGO} alt="" width={36} height={36} />
      <b translate="no">
        {BRAND_PARTS[0]}
        <span>{BRAND_PARTS[1]}</span>
      </b>
    </>
  );
}
