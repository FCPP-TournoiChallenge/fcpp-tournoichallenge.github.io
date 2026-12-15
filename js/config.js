/* Connexion à la base Supabase.
   Laissez les deux valeurs vides pour le mode démonstration (données dans le navigateur).
   Supabase > Project Settings > API Keys : l'adresse du projet et la clé « publishable » (sb_publishable_…).
   Cette clé est faite pour être publique : la sécurité vient des règles de la base (schema.sql).
   Ne mettez JAMAIS ici une clé secrète (sb_secret_…) ni l'ancienne clé « service_role ». */
window.CONFIG_SUPABASE = {
  url: "https://rzunkwvbdpvpsolkjtcr.supabase.co",
  cle: "sb_publishable_DvOUAD8BOlpQe-YIITWAEA_ZC8ahPmP"
};
