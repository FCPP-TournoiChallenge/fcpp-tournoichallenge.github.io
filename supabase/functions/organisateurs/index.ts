/* © 2026 Oussama Fertini. Tous droits réservés. Utilisation réservée au FC Pays de Palluau (voir LICENSE). */
// Fonction Edge « organisateurs » : gestion des comptes organisateurs depuis le site.
// Seul un compte de rôle « admin » peut l'appeler. Elle tourne chez Supabase avec la clé secrète,
// qui ne quitte jamais le serveur (le site, lui, n'a que la clé publique).
// Actions (POST JSON) : { action: "lister" }
//                       { action: "creer", identifiant, mdp, nom }   (toujours rôle « organisateur »)
//                       { action: "mdp", user_id, mdp }
//                       { action: "supprimer", user_id }
// Déploiement : Supabase > Edge Functions > Deploy a new function > Via Editor, nom « organisateurs »,
// coller ce fichier, puis dans les réglages de la fonction désactiver « Verify JWT » (la vérification est faite ici).
import { createClient } from "npm:@supabase/supabase-js@2";

const DOMAINE = "fcpp.invalid"; // adresse technique des comptes : identifiant@fcpp.invalid (aucun e-mail n'y part jamais)
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reponse = (corps: unknown, statut = 200) =>
  new Response(JSON.stringify(corps), { status: statut, headers: { ...CORS, "Content-Type": "application/json" } });

function cleSecrete(): string {
  try {
    const cles = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
    if (cles.default) return cles.default;
    const premiere = Object.values(cles)[0];
    if (typeof premiere === "string") return premiere;
  } catch (_) { /* format inattendu : on essaie l'ancienne clé */ }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return reponse({ erreur: "Méthode non autorisée" }, 405);
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, cleSecrete(), { auth: { persistSession: false, autoRefreshToken: false } });

    // Qui appelle ? (jeton de session du site)
    const jeton = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: qui, error: errQui } = await admin.auth.getUser(jeton);
    if (errQui || !qui?.user) return reponse({ erreur: "Connexion requise" }, 401);
    const { data: moi } = await admin.from("organisateurs").select("role").eq("user_id", qui.user.id).maybeSingle();
    if (!moi || moi.role !== "admin") return reponse({ erreur: "Réservé à l'administrateur" }, 403);

    const p = await req.json().catch(() => ({}));

    if (p.action === "lister") {
      const { data, error } = await admin.from("organisateurs").select("user_id, identifiant, nom, role, cree_le").order("cree_le");
      if (error) throw error;
      const liste = [];
      for (const o of data || []) {
        const { data: u } = await admin.auth.admin.getUserById(o.user_id);
        const email = u?.user?.email || "";
        liste.push({ ...o, email: email.endsWith("@" + DOMAINE) ? "" : email, derniere: u?.user?.last_sign_in_at || null, moi: o.user_id === qui.user.id });
      }
      return reponse({ liste });
    }

    if (p.action === "creer") {
      const identifiant = String(p.identifiant || "").trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(identifiant)) return reponse({ erreur: "Identifiant : 3 à 30 caractères, lettres sans accent, chiffres, point, tiret" }, 400);
      if (String(p.mdp || "").length < 8) return reponse({ erreur: "Mot de passe : 8 caractères au moins" }, 400);
      // Un seul administrateur (déclaré dans Supabase) : le site ne crée jamais d'autre administrateur.
      const role = "organisateur";
      const { data: deja } = await admin.from("organisateurs").select("user_id").eq("identifiant", identifiant).maybeSingle();
      if (deja) return reponse({ erreur: "Cet identifiant existe déjà" }, 409);
      const { data: cree, error } = await admin.auth.admin.createUser({
        email: identifiant + "@" + DOMAINE, password: String(p.mdp), email_confirm: true,
        user_metadata: { identifiant, nom: String(p.nom || "").slice(0, 80) },
      });
      if (error) return reponse({ erreur: error.message.includes("already") ? "Cet identifiant existe déjà" : error.message }, 400);
      const { error: errIns } = await admin.from("organisateurs").insert({ user_id: cree.user.id, identifiant, nom: String(p.nom || "").slice(0, 80) || identifiant, role });
      if (errIns) { await admin.auth.admin.deleteUser(cree.user.id); throw errIns; }
      return reponse({ ok: true });
    }

    if (p.action === "mdp" || p.action === "supprimer") {
      // L'administrateur ne peut agir que sur les comptes organisateurs (pas sur un autre administrateur).
      const { data: cible } = await admin.from("organisateurs").select("role").eq("user_id", String(p.user_id)).maybeSingle();
      if (!cible) return reponse({ erreur: "Compte introuvable" }, 404);
      if (cible.role === "admin" && p.user_id !== qui.user.id) return reponse({ erreur: "Ce compte est administrateur" }, 403);
    }

    if (p.action === "mdp") {
      if (String(p.mdp || "").length < 8) return reponse({ erreur: "Mot de passe : 8 caractères au moins" }, 400);
      const { error } = await admin.auth.admin.updateUserById(String(p.user_id), { password: String(p.mdp) });
      if (error) throw error;
      return reponse({ ok: true });
    }

    if (p.action === "supprimer") {
      if (p.user_id === qui.user.id) return reponse({ erreur: "Vous ne pouvez pas supprimer votre propre compte" }, 400);
      const { error } = await admin.auth.admin.deleteUser(String(p.user_id)); // la ligne organisateurs part avec (cascade)
      if (error) throw error;
      return reponse({ ok: true });
    }

    return reponse({ erreur: "Action inconnue" }, 400);
  } catch (e) {
    return reponse({ erreur: (e as Error).message || String(e) }, 500);
  }
});
