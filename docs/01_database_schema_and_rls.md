## Table `profiles`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `display_name` | `text` |  Nullable |
| `role` | `text` |  |
| `created_at` | `timestamptz` |  |
| `total_points` | `int4` |  |
| `status` | `text` |  |

## Table `topics`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `title` | `text` |  |
| `description` | `text` |  Nullable |
| `display_order` | `int4` |  |
| `created_at` | `timestamptz` |  |
| `archived_at` | `timestamptz` |  Nullable |
| `tree_revision` | `int4` |  |

## Table `lessons`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `topic_id` | `int8` |  |
| `title` | `text` |  |
| `description` | `text` |  Nullable |
| `display_order` | `int4` |  |
| `estimated_minutes` | `int4` |  Nullable |
| `is_published` | `bool` |  |
| `created_at` | `timestamptz` |  |

## Table `lesson_prerequisites`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `lesson_id` | `int8` |  |
| `prerequisite_lesson_id` | `int8` |  |
| `created_at` | `timestamptz` |  |

## Table `lesson_progress`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `user_id` | `uuid` |  |
| `lesson_id` | `int8` |  |
| `status` | `text` |  |
| `started_at` | `timestamptz` |  Nullable |
| `completed_at` | `timestamptz` |  Nullable |
| `updated_at` | `timestamptz` |  |

## Table `lesson_sections`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `lesson_id` | `int8` |  |
| `section_type` | `text` |  |
| `title` | `text` |  Nullable |
| `content` | `text` |  |
| `display_order` | `int4` |  |
| `created_at` | `timestamptz` |  |

## Table `quizzes`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `lesson_id` | `int8` |  Nullable |
| `created_at` | `timestamptz` |  |
| `archived_at` | `timestamptz` |  Nullable |
| `accepting_attempts` | `bool` |  |
| `current_published_version_id` | `int8` |  Nullable |
| `created_by` | `uuid` |  Nullable |
| `moderation_status` | `text` |  |
| `suspension_reason` | `text` |  Nullable |
| `suspended_by` | `uuid` |  Nullable |
| `suspended_at` | `timestamptz` |  Nullable |

## Table `questions`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `question_text` | `text` |  |
| `question_type` | `text` |  |
| `display_order` | `int4` |  |
| `points` | `int4` |  |
| `created_at` | `timestamptz` |  |
| `quiz_version_id` | `int8` |  |
| `is_required` | `bool` |  |

## Table `question_options`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `question_id` | `int8` |  |
| `option_text` | `text` |  |
| `display_order` | `int4` |  |
| `created_at` | `timestamptz` |  |

## Table `quiz_attempts`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `user_id` | `uuid` |  Nullable |
| `quiz_id` | `int8` |  |
| `score` | `numeric` |  Nullable |
| `passed` | `bool` |  Nullable |
| `started_at` | `timestamptz` |  |
| `submitted_at` | `timestamptz` |  Nullable |
| `created_at` | `timestamptz` |  |
| `quiz_version_id` | `int8` |  |
| `status` | `text` |  |
| `quiz_title_snapshot` | `text` |  Nullable |
| `passing_score_snapshot` | `int4` |  Nullable |
| `graded_at` | `timestamptz` |  Nullable |

## Table `green_actions`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `title` | `text` |  |
| `description` | `text` |  Nullable |
| `points` | `int4` |  |
| `is_active` | `bool` |  |
| `created_at` | `timestamptz` |  |
| `is_repeatable` | `bool` |  |
| `category_id` | `int8` |  Nullable |

## Table `green_action_logs`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `user_id` | `uuid` |  |
| `action_id` | `int8` |  |
| `status` | `text` |  |
| `points_earned` | `int4` |  |
| `completed_at` | `timestamptz` |  Nullable |
| `created_at` | `timestamptz` |  |

## Table `green_action_details`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `action_id` | `int8` | Primary |
| `category` | `text` |  Nullable |
| `why_it_matters` | `text` |  Nullable |
| `instructions` | `jsonb` |  |
| `tips` | `jsonb` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `green_action_contents`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `detail_action_id` | `int8` |  |
| `lesson_id` | `int8` |  |
| `created_at` | `timestamptz` |  |

## Table `learning_branches`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `topic_id` | `int8` |  |
| `name` | `text` |  |
| `branch_type` | `text` |  |
| `created_at` | `timestamptz` |  |
| `archived_at` | `timestamptz` |  Nullable |

## Table `learning_nodes`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `branch_id` | `int8` |  |
| `lesson_id` | `int8` |  |
| `position` | `int4` |  |
| `x` | `numeric` |  Nullable |
| `y` | `numeric` |  Nullable |
| `removed_at` | `timestamptz` |  Nullable |
| `created_at` | `timestamptz` |  |

## Table `learning_connections`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `from_node_id` | `int8` |  |
| `to_node_id` | `int8` |  |
| `connection_type` | `text` |  |
| `created_at` | `timestamptz` |  |

## Table `learning_branch_progress`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `user_id` | `uuid` |  |
| `branch_id` | `int8` |  |
| `furthest_reached_lesson_id` | `int8` |  Nullable |
| `reached_end` | `bool` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `lesson_section_progress`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `user_id` | `uuid` |  |
| `lesson_section_id` | `int8` |  |
| `is_completed` | `bool` |  |
| `completed_at` | `timestamptz` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `lesson_content_blocks`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `section_id` | `int8` |  |
| `block_type` | `text` |  |
| `content` | `text` |  |
| `caption` | `text` |  Nullable |
| `display_order` | `int4` |  |
| `created_at` | `timestamptz` |  |

## Table `quiz_versions`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `quiz_id` | `int8` |  |
| `version_number` | `int4` |  |
| `title` | `text` |  |
| `description` | `text` |  Nullable |
| `passing_score` | `int4` |  |
| `status` | `text` |  |
| `created_by` | `uuid` |  Nullable |
| `published_by` | `uuid` |  Nullable |
| `created_at` | `timestamptz` |  |
| `published_at` | `timestamptz` |  Nullable |
| `updated_by` | `uuid` |  Nullable |
| `review_status` | `text` |  |
| `review_feedback` | `text` |  Nullable |
| `reviewed_by` | `uuid` |  Nullable |
| `reviewed_at` | `timestamptz` |  Nullable |

## Table `question_correct_answers`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `question_id` | `int8` | Primary |
| `option_id` | `int8` | Primary |

## Table `question_images`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `question_id` | `int8` |  |
| `storage_path` | `text` |  |
| `alt_text` | `text` |  Nullable |
| `display_order` | `int4` |  |
| `created_at` | `timestamptz` |  |

## Table `quiz_answers`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `attempt_id` | `int8` |  |
| `question_id` | `int8` |  |
| `quiz_version_id` | `int8` |  |
| `selected_option_id` | `int8` |  Nullable |
| `answer_text` | `text` |  Nullable |
| `question_text_snapshot` | `text` |  |
| `question_type_snapshot` | `text` |  |
| `selected_option_text_snapshot` | `text` |  Nullable |
| `max_points_snapshot` | `int4` |  |
| `points_awarded` | `numeric` |  Nullable |
| `review_status` | `text` |  |
| `feedback` | `text` |  Nullable |
| `reviewed_by` | `uuid` |  Nullable |
| `reviewed_at` | `timestamptz` |  Nullable |
| `created_at` | `timestamptz` |  |

## Table `quiz_reviewers`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `user_id` | `uuid` | Primary |
| `can_review` | `bool` |  |
| `granted_by` | `uuid` |  Nullable |
| `granted_at` | `timestamptz` |  |

## Table `resource_categories`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `name` | `text` |  Unique |
| `is_active` | `bool` |  |
| `display_order` | `int4` |  |
| `created_by` | `uuid` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `resources`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `current_published_version_id` | `uuid` |  Nullable |
| `created_by` | `uuid` |  |
| `created_at` | `timestamptz` |  |
| `archived_at` | `timestamptz` |  Nullable |

## Table `resource_versions`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `resource_id` | `uuid` |  |
| `category_id` | `uuid` |  |
| `version_number` | `int4` |  |
| `title` | `text` |  |
| `description` | `text` |  Nullable |
| `editorial_type` | `text` |  |
| `thumbnail_path` | `text` |  Nullable |
| `status` | `text` |  |
| `created_by` | `uuid` |  |
| `updated_by` | `uuid` |  |
| `published_by` | `uuid` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |
| `published_at` | `timestamptz` |  Nullable |

## Table `resource_references`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `version_id` | `uuid` |  |
| `content_block_id` | `uuid` |  Nullable |
| `kind` | `text` |  |
| `label` | `text` |  |
| `url` | `text` |  Nullable |
| `display_order` | `int4` |  |
| `created_at` | `timestamptz` |  |

## Table `resource_content_blocks`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `version_id` | `uuid` |  |
| `block_type` | `text` |  |
| `content` | `jsonb` |  |
| `display_order` | `int4` |  |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `resource_read_sessions`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `resource_version_id` | `uuid` |  |
| `started_at` | `timestamptz` |  |
| `last_accessed_at` | `timestamptz` |  |
| `completed_at` | `timestamptz` |  Nullable |

## Table `point_transactions`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `user_id` | `uuid` |  |
| `source_type` | `text` |  |
| `source_id` | `int8` |  |
| `transaction_type` | `text` |  |
| `points` | `int4` |  |
| `idempotency_key` | `text` |  |
| `description` | `text` |  Nullable |
| `metadata` | `jsonb` |  |
| `created_at` | `timestamptz` |  |

## Table `green_action_categories`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `slug` | `text` |  Unique |
| `name` | `text` |  |
| `icon` | `text` |  |
| `color` | `text` |  |
| `created_at` | `timestamptz` |  |

## Table `suggestions`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `int8` | Primary Identity |
| `user_id` | `uuid` |  |
| `category` | `text` |  |
| `title` | `text` |  |
| `description` | `text` |  |
| `status` | `text` |  |
| `admin_response` | `text` |  Nullable |
| `reviewed_by` | `uuid` |  Nullable |
| `reviewed_at` | `timestamptz` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `category_baselines`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `code` | `text` | Primary |
| `kind` | `text` |  |
| `name` | `text` |  |
| `ef_single_score` | `numeric` |  Nullable |
| `baseline_score` | `numeric` |  Nullable |
| `source` | `text` |  |
| `note` | `text` |  Nullable |

## Table `products`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `barcode` | `text` |  Nullable Unique |
| `product_name` | `text` |  |
| `brand` | `text` |  Nullable |
| `size` | `text` |  Nullable |
| `image_url` | `text` |  Nullable |
| `baseline_code` | `text` |  Nullable |
| `origin_country` | `text` |  Nullable |
| `packaging_materials` | `_text` |  |
| `certifications` | `_text` |  |
| `energy_label_stars` | `int4` |  Nullable |
| `contains_palm_oil` | `bool` |  Nullable |
| `palm_oil_rspo` | `bool` |  Nullable |
| `off_environmental_score` | `numeric` |  Nullable |
| `data_source` | `text` |  |
| `verified` | `bool` |  |
| `raw_data` | `jsonb` |  Nullable |
| `created_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |

## Table `product_scans`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `product_id` | `uuid` |  |
| `method` | `text` |  |
| `green_score` | `numeric` |  Nullable |
| `green_grade` | `text` |  Nullable |
| `method_version` | `text` |  |
| `scanned_at` | `timestamptz` |  |

## Table `product_requests`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `user_id` | `uuid` |  |
| `barcode` | `text` |  |
| `product_name` | `text` |  Nullable |
| `note` | `text` |  Nullable |
| `status` | `text` |  |
| `reviewed_by` | `uuid` |  Nullable |
| `created_at` | `timestamptz` |  |
| `reviewed_at` | `timestamptz` |  Nullable |

## Table `profile_details`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `user_id` | `uuid` | Primary |
| `display_name` | `text` |  |
| `age` | `int2` |  Nullable |
| `address` | `text` |  |
| `education` | `text` |  |
| `school` | `text` |  |
| `bio` | `text` |  |
| `avatar_path` | `text` |  Nullable |
| `cover_path` | `text` |  Nullable |
| `first_name` | `text` |  Nullable |
| `last_name` | `text` |  Nullable |
| `birth_date` | `date` |  Nullable |
| `avatar_crop` | `jsonb` |  Nullable |
| `cover_crop` | `jsonb` |  Nullable |

## RLS Policies

### `green_actions`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Students can read active actions` | SELECT | authenticated | PERMISSIVE | `((is_active = true) OR is_admin())` | — |
| `Admins can manage actions` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |

### `green_action_details`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Students can read active action details` | SELECT | authenticated | PERMISSIVE | `((EXISTS ( SELECT 1    FROM green_actions   WHERE ((green_actions.id = green_action_details.action_id) AND (green_actions.is_active = true)))) OR is_admin())` | — |
| `Admins can manage action details` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |

### `green_action_contents`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Students can read active action contents` | SELECT | authenticated | PERMISSIVE | `((EXISTS ( SELECT 1    FROM (green_action_details d      JOIN green_actions a ON ((a.id = d.action_id)))   WHERE ((d.action_id = green_action_contents.detail_action_id) AND (a.is_active = true)))) OR is_admin())` | — |
| `Admins can manage action contents` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |

### `green_action_logs`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Users can read their own action logs` | SELECT | authenticated | PERMISSIVE | `((user_id = ( SELECT auth.uid() AS uid)) OR is_admin())` | — |
| `Admins can manage action logs` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |

### `profiles`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Users can read their own profile` | SELECT | authenticated | PERMISSIVE | `(auth.uid() = id)` | — |

### `topics`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Admins manage topics` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `Students read available topics` | SELECT | authenticated | PERMISSIVE | `(EXISTS ( SELECT 1    FROM lessons l   WHERE ((l.topic_id = topics.id) AND (l.is_published = true))))` | — |

### `lessons`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Admins manage lessons` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `Students read published lessons` | SELECT | authenticated | PERMISSIVE | `(is_published = true)` | — |

### `lesson_sections`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Admins manage lesson sections` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `Students read published lesson sections` | SELECT | authenticated | PERMISSIVE | `(EXISTS ( SELECT 1    FROM lessons l   WHERE ((l.id = lesson_sections.lesson_id) AND (l.is_published = true))))` | — |

### `lesson_prerequisites`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Admins manage lesson prerequisites` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `Students read published lesson prerequisites` | SELECT | authenticated | PERMISSIVE | `(EXISTS ( SELECT 1    FROM lessons l   WHERE ((l.id = lesson_prerequisites.lesson_id) AND (l.is_published = true))))` | — |

### `learning_branches`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Admins manage learning branches` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `Students read active learning branches` | SELECT | authenticated | PERMISSIVE | `(EXISTS ( SELECT 1    FROM (learning_nodes n      JOIN lessons l ON ((l.id = n.lesson_id)))   WHERE ((n.branch_id = learning_branches.id) AND (n.removed_at IS NULL) AND (l.is_published = true))))` | — |

### `learning_nodes`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Admins manage learning nodes` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `Students read active learning nodes` | SELECT | authenticated | PERMISSIVE | `((removed_at IS NULL) AND (EXISTS ( SELECT 1    FROM lessons l   WHERE ((l.id = learning_nodes.lesson_id) AND (l.is_published = true)))))` | — |

### `learning_connections`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Admins manage learning connections` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `Students read published learning connections` | SELECT | authenticated | PERMISSIVE | `(EXISTS ( SELECT 1    FROM (((learning_nodes n1      JOIN lessons l1 ON ((l1.id = n1.lesson_id)))      JOIN learning_nodes n2 ON ((n2.id = learning_connections.to_node_id)))      JOIN lessons l2 ON ((l2.id = n2.lesson_id)))   WHERE ((n1.id = learning_connections.from_node_id) AND (n1.removed_at IS NULL) AND (n2.removed_at IS NULL) AND (l1.is_published = true) AND (l2.is_published = true))))` | — |

### `learning_branch_progress`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Admins manage branch progress` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `Students read own branch progress` | SELECT | authenticated | PERMISSIVE | `(user_id = ( SELECT auth.uid() AS uid))` | — |

### `lesson_section_progress`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Admins manage section progress` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `Students read own section progress` | SELECT | authenticated | PERMISSIVE | `(user_id = ( SELECT auth.uid() AS uid))` | — |

### `lesson_progress`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Admins manage lesson progress` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `Students read own lesson progress` | SELECT | authenticated | PERMISSIVE | `(user_id = ( SELECT auth.uid() AS uid))` | — |

### `lesson_content_blocks`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Admins manage lesson content blocks` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `Students read published lesson content blocks` | SELECT | authenticated | PERMISSIVE | `(EXISTS ( SELECT 1    FROM (lesson_sections ls      JOIN lessons l ON ((l.id = ls.lesson_id)))   WHERE ((ls.id = lesson_content_blocks.section_id) AND (l.is_published = true))))` | — |

### `quizzes`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `quizzes_admin_all` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `quizzes_student_read` | SELECT | authenticated | PERMISSIVE | `can_read_quiz(id)` | — |

### `quiz_versions`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `quiz_versions_admin_all` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `quiz_versions_student_read` | SELECT | authenticated | PERMISSIVE | `can_read_quiz_version(id)` | — |

### `questions`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `questions_admin_all` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `questions_student_read` | SELECT | authenticated | PERMISSIVE | `can_read_quiz_version(quiz_version_id)` | — |

### `question_options`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `question_options_admin_all` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `question_options_student_read` | SELECT | authenticated | PERMISSIVE | `can_read_quiz_question(question_id)` | — |

### `question_correct_answers`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `correct_answers_admin_all` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `correct_answers_reviewer_read` | SELECT | authenticated | PERMISSIVE | `can_review_quizzes()` | — |

### `question_images`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `question_images_admin_all` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `question_images_student_read` | SELECT | authenticated | PERMISSIVE | `can_read_quiz_question(question_id)` | — |

### `quiz_attempts`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `quiz_attempts_admin_all` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `quiz_attempts_student_read` | SELECT | authenticated | PERMISSIVE | `(user_id = ( SELECT auth.uid() AS uid))` | — |
| `quiz_attempts_reviewer_read` | SELECT | authenticated | PERMISSIVE | `can_review_quizzes()` | — |

### `quiz_answers`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `quiz_answers_admin_all` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |
| `quiz_answers_student_read` | SELECT | authenticated | PERMISSIVE | `(EXISTS ( SELECT 1    FROM quiz_attempts a   WHERE ((a.id = quiz_answers.attempt_id) AND (a.user_id = ( SELECT auth.uid() AS uid)))))` | — |
| `quiz_answers_reviewer_read` | SELECT | authenticated | PERMISSIVE | `can_review_quizzes()` | — |
| `quiz_answers_reviewer_update` | UPDATE | authenticated | PERMISSIVE | `can_review_quizzes()` | `can_review_quizzes()` |

### `quiz_reviewers`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `quiz_reviewers_admin_all` | ALL | authenticated | PERMISSIVE | `is_admin()` | `is_admin()` |

### `resource_categories`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `resource_categories_select` | SELECT | authenticated | PERMISSIVE | `(is_admin() OR (is_active = true))` | — |

### `resources`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `resources_select` | SELECT | authenticated | PERMISSIVE | `(is_admin() OR resource_is_student_visible(id))` | — |

### `resource_versions`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `resource_versions_select` | SELECT | authenticated | PERMISSIVE | `(is_admin() OR resource_version_is_student_visible(id))` | — |

### `resource_references`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `resource_references_select` | SELECT | authenticated | PERMISSIVE | `(is_admin() OR resource_version_is_student_visible(version_id))` | — |

### `resource_content_blocks`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `resource_content_blocks_select` | SELECT | authenticated | PERMISSIVE | `(is_admin() OR resource_version_is_student_visible(version_id))` | — |

### `resource_read_sessions`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `resource_read_sessions_select` | SELECT | authenticated | PERMISSIVE | `(user_id = ( SELECT auth.uid() AS uid))` | — |

### `point_transactions`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Users can read their own point transactions` | SELECT | authenticated | PERMISSIVE | `((user_id = ( SELECT auth.uid() AS uid)) OR is_admin())` | — |

### `green_action_categories`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Authenticated users can read green action categories` | SELECT | authenticated | PERMISSIVE | `true` | — |

### `suggestions`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Users can read their own suggestions` | SELECT | authenticated | PERMISSIVE | `((user_id = ( SELECT auth.uid() AS uid)) OR is_admin())` | — |

### `profile_details`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Members manage only their own details` | ALL | authenticated | PERMISSIVE | `(user_id = ( SELECT auth.uid() AS uid))` | `(user_id = ( SELECT auth.uid() AS uid))` |

