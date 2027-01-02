/** The shape of a post as the composer sends it. */
import { z } from 'zod';
import type { PostContent } from './post-rules';

const caption = z.string().max(70_000);

export const PostInput = z
  .object({
    title: z.string().max(300),
    caption,
    platforms: z
      .array(
        z
          .object({
            platform: z.enum(['instagram', 'facebook', 'tiktok', 'youtube']),
            accountId: z.string().regex(/^[\w-]{1,100}$/),
            caption: caption.nullable(),
            tiktok: z
              .object({
                comments: z.boolean(),
                duets: z.boolean(),
                stitches: z.boolean(),
                ownBrand: z.boolean(),
              })
              .strict()
              .optional(),
          })
          .strict()
      )
      .max(10)
      .refine((targets) => new Set(targets.map((target) => target.accountId)).size === targets.length, {
        message: 'Choose each account once',
      }),
    media_ids: z.array(z.string().uuid()).max(50),
    source_ids: z.array(z.string().uuid()).max(200),
    cover_asset_id: z.string().uuid().nullable(),
    cover_ms: z.number().int().min(0).nullable(),
    no_client_footage: z.boolean(),
    scheduled_for: z.string().datetime({ offset: true }).nullable(),
  })
  .strict() satisfies z.ZodType<PostContent>;
