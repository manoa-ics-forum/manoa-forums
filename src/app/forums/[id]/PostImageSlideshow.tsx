'use client';

import Image from 'next/image';
import { useState } from 'react';
import styles from './page.module.css';

type PostImageSlideshowProps = {
  postId: number;
  attachments: Array<{ id: number; fileName: string }>;
};

const PostImageSlideshow = ({ postId, attachments }: PostImageSlideshowProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  if (attachments.length === 0) return null;

  const currentImage = attachments[currentIndex];
  const changeImage = (direction: -1 | 1) => {
    setCurrentIndex((index) => (index + direction + attachments.length) % attachments.length);
  };

  return (
    <section className={styles.attachments} aria-label="Post images">
      <Image
        alt={currentImage.fileName}
        className={styles.attachmentImage}
        height={900}
        src={`/api/posts/${postId}/attachments/${currentImage.id}`}
        unoptimized
        width={1200}
      />
      {attachments.length > 1 && (
        <div className={styles.slideshowControls}>
          <button onClick={() => changeImage(-1)} type="button">
            Previous
          </button>
          <span aria-atomic="true" aria-live="polite">
            Image {currentIndex + 1} of {attachments.length}
          </span>
          <button onClick={() => changeImage(1)} type="button">
            Next
          </button>
        </div>
      )}
    </section>
  );
};

export default PostImageSlideshow;
