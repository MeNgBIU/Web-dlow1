"use client";
import { LogIn, UserPlus } from "lucide-react";
import { Modal, type T } from "./ui";

/** Shown when a guest opens something personal. `back` is where the person returns after signing in. */
export default function SignIn({ t, back, register, close }: { t: T; back: string; register: boolean; close: () => void }) {
  const to = "?return_to=" + encodeURIComponent(back);
  return (
    <Modal title={t("ចូល ឬបង្កើតគណនី", "Sign in or create an account")} close={close}>
      <p>
        {t(
          "ផ្នែកនេះសម្រាប់ទិន្នន័យផ្ទាល់ខ្លួន៖ គណនី MT5, P&L និងប្រវត្តិជួញដូរ។ ក្រោយចូលរួច អ្នកនឹងទៅដល់ផ្នែកនោះភ្លាម។",
          "This part is personal: your MT5 accounts, P&L and trade history. After signing in you go straight to it.",
        )}
      </p>
      <a className="primary" href={"/signin-with-chatgpt" + to}>
        <LogIn size={18} /> {t("ចូលគណនី", "Sign in")}
      </a>
      {register && (
        <a className="outline" href={"/account/register" + to}>
          <UserPlus size={18} /> {t("បង្កើតគណនី", "Create an account")}
        </a>
      )}
      <small>{t("ក្រាហ្វ ព័ត៌មាន ប្រតិទិនសេដ្ឋកិច្ច មេរៀន និង Broker មិនចាំបាច់មានគណនីទេ។", "The chart, news, economic calendar, academy and brokers need no account.")}</small>
    </Modal>
  );
}
