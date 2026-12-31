# Migration review index

Static index of migration files. RLS and policy mentions refer only to that file and do not establish the final database state. Verify against the deployed catalog and migration history.

| Migration | Tables created | RLS / policies / privileged functions |
|---|---|---|
| [supabase/migrations/001_initial_schema.sql:1](../../supabase/migrations/001_initial_schema.sql#L1) | users:14, subjects:45, study_sets:89, flashcards:133, study_sessions:177, card_reviews:216, achievements:249, calendar_events:279, bookmarks:324, reading_progress:349, analytics_events:375 | RLS 11 (first 31), policy 27 (first 34), definer 2 (first 449), index 29 (first 28) |
| [supabase/migrations/002_calendar_event_metadata.sql:1](../../supabase/migrations/002_calendar_event_metadata.sql#L1) | — | — |
| [supabase/migrations/003_create_artisan_queue_and_storage.sql:1](../../supabase/migrations/003_create_artisan_queue_and_storage.sql#L1) | artisan_queue:4 | RLS 1 (first 20), policy 8 (first 24), index 3 (first 47) |
| [supabase/migrations/003_test_weeks.sql:1](../../supabase/migrations/003_test_weeks.sql#L1) | test_weeks:4, test_week_subjects:18 | RLS 2 (first 29), policy 2 (first 32), index 2 (first 16) |
| [supabase/migrations/004_create_ai_usage_and_embeddings.sql:1](../../supabase/migrations/004_create_ai_usage_and_embeddings.sql#L1) | ai_usage:7, embeddings:42, user_settings:127 | RLS 3 (first 19), policy 12 (first 22), index 6 (first 38) |
| [supabase/migrations/004_workspace_items.sql:1](../../supabase/migrations/004_workspace_items.sql#L1) | workspace_items:4 | RLS 1 (first 22), policy 4 (first 25), index 3 (first 17) |
| [supabase/migrations/005_public_library_and_ratings.sql:1](../../supabase/migrations/005_public_library_and_ratings.sql#L1) | deck_ratings:16 | RLS 1 (first 26), policy 7 (first 29), definer 1 (first 171), index 5 (first 11) |
| [supabase/migrations/006_notion_engine.sql:1](../../supabase/migrations/006_notion_engine.sql#L1) | notion_databases:5, notion_properties:17, notion_entries:28, notion_property_values:37, notion_views:46 | RLS 5 (first 66), policy 12 (first 72), index 5 (first 59) |
| [supabase/migrations/007_templates.sql:1](../../supabase/migrations/007_templates.sql#L1) | user_templates:4 | RLS 1 (first 19), policy 5 (first 21), index 1 (first 16) |
| [supabase/migrations/008_tasks.sql:1](../../supabase/migrations/008_tasks.sql#L1) | tasks:4 | RLS 1 (first 24), policy 4 (first 27), index 4 (first 18) |
| [supabase/migrations/009_grades.sql:1](../../supabase/migrations/009_grades.sql#L1) | grades:4 | RLS 1 (first 27), policy 4 (first 30), index 4 (first 21) |
| [supabase/migrations/010_add_avatar_url.sql:1](../../supabase/migrations/010_add_avatar_url.sql#L1) | — | — |
| [supabase/migrations/011_create_avatars_bucket.sql:1](../../supabase/migrations/011_create_avatars_bucket.sql#L1) | — | policy 4 (first 13) |
| [supabase/migrations/012_artisan_queue.sql:1](../../supabase/migrations/012_artisan_queue.sql#L1) | artisan_queue:4 | RLS 1 (first 40), policy 3 (first 43), index 3 (first 21) |
| [supabase/migrations/013_create_artisan_inbox_bucket.sql:1](../../supabase/migrations/013_create_artisan_inbox_bucket.sql#L1) | — | RLS 1 (first 11), policy 4 (first 16) |
| [supabase/migrations/014_update_study_sets_for_artisan.sql:1](../../supabase/migrations/014_update_study_sets_for_artisan.sql#L1) | — | index 2 (first 13) |
| [supabase/migrations/015_gamification_preferences.sql:1](../../supabase/migrations/015_gamification_preferences.sql#L1) | — | index 1 (first 12) |
| [supabase/migrations/016_planner_subtasks.sql:1](../../supabase/migrations/016_planner_subtasks.sql#L1) | — | index 2 (first 10) |
| [supabase/migrations/017_recurring_events.sql:1](../../supabase/migrations/017_recurring_events.sql#L1) | — | index 1 (first 11) |
| [supabase/migrations/018_learning_features.sql:1](../../supabase/migrations/018_learning_features.sql#L1) | error_log:9, active_recall_questions:61, spaced_repetition_items:108, daily_quiz_sessions:157, daily_quiz_questions:195 | RLS 5 (first 35), policy 16 (first 38), index 14 (first 29) |
| [supabase/migrations/019_inbox.sql:1](../../supabase/migrations/019_inbox.sql#L1) | inbox:9 | RLS 1 (first 24), policy 4 (first 27), index 3 (first 19) |
| [supabase/migrations/020_artisan.sql:1](../../supabase/migrations/020_artisan.sql#L1) | artisan_queue:17 | RLS 1 (first 41), policy 7 (first 43), index 2 (first 31) |
| [supabase/migrations/021_fix_artisan_decks_fk.sql:1](../../supabase/migrations/021_fix_artisan_decks_fk.sql#L1) | artisan_queue:17 | RLS 1 (first 40), policy 4 (first 42), index 2 (first 32) |
| [supabase/migrations/022_create_artisan_queue_no_fk.sql:1](../../supabase/migrations/022_create_artisan_queue_no_fk.sql#L1) | artisan_queue:15 | RLS 1 (first 39), policy 4 (first 48), index 3 (first 29) |
| [supabase/migrations/023_subjects_mastery.sql:1](../../supabase/migrations/023_subjects_mastery.sql#L1) | subjects:7, subject_chapters:22, subject_topics:34, mastery_tracking:45, subject_tests:61, subject_grades:77 | RLS 6 (first 120), policy 24 (first 133), index 8 (first 89) |
| [supabase/migrations/024_fix_subject_analytics_security.sql:1](../../supabase/migrations/024_fix_subject_analytics_security.sql#L1) | — | — |
| [supabase/migrations/025_add_subject_id_to_study_sets.sql:1](../../supabase/migrations/025_add_subject_id_to_study_sets.sql#L1) | — | index 1 (first 17) |
| [supabase/migrations/026_curriculum_content_items.sql:1](../../supabase/migrations/026_curriculum_content_items.sql#L1) | curriculum_content_items:2 | RLS 1 (first 19), policy 1 (first 20), index 1 (first 16) |
| [supabase/migrations/027_global_catalog_seed_and_observability.sql:1](../../supabase/migrations/027_global_catalog_seed_and_observability.sql#L1) | achievement_definitions:36, error_logs:52, subject_chapters:67, subject_topics:76 | RLS 4 (first 45), policy 5 (first 27), index 4 (first 21) |
| [supabase/migrations/028_content_buttons.sql:1](../../supabase/migrations/028_content_buttons.sql#L1) | content_buttons:6 | RLS 1 (first 34), policy 4 (first 37), index 4 (first 23) |
| [supabase/migrations/029_secret_subject_access.sql:1](../../supabase/migrations/029_secret_subject_access.sql#L1) | secret_subject_access:2 | RLS 1 (first 21), policy 3 (first 24), index 3 (first 16) |
| [supabase/migrations/030_add_internationalization_fields.sql:1](../../supabase/migrations/030_add_internationalization_fields.sql#L1) | — | index 6 (first 48) |
| [supabase/migrations/031_create_content_units_tables.sql:1](../../supabase/migrations/031_create_content_units_tables.sql#L1) | content_units:10, content_translations:28, curriculum_alignments:49, learning_paths:65, learning_path_steps:83, user_content_progress:94 | RLS 6 (first 153), policy 16 (first 161), index 25 (first 112) |
| [supabase/migrations/032_seed_sample_content.sql:1](../../supabase/migrations/032_seed_sample_content.sql#L1) | — | — |
| [supabase/migrations/033_create_books_schema.sql:1](../../supabase/migrations/033_create_books_schema.sql#L1) | books:10, user_book_progress:30, user_saved_books:47, book_highlights:56, book_notes:69 | RLS 5 (first 98), policy 6 (first 109), index 9 (first 84) |
| [supabase/migrations/034_add_learning_set_source_metadata.sql:1](../../supabase/migrations/034_add_learning_set_source_metadata.sql#L1) | — | index 2 (first 25) |
| [supabase/migrations/035_bronnen_bucket.sql:1](../../supabase/migrations/035_bronnen_bucket.sql#L1) | — | policy 4 (first 12) |
| [supabase/migrations/036_english_schema_names.sql:1](../../supabase/migrations/036_english_schema_names.sql#L1) | — | — |
| [supabase/migrations/037_cloud_sync_and_admin.sql:1](../../supabase/migrations/037_cloud_sync_and_admin.sql#L1) | admin_settings:9, user_book_engagement:22, homework_items:49, lesson_notes:73 | RLS 4 (first 15), policy 3 (first 43), index 3 (first 38) |
| [supabase/migrations/038_fix_artisan_queue_schema.sql:1](../../supabase/migrations/038_fix_artisan_queue_schema.sql#L1) | — | — |
| [supabase/migrations/039_reconcile_missing_tables.sql:1](../../supabase/migrations/039_reconcile_missing_tables.sql#L1) | groups:26, canvas_boards:64, user_profiles:88, study_set_progress:110, subject_analytics:135, decks:167, cards:186, lessons:230, leerset_pages:254 | RLS 9 (first 39), policy 12 (first 42), index 8 (first 36) |
| [supabase/migrations/040_bronnen_bucket_lockdown.sql:1](../../supabase/migrations/040_bronnen_bucket_lockdown.sql#L1) | — | — |
| [supabase/migrations/041_planner_task_extras.sql:1](../../supabase/migrations/041_planner_task_extras.sql#L1) | — | — |
| [supabase/migrations/042_agenda_events.sql:1](../../supabase/migrations/042_agenda_events.sql#L1) | agenda_events:10 | RLS 1 (first 24), policy 1 (first 27), index 2 (first 21) |
| [supabase/migrations/043_test_items.sql:1](../../supabase/migrations/043_test_items.sql#L1) | test_items:11 | RLS 1 (first 24), policy 1 (first 27), index 2 (first 21) |
| [supabase/migrations/044_error_entries.sql:1](../../supabase/migrations/044_error_entries.sql#L1) | error_entries:9 | RLS 1 (first 22), policy 1 (first 25), index 2 (first 19) |
| [supabase/migrations/045_unify_study_sets.sql:1](../../supabase/migrations/045_unify_study_sets.sql#L1) | — | — |
| [supabase/migrations/046_official_content_flag.sql:1](../../supabase/migrations/046_official_content_flag.sql#L1) | — | index 2 (first 15) |
| [supabase/migrations/047_fix_clone_study_set.sql:1](../../supabase/migrations/047_fix_clone_study_set.sql#L1) | — | definer 1 (first 90) |
| [supabase/migrations/048_groups_members_leaderboard.sql:1](../../supabase/migrations/048_groups_members_leaderboard.sql#L1) | group_members:8 | RLS 1 (first 20), policy 3 (first 24), definer 4 (first 54), index 2 (first 17) |
| [supabase/migrations/049_bookmarked_at.sql:1](../../supabase/migrations/049_bookmarked_at.sql#L1) | — | — |
| [supabase/migrations/050_user_signup_trigger.sql:1](../../supabase/migrations/050_user_signup_trigger.sql#L1) | — | definer 1 (first 29) |
| [supabase/migrations/051_gamification.sql:1](../../supabase/migrations/051_gamification.sql#L1) | — | — |
| [supabase/migrations/052_study_set_visibility_progress.sql:1](../../supabase/migrations/052_study_set_visibility_progress.sql#L1) | — | RLS 3 (first 20), policy 7 (first 23), index 1 (first 16) |
| [supabase/migrations/053_leaderboard_economy_columns.sql:1](../../supabase/migrations/053_leaderboard_economy_columns.sql#L1) | — | — |
| [supabase/migrations/054_usage_events.sql:1](../../supabase/migrations/054_usage_events.sql#L1) | usage_events:7 | RLS 1 (first 18), policy 1 (first 23), index 1 (first 15) |
| [supabase/migrations/055_user_plan_billing.sql:1](../../supabase/migrations/055_user_plan_billing.sql#L1) | — | index 1 (first 16) |
| [supabase/migrations/056_artisan_queue_purged_status.sql:1](../../supabase/migrations/056_artisan_queue_purged_status.sql#L1) | — | — |
| [supabase/migrations/057_chapter_content.sql:1](../../supabase/migrations/057_chapter_content.sql#L1) | book_chapters:13, chapter_content:25 | RLS 2 (first 46), policy 3 (first 11), index 2 (first 44) |
| [supabase/migrations/058_privacy_and_reports.sql:1](../../supabase/migrations/058_privacy_and_reports.sql#L1) | content_reports:17, content_takedowns:29 | RLS 2 (first 35), policy 1 (first 39), definer 6 (first 6), index 1 (first 28) |
| [supabase/migrations/059_server_economy.sql:1](../../supabase/migrations/059_server_economy.sql#L1) | economy_game_sessions:8, economy_answers:15, coin_inventory:25 | RLS 3 (first 22), definer 1 (first 73), index 2 (first 14) |
| [supabase/migrations/060_drop_dead_tables.sql:1](../../supabase/migrations/060_drop_dead_tables.sql#L1) | — | — |
| [supabase/migrations/061_arcade_lobbies_scores.sql:1](../../supabase/migrations/061_arcade_lobbies_scores.sql#L1) | game_high_scores:2, lobbies:16, lobby_players:28, lobby_events:36, lobby_questions:46, lobby_answers:52 | RLS 6 (first 10), policy 4 (first 12), definer 3 (first 68), index 2 (first 27) |
