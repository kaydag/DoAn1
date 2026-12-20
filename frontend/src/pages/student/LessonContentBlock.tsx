import type { ContentBlock } from '../../services/mockLessonService'
import { getLessonStorageImageUrl } from '../../services/lessonImageService'

type Props = {
  block: ContentBlock
}

export default function LessonContentBlock({ block }: Props) {
  switch (block.type) {
    case 'text':
      return (
        <div className="student-lesson-block student-lesson-block--text">
          <p>{block.content}</p>
        </div>
      )

    case 'image': {
      const imageUrl = getLessonStorageImageUrl(block.content)

      return (
        <figure className="student-lesson-block student-lesson-block--image">
          {imageUrl ? (
            <img src={imageUrl} alt={block.caption || 'Lesson illustration'} />
          ) : (
            <div className="student-lesson-block__placeholder">
              Image unavailable
            </div>
          )}

          {block.caption && <figcaption>{block.caption}</figcaption>}
        </figure>
      )
    }

    case 'video':
      return (
        <div className="student-lesson-block student-lesson-block--video">
          {block.content ? (
            <video controls preload="metadata">
              <source src={block.content} />
              Your browser does not support video playback.
            </video>
          ) : (
            <div className="student-lesson-block__placeholder">
              Video unavailable
            </div>
          )}

          {block.caption && <p>{block.caption}</p>}
        </div>
      )

    default:
      return (
        <div className="student-lesson-block__placeholder">
          Unsupported content block.
        </div>
      )
  }
}