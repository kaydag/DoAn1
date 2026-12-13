
import {
  getResourceImageUrl,
  type ResourceContentBlock,
  type TextBlockContent,
  type ImageBlockContent,
  type VideoBlockContent,
  type LinkBlockContent,
} from '../../services/resourceService'

type Props = {
  blocks: ResourceContentBlock[]
}

function getSafeUrl(value: string): URL | null {
  try {
    const url = new URL(value)

    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return null
    }

    return url
  } catch {
    return null
  }
}

function getVideoEmbedUrl(value: string): string | null {
  const url = getSafeUrl(value)

  if (!url) return null

  const hostname = url.hostname.replace(/^www\./, '')

  // YouTube
  if (hostname === 'youtube.com' || hostname === 'm.youtube.com') {
    const videoId = url.searchParams.get('v')

    return videoId
      ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`
      : null
  }

  if (hostname === 'youtu.be') {
    const videoId = url.pathname.slice(1)

    return videoId
      ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`
      : null
  }

  // Vimeo
  if (hostname === 'vimeo.com') {
    const videoId = url.pathname.split('/').filter(Boolean)[0]

    return videoId && /^\d+$/.test(videoId)
      ? `https://player.vimeo.com/video/${videoId}`
      : null
  }

  return null
}

function TextBlock({ content }: { content: TextBlockContent }) {
  return (
    <section className="resource-block resource-text-block">
      {content.heading && <h2>{content.heading}</h2>}
      <p>{content.body}</p>
    </section>
  )
}

function ImageBlock({ content }: { content: ImageBlockContent }) {
  const imageUrl = getResourceImageUrl(content.image_path)

  return (
    <figure className="resource-block resource-image-block">
      {imageUrl && (
        <img
          src={imageUrl}
          alt={content.alt_text || content.caption || 'Resource image'}
          loading="lazy"
        />
      )}

      {content.caption && (
        <figcaption>{content.caption}</figcaption>
      )}
    </figure>
  )
}

function VideoBlock({ content }: { content: VideoBlockContent }) {
  const safeUrl = getSafeUrl(content.url)
  const embedUrl = getVideoEmbedUrl(content.url)

  const isDirectVideo =
    safeUrl && /\.(mp4|webm|ogg)$/i.test(safeUrl.pathname)

  return (
    <section className="resource-block resource-video-block">
      {content.title && <h2>{content.title}</h2>}

      {content.description && <p>{content.description}</p>}

      {embedUrl ? (
        <div className="resource-video-frame">
          <iframe
            src={embedUrl}
            title={content.title || 'Resource video'}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            loading="lazy"
          />
        </div>
      ) : isDirectVideo ? (
        <video controls preload="metadata">
          <source src={safeUrl.href} />
          Your browser does not support video playback.
        </video>
      ) : safeUrl ? (
        <a href={safeUrl.href} target="_blank" rel="noopener noreferrer">
          Watch video on external website ↗
        </a>
      ) : (
        <p>Video URL is unavailable.</p>
      )}
    </section>
  )
}

function LinkBlock({ content }: { content: LinkBlockContent }) {
  const safeUrl = getSafeUrl(content.url)

  return (
    <section className="resource-block resource-link-block">
      {content.title && <h2>{content.title}</h2>}

      {content.description && <p>{content.description}</p>}

      {safeUrl ? (
        <a
          href={safeUrl.href}
          target="_blank"
          rel="noopener noreferrer"
        >
          Visit external resource ↗
        </a>
      ) : (
        <p>Link is unavailable.</p>
      )}
    </section>
  )
}

export default function ResourceBlockRenderer({ blocks }: Props) {
  return (
    <div className="resource-block-list">
      {blocks.map(block => {
        switch (block.block_type) {
          case 'text':
            return (
              <TextBlock key={block.id} content={block.content} />
            )

          case 'image':
            return (
              <ImageBlock key={block.id} content={block.content} />
            )

          case 'video':
            return (
              <VideoBlock key={block.id} content={block.content} />
            )

          case 'link':
            return (
              <LinkBlock key={block.id} content={block.content} />
            )

          default:
            return null
        }
      })}
    </div>
  )
}
