-- A fresh database has no seeded admin. Disable the legacy account if its password is unchanged.
UPDATE users
SET enabled = FALSE
WHERE role = 'ADMIN'
  AND sha256(convert_to(password_hash, 'UTF8')) =
      decode('774c7d46882070bde820fb965e6878b893067d8be0413d1e6db9be496eff37cb', 'hex');
