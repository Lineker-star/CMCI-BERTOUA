import { m } from "./i18n";
import { supabase } from "./supabase";

export type Mailed = { ok: boolean; error?: string; [k: string]: unknown };
/** Asks the site's own server (public/api/mail.php) to send an e-mail. */
export async function mailer(action: "status" | "setup" | "code" | "reply" | "notice", data: Record<string, unknown> = {}): Promise<Mailed> {
  try {
    const token = action === "notice" ? "" : (await supabase?.auth.getSession())?.data.session?.access_token ?? "";
    const r = await fetch(`/api/mail.php?do=${action}`, { method: "POST", headers: { "Content-Type": "application/json", ...(token && { "X-Session": token }) }, body: JSON.stringify(data), keepalive: action === "notice" });
    return (await r.json()) as Mailed;
  } catch { return { ok: false, error: "offline" }; }
}
const ERRORS: Record<string, string> = {
  connect: m("Le serveur d’e-mail ne répond pas. Vérifiez son adresse et le port."), auth: m("Le serveur d’e-mail refuse cet identifiant ou ce mot de passe."), sender: m("Le serveur d’e-mail refuse l’adresse d’expéditeur."),
  address: m("Cette adresse e-mail ne peut pas recevoir de message."), refused: m("Le serveur d’e-mail a refusé le message. Réessayez plus tard."), config: m("L’envoi d’e-mails n’est pas encore configuré."),
  limit: m("Trop de codes demandés. Attendez une minute avant de recommencer."), session: m("Votre session n’est plus valable. Reconnectez-vous."), store: m("Le serveur ne peut pas enregistrer ces réglages. Contactez votre hébergeur."),
  database: m("La base de données n’est pas à jour : exécutez les dernières migrations dans Supabase."), invalid: m("Vérifiez les champs : une valeur manque ou n’est pas valide."),
};
export const mailError = (e?: string) => ERRORS[e ?? ""] ?? m("Le serveur d’envoi n’a pas répondu. Réessayez dans un instant.");
