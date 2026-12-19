/** Account numbers are only ever stored and shown as their last three digits. */
export const mask = (login: unknown) => {
  const s = String(login ?? "").replace(/\D/g, "");
  return s ? "•••" + s.slice(-3) : "•••";
};
