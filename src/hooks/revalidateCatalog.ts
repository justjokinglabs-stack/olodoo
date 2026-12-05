import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
} from 'payload'
import { revalidatePath, revalidateTag } from 'next/cache'
import { writeAudit } from './audit'

type SluggedDoc = {
  id: string | number
  slug?: string | null
  code?: string | null
  letters?: string | null
  title?: string | null
  prompt?: string | null
  _status?: 'draft' | 'published' | null
}

/**
 * The game reads published documents only, so saving a never-published draft cannot change it (P2.05).
 * Publishing, editing a published doc and unpublishing (draft over published) all can.
 */
export function changesPublished(
  doc?: Pick<SluggedDoc, '_status'> | null,
  previousDoc?: Pick<SluggedDoc, '_status'> | null,
) {
  return doc?._status !== 'draft' || previousDoc?._status === 'published'
}

function safeRevalidate(tags: string[]) {
  try {
    for (const tag of tags) {
      if (tag) {
        revalidateTag(tag, { expire: 0 })
      }
    }
    revalidatePath('/')
  } catch {
    // Payload CLI runs outside the Next.js request/cache runtime; ignore safely there.
  }
}

const resourceIdOf = (doc?: SluggedDoc | null) =>
  doc?.code || doc?.letters || doc?.slug || String(doc?.id ?? 'record')

export function createCatalogAfterChangeHook(options: {
  listTag: string
  detailPrefix: string
  resourcePrefix: string
}): CollectionAfterChangeHook<SluggedDoc> {
  return async ({ doc, previousDoc, operation, req }) => {
    if (!req.context.disableRevalidate && changesPublished(doc, previousDoc)) {
      const tags = [options.listTag, 'olodo-catalog']
      if (doc?.slug) tags.push(`${options.detailPrefix}:${doc.slug}`)
      if (previousDoc?.slug && previousDoc.slug !== doc?.slug) {
        tags.push(`${options.detailPrefix}:${previousDoc.slug}`)
      }
      safeRevalidate(tags)
    }

    const resourceId = resourceIdOf(doc)
    await writeAudit(req, {
      actionCode: `${options.resourcePrefix.toUpperCase()}_${operation === 'create' ? 'CREATE' : 'UPDATE'}`,
      resourceKey: `${options.resourcePrefix}.${resourceId}`,
      summary:
        doc?.title || doc?.prompt || doc?.letters || `Updated ${options.resourcePrefix} ${resourceId}`,
      diffSnapshot: {
        operation,
        after: { id: doc?.id, slug: doc?.slug, code: doc?.code, letters: doc?.letters },
      },
    })

    return doc
  }
}

export function createCatalogAfterDeleteHook(options: {
  listTag: string
  detailPrefix: string
  resourcePrefix: string
}): CollectionAfterDeleteHook<SluggedDoc> {
  return async ({ doc, req }) => {
    if (!req.context.disableRevalidate) {
      const tags = [options.listTag, 'olodo-catalog']
      if (doc?.slug) tags.push(`${options.detailPrefix}:${doc.slug}`)
      safeRevalidate(tags)
    }

    const resourceId = resourceIdOf(doc)
    await writeAudit(req, {
      actionCode: `${options.resourcePrefix.toUpperCase()}_DELETE`,
      resourceKey: `${options.resourcePrefix}.${resourceId}`,
      summary: `Deleted ${options.resourcePrefix} ${resourceId}`,
      diffSnapshot: { operation: 'delete', before: { id: doc?.id, slug: doc?.slug, code: doc?.code, letters: doc?.letters } },
    })

    return doc
  }
}

export const revalidateMechanicsGlobal: GlobalAfterChangeHook = async ({
  doc,
  previousDoc,
  req,
}) => {
  if (!req.context.disableRevalidate && changesPublished(doc, previousDoc)) {
    safeRevalidate(['olodo-mechanics', 'olodo-catalog'])
  }

  await writeAudit(req, {
    actionCode: 'MECHANICS_UPDATE',
    resourceKey: 'mechanics.global',
    summary: `Default strikes: ${doc?.defaultStrikeThreshold ?? 3}, Quick Fire: ${doc?.quickFireSeconds ?? 5}s`,
    diffSnapshot: {
      quickFireSeconds: doc?.quickFireSeconds,
      defaultStrikeThreshold: doc?.defaultStrikeThreshold,
      juryConsensusMode: doc?.juryConsensusMode,
    },
  })

  return doc
}
