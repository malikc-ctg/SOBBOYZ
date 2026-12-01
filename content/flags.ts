/**
 * Content approval flags.
 *
 * SHOW_UNCONFIRMED is the single master switch for every item tagged
 * [CONFIRM] in CONTENT_TODO.md. Leave it false in production until the
 * founders have approved each item. Individual items can also be approved
 * one at a time by setting their own `confirmed: true` in the content files.
 */
export const SHOW_UNCONFIRMED = false;

/** Shows the drawings / ITB upload field on the construction form.
 *  Requires a private `bid-documents` Supabase storage bucket (see CONTENT_TODO.md). */
export const ENABLE_BID_UPLOAD = false;

/** True when an item is approved on its own or the master switch is on. */
export const show = (confirmed: boolean) => confirmed || SHOW_UNCONFIRMED;
