# Supabase Storage Configuration

## 1. Overview

The Green Habit application uses three Supabase Storage buckets to manage media files:

- `profile-media`
- `resource-images`
- `quiz-images`

Each bucket has separate storage policies to control access to files.

## 2. Bucket Configuration

| Bucket | Visibility | File Size Limit | Allowed MIME Types |
|---|---|---|---|
| `profile-media` | Not confirmed | 5 MB | `image/webp` |
| `resource-images` | Public | Default 50 MB | Any |
| `quiz-images` | Not confirmed | Default 50 MB | Any |

Versioning is not enabled for the three buckets.

## 3. Storage Access Policies

### 3.1. `profile-media`

This bucket stores profile-related media.

| Policy | Operation | Applied Role |
|---|---|---|
| Read own profile media | SELECT | authenticated |
| Add own profile media | INSERT | authenticated |
| Remove own profile media | DELETE | authenticated |

The three policies use the following ownership condition:

```sql
(bucket_id = 'profile-media'::text)
AND
((storage.foldername(name))[1] = (SELECT auth.uid())::text)
```

This condition restricts access to files whose first folder name matches the authenticated user's UUID.

Consequently, users are intended to read, upload, and delete files within their own UUID-named folders.

### 3.2. `resource-images`

This is a public bucket used for resource-related images.

| Policy | Operation | Applied Role |
|---|---|---|
| Admins can upload resource images | INSERT | authenticated |
| Admins can update resource images | UPDATE | authenticated |
| Admins can delete resource images | DELETE | authenticated |
| Authenticated users can view resource images | SELECT | authenticated |

The upload policy has the following condition:

```sql
(bucket_id = 'resource-images'::text)
AND is_admin()
```

This restricts uploads to administrators.

The policy names indicate that resource image management is intended to be administrator-controlled, while authenticated users can view the images.

### 3.3. `quiz-images`

This bucket stores quiz-related images.

| Policy | Operation | Applied Role |
|---|---|---|
| Authenticated users can view quiz images | SELECT | authenticated |
| Admins can upload quiz images | INSERT | authenticated |
| Admins can update quiz images | UPDATE | authenticated |
| Admins can delete quiz images | DELETE | authenticated |

The policy names indicate that authenticated users can view quiz images, while upload, update, and deletion are intended to be restricted to administrators.

## 4. Access Control Summary

| Bucket | Read | Upload | Update | Delete |
|---|---|---|---|---|
| `profile-media` | Own files | Own folder | No policy listed | Own files |
| `resource-images` | Authenticated users | Admins | Admins | Admins |
| `quiz-images` | Authenticated users | Admins | Admins | Admins |

## 5. Security Notes and Limitations

- Storage access is managed through Supabase Storage policies.
- Profile media policies use the authenticated user's UUID to enforce folder-based ownership.
- Resource and quiz image policies separate viewing permissions from administrative file management.
- The resource image bucket is configured as public.
- The visibility settings of the profile media and quiz image buckets have not yet been confirmed.
- The policy descriptions above are based on their configured names and the conditions collected. The complete SQL expressions of every policy have not been independently inspected.

## 6. Conclusion

Supabase Storage provides separate locations and access policies for profile media, resource images, and quiz images. The configuration supports user-specific profile media and administrator-managed educational content images, with access controlled through bucket policies.