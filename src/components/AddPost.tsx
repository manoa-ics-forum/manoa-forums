'use client';
import styles from './page.module.css';
import { useForm } from 'react-hook-form';
import { useSession } from 'next-auth/react';
import { useEffect } from 'react';
import { createPost } from '@/lib/dbActions';
import Swal from 'sweetalert2';
import { CreatePostSchema } from '@/lib/validationSchemas';
import { yupResolver } from '@hookform/resolvers/yup';
import { redirect } from 'next/navigation';

const tags = ['CAMPUS', 'CLASSES', 'EVENTS', 'FINANCIAL', 'IMPORTANT', 'OTHER', 'RESOURCES', 'SPORTS'];

const onSubmit = async (data: {title: string, content: string, category: string, authorEmail: string}) => {
  console.log('Submitted Post!');
  data.category = data.category.toLocaleLowerCase();
  Swal.fire({
    title: 'Post Created!',
    icon: 'success',
    confirmButtonText: 'OK',
    timer: 5000,
  });
  await createPost(data); 
}

const AddPost = () => {  
  const { data: session, status } = useSession();
  const currentUser = session?.user.email || '';
  const { register, handleSubmit, setValue, formState:{ errors } }  = useForm({
    resolver: yupResolver(CreatePostSchema),
    defaultValues: { authorEmail: currentUser },
  });

  useEffect(() => {
    if (currentUser) setValue('authorEmail', currentUser);
  }, [currentUser, setValue]);

  if (status === 'unauthenticated') redirect('/auth/signin')
  if (status === 'loading') // render loading gif or smth.
  console.log(session);
  //console.log(currentUser || 1);
  return (
    <main className={styles.page}>
      <form className={styles.editor} noValidate onSubmit={handleSubmit(onSubmit)}>
        <div className={styles.titleRow}>
          <div className={styles.titleField}>
            <label className={styles.visuallyHidden} htmlFor="post-title">Title</label>
            <input
              id="post-title"
              type="text"
              {...register('title')}
              placeholder="Title"
              required
              aria-required="true"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'title-error' : undefined}
            />
            <span className={styles.required} aria-hidden="true">*</span>
          </div>
          <div className={styles.tagPicker}>
            <label className={styles.visuallyHidden} htmlFor="post-category">Category</label>
            <select
              id="post-category"
              {...register('category')}
              required
              aria-required="true"
              aria-invalid={Boolean(errors.category)}
              aria-describedby={errors.category ? 'category-error' : undefined}
            >
              <option value="">Add tag</option>
              {tags.map((category) =>
                <option key={category} value={category}>{category}</option>
              )}
            </select>
          </div>
        </div>
        {errors.title && <p className={styles.fieldError} id="title-error" role="alert">{errors.title.message}</p>}
        {errors.category && <p className={styles.fieldError} id="category-error" role="alert">{errors.category.message}</p>}
        <label className={styles.visuallyHidden} htmlFor="post-content">Post content</label>
        <textarea
          id="post-content"
          rows={10}
          {...register('content')}
          placeholder=". . ."
          className={styles.bodyField}
          required
          aria-required="true"
          aria-invalid={Boolean(errors.content)}
          aria-describedby={errors.content ? 'content-error' : undefined}
        />
        {errors.content && <p className={styles.fieldError} id="content-error" role="alert">{errors.content.message}</p>}
        <input type="hidden" {...register('authorEmail')} />
        <div className={styles.actions}>
          <button className={styles.postButton} type="submit">
            Post
          </button>
        </div>
      </form>
    </main>
  );
}

export default AddPost;
