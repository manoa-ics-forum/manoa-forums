'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import UserFlair from '@/components/UserFlair';
import { DEFAULT_FLAIR_COLOR } from '@/lib/flairColor';
import { updateProfile, type ProfileActionState } from '@/lib/dbActions';

const initialState: ProfileActionState = {};

type EditProfileFormProps = {
  userId: number;
  isOwnProfile: boolean;
  username: string;
  profileImage: string;
  flair: string;
  flairColor: string;
  bio: string;
  major: string;
  graduationYear: number | null;
  location: string;
  website: string;
};

const EditProfileForm = ({
  userId,
  isOwnProfile,
  username,
  profileImage,
  flair,
  flairColor,
  bio,
  major,
  graduationYear,
  location,
  website,
}: EditProfileFormProps) => {
  const [state, formAction, isPending] = useActionState(updateProfile, initialState);
  const [sessionUpdateError, setSessionUpdateError] = useState(false);
  const handledSuccessState = useRef<ProfileActionState | null>(null);
  const profileUploadRef = useRef<HTMLInputElement | null>(null);
  const [profileChoice, setProfileChoice] = useState(
    /^\/defaultProfiles\/[1-6]\.png$/.test(profileImage) ? profileImage : '',
  );
  const [uploadPreview, setUploadPreview] = useState(profileImage.startsWith('data:') ? profileImage : '');
  const [selectedFlairColor, setSelectedFlairColor] = useState(
    flairColor || DEFAULT_FLAIR_COLOR,
  );
  const { update } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!state.success || handledSuccessState.current === state) return;
    handledSuccessState.current = state;

    if (!isOwnProfile) {
      router.refresh();
      return;
    }

    void update({})
      .then(() => router.refresh())
      .catch((error: unknown) => {
        console.error('Failed to refresh the session after updating the profile:', error);
        setSessionUpdateError(true);
      });
  }, [isOwnProfile, router, state, update]);

  return (
    <form
      action={formAction}
      onSubmit={() => setSessionUpdateError(false)}
    >
      <input name="targetUserId" type="hidden" value={userId} />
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

      <div className="mb-3">
        <label className="form-label fw-bold" htmlFor="profile-flair">User flair</label>
        <input
          className="form-control"
          defaultValue={flair}
          id="profile-flair"
          maxLength={30}
          name="flair"
          placeholder="UH Manoa student"
          type="text"
        />
        <div className="form-text">A short label shown beside your name on profiles, posts, and comments (up to 30 characters).</div>
      </div>

      <div className="mb-3">
        <label className="form-label fw-bold" htmlFor="profile-flair-color">Flair color</label>
        <input
          className="form-control form-control-color"
          id="profile-flair-color"
          name="flairColor"
          onChange={(event) => setSelectedFlairColor(event.target.value)}
          title="Choose your flair color"
          type="color"
          value={selectedFlairColor}
        />
        <div className="form-text">
          The badge text automatically switches between light and dark for readability.
        </div>
        <div className="mt-2">
          <UserFlair color={selectedFlairColor} flair={flair} />
        </div>
      </div>

      <div className="mb-3">
        <label className="form-label fw-bold" htmlFor="profile-bio">Bio</label>
        <textarea
          className="form-control"
          defaultValue={bio}
          id="profile-bio"
          maxLength={500}
          name="bio"
          placeholder="Tell people a little about yourself"
          rows={4}
        />
        <div className="form-text">Up to 500 characters.</div>
      </div>

      <div className="row">
        <div className="col-12 col-sm-6 mb-3">
          <label className="form-label fw-bold" htmlFor="profile-major">Major</label>
          <input
            className="form-control"
            defaultValue={major}
            id="profile-major"
            maxLength={100}
            name="major"
            placeholder="Computer Science"
            type="text"
          />
        </div>
        <div className="col-12 col-sm-6 mb-3">
          <label className="form-label fw-bold" htmlFor="profile-graduation-year">Graduation year</label>
          <input
            className="form-control"
            defaultValue={graduationYear ?? ''}
            id="profile-graduation-year"
            max={2100}
            min={1900}
            name="graduationYear"
            placeholder="2027"
            type="number"
          />
        </div>
      </div>

      <div className="row">
        <div className="col-12 col-sm-6 mb-3">
          <label className="form-label fw-bold" htmlFor="profile-location">Location</label>
          <input
            className="form-control"
            defaultValue={location}
            id="profile-location"
            maxLength={100}
            name="location"
            placeholder="Honolulu, HI"
            type="text"
          />
        </div>
        <div className="col-12 col-sm-6 mb-3">
          <label className="form-label fw-bold" htmlFor="profile-website">Website</label>
          <input
            className="form-control"
            defaultValue={website}
            id="profile-website"
            maxLength={200}
            name="website"
            placeholder="https://example.com"
            type="url"
          />
        </div>
      </div>

      {state.error && <p className="alert alert-danger" role="alert">{state.error}</p>}
      {state.success && <p className="alert alert-success" role="status">{state.success}</p>}
      {sessionUpdateError && (
        <p className="alert alert-warning" role="alert">
          Your profile was saved, but the page could not refresh. Reload to see the update.
        </p>
      )}

      <div className="d-flex flex-wrap gap-2">
        <button className="btn btn-success" disabled={isPending} type="submit">
          {isPending ? 'Saving...' : 'Save Changes'}
        </button>
        <Link
          className="btn btn-outline-secondary"
          href={isOwnProfile ? `/profile/${encodeURIComponent(username)}` : '/admin/users'}
        >
          Cancel
        </Link>
      </div>
    </form>
  );
};

export default EditProfileForm;
