'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { updateProfile, type ProfileActionState } from '@/lib/dbActions';

const initialState: ProfileActionState = {};

const EditProfileForm = ({ username, profileImage }: { username: string; profileImage: string }) => {
  const [state, formAction, isPending] = useActionState(updateProfile, initialState);
  const [sessionUpdateError, setSessionUpdateError] = useState(false);
  const handledSuccessState = useRef<ProfileActionState | null>(null);
  const profileUploadRef = useRef<HTMLInputElement | null>(null);
  const [profileChoice, setProfileChoice] = useState(
    /^\/defaultProfiles\/[1-6]\.png$/.test(profileImage) ? profileImage : '',
  );
  const [uploadPreview, setUploadPreview] = useState(profileImage.startsWith('data:') ? profileImage : '');
  const { update } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!state.success || handledSuccessState.current === state) return;
    handledSuccessState.current = state;

    void update()
      .then(() => router.refresh())
      .catch((error: unknown) => {
        console.error('Failed to refresh the session after updating the profile:', error);
        setSessionUpdateError(true);
      });
  }, [router, state, update]);

  return (
    <form
      action={formAction}
      onSubmit={() => setSessionUpdateError(false)}
    >
      <fieldset className="mb-4">
        <legend className="form-label fw-bold">Profile picture</legend>
        <div className="d-flex flex-wrap gap-3 mb-3">
          {[1, 2, 3, 4, 5, 6].map((number) => {
            const source = `/defaultProfiles/${number}.png`;
            return (
              <label className="text-center" htmlFor={`profile-image-${number}`} key={number}>
                <input
                  checked={profileChoice === source}
                  className="d-block mx-auto mb-1"
                  id={`profile-image-${number}`}
                  name="profileImage"
                  onChange={() => {
                    if (profileUploadRef.current) profileUploadRef.current.value = '';
                    setProfileChoice(source);
                    setUploadPreview('');
                  }}
                  type="radio"
                  value={source}
                />
                <Image
                  alt={`Default profile ${number}`}
                  className="rounded-circle border"
                  height={72}
                  src={source}
                  style={{ objectFit: 'cover' }}
                  width={72}
                />
              </label>
            );
          })}
        </div>

        <label className="form-label" htmlFor="profile-upload">Upload a picture</label>
        <input
          accept="image/png,image/jpeg,image/webp"
          className="form-control"
          id="profile-upload"
          name="profileUpload"
          ref={profileUploadRef}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            setProfileChoice('');
            setUploadPreview(URL.createObjectURL(file));
          }}
          type="file"
        />
        {uploadPreview && (
          <div className="mt-3">
            <span className="form-text d-block mb-1">Preview</span>
            <Image
              alt="Uploaded profile preview"
              className="rounded-circle border"
              height={96}
              src={uploadPreview}
              style={{ objectFit: 'cover' }}
              unoptimized
              width={96}
            />
          </div>
        )}
        <div className="form-text">Choose a default from 1-6 or upload one PNG, JPEG, or WebP image up to 2 MB.</div>
      </fieldset>

      <div className="mb-3">
        <label className="form-label fw-bold" htmlFor="profile-username">
          Username
        </label>
        <input
          autoComplete="username"
          className="form-control"
          defaultValue={username}
          id="profile-username"
          maxLength={30}
          minLength={3}
          name="username"
          pattern="[A-Za-z0-9_]{3,30}"
          required
          type="text"
        />
        <div className="form-text">
          Use 3-30 letters, numbers, or underscores. This name is visible on your profile, posts, and comments.
        </div>
      </div>

      {state.error && <p className="alert alert-danger" role="alert">{state.error}</p>}
      {state.success && <p className="alert alert-success" role="status">{state.success}</p>}
      {sessionUpdateError && (
        <p className="alert alert-warning" role="alert">
          Your username was saved, but the navigation could not refresh. Reload the page to see the update.
        </p>
      )}

      <div className="d-flex flex-wrap gap-2">
        <button className="btn btn-success" disabled={isPending} type="submit">
          {isPending ? 'Saving...' : 'Save Changes'}
        </button>
        <Link className="btn btn-outline-secondary" href="/profile">
          Cancel
        </Link>
      </div>
    </form>
  );
};

export default EditProfileForm;
