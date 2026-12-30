# Database

*The tables and how they connect. Structure only, no user data.*

The full definition is [`lib/db/supabase-setup.sql`](../lib/db/supabase-setup.sql). It creates two identical sets of tables: `island_cleaner` (published app) and `island_cleaner_dev` (everything else).

## How the tables connect

```mermaid
erDiagram
  teams ||--o{ users : "team_id"
  partners ||--o{ users : "referred_by_partner_id, membership_partner_id"
  users ||--o{ teams : "created_by"
  users ||--o{ partners : "owner_user_id"
  users ||--o{ trash_spots : "reported_by"
  users ||--o{ trash_spot_votes : "user_id"
  users ||--o{ cleanup_reports : "user_id"
  users ||--o{ cleanup_votes : "user_id"
  users ||--o{ user_achievements : "user_id"
  users ||--o{ redemptions : "user_id"
  trash_spots ||--o{ trash_spot_votes : "spot_id"
  trash_spots ||--o{ cleanup_reports : "spot_id"
  cleanup_reports ||--o{ cleanup_votes : "cleanup_id"
  achievements ||--o{ user_achievements : "achievement_id"
  partners ||--o{ rewards : "partner_id"
  partners ||--o{ redemptions : "partner_id"
  rewards ||--o{ redemptions : "reward_id"
```

These links are kept by the app's code. The database has no foreign keys for them.

## Tables and columns

| Table | Columns |
|---|---|
| `users` | `id`, `username`, `display_name`, `email`, `profile_image_url`, `xp`, `level`, `total_cleanups`, `total_reports`, `streak_days`, `last_activity_at`, `team_id`, `home_lat`, `home_lng`, `country_code`, `city`, `city_lat`, `city_lng`, `onboarded_at`, `points_spent`, `referred_by_partner_id`, `membership_partner_id`, `membership_status`, `created_at`, `updated_at` |
| `sessions` | `sid`, `sess`, `expire` |
| `teams` | `id`, `name`, `description`, `created_by`, `created_at` |
| `trash_spots` | `id`, `latitude`, `longitude`, `severity`, `status`, `image_before_url`, `title`, `description`, `confirm_count`, `xp_reward`, `reported_by`, `report_xp`, `created_at`, `updated_at` |
| `trash_spot_votes` | `id`, `spot_id`, `user_id`, `vote`, `created_at` |
| `cleanup_reports` | `id`, `spot_id`, `user_id`, `image_after_url`, `verification_count`, `verified`, `is_first_cleaner`, `xp_awarded`, `created_at` |
| `cleanup_votes` | `id`, `cleanup_id`, `user_id`, `vote`, `created_at` |
| `achievements` | `id`, `key`, `name`, `description`, `icon_emoji`, `xp_reward`, `created_at` |
| `user_achievements` | `id`, `user_id`, `achievement_id`, `earned_at` |
| `partners` | `id`, `name`, `type`, `description`, `country_code`, `city`, `address`, `latitude`, `longitude`, `website`, `contact_email`, `status`, `owner_user_id`, `referral_code`, `created_at`, `reviewed_at` |
| `rewards` | `id`, `partner_id`, `title`, `description`, `points_cost`, `active`, `created_at` |
| `redemptions` | `id`, `reward_id`, `partner_id`, `user_id`, `code`, `points_cost`, `status`, `created_at`, `used_at` |

## How the app reaches the data

The API sends each query to one SQL function (`island_cleaner_sql` or `island_cleaner_dev_sql`). Only the secret key may call it, and it can only reach Island Cleaner's own tables. The browser never talks to the database. The API adds the badge list to `achievements` when it starts.

Changing tables: update `lib/db/src/schema/` and the setup file together, for both sets.

**Next:** [ARCHITECTURE.md](ARCHITECTURE.md)
