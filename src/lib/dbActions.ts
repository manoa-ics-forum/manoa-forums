'use server';
import { Stuff, Prisma, Role, Category } from '@prisma/client';
import { compare, hash } from 'bcrypt';
import { randomInt } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { prisma } from './prisma';
import { auth, signOut } from '@/lib/auth';
import { isValidFlairColor } from './flairColor';
import { validatePostAttachments } from './postAttachments';

export type CommentActionState = {
  error?: string;
  success?: string;
};

export type PostActionState = {
  error?: string;
  success?: string;
};

export type ProfileActionState = {
  error?: string;
  success?: string;
};

export type DeleteAccountActionState = {
  error?: string;
  success?: string;
};

export async function createComment(
  postId: number,
  parentId: number | null,
  _previousState: CommentActionState,
  formData: FormData,
): Promise<CommentActionState> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { error: 'You must be signed in to comment.' };
  }

  if (!Number.isInteger(postId) || postId < 1) {
    return { error: 'This post could not be found.' };
  }

  const content = formData.get('content');
  if (typeof content !== 'string') {
    return { error: 'Enter a comment before submitting.' };
  }

  const trimmedContent = content.trim();
  if (!trimmedContent) {
    return { error: 'Enter a comment before submitting.' };
  }
  if (trimmedContent.length > 2000) {
    return { error: 'Comments must be 2000 characters or fewer.' };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return { error: 'Your signed-in account could not be found.' };
  }

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { id: true },
  });
  if (!post) {
    return { error: 'This post could not be found.' };
  }

  if (parentId !== null) {
    if (!Number.isInteger(parentId) || parentId < 1) {
      return { error: 'The comment you are replying to could not be found.' };
    }

    const parentComment = await prisma.comment.findFirst({
      where: { id: parentId, postId },
      select: { id: true },
    });
    if (!parentComment) {
      return { error: 'The comment you are replying to could not be found.' };
    }
  }

  await prisma.comment.create({
    data: {
      content: trimmedContent,
      postId,
      authorId: user.id,
      parentId,
    },
  });

  revalidatePath(`/forums/${postId}`);
  return { success: 'Your comment was added.' };
}

export async function deleteComment(
  postId: number,
  commentId: number,
  _previousState: CommentActionState,
): Promise<CommentActionState> {
  void _previousState;

  if (
    !Number.isInteger(postId)
    || postId < 1
    || !Number.isInteger(commentId)
    || commentId < 1
  ) {
    return { error: 'This comment could not be found.' };
  }

  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { error: 'You must be signed in to delete a comment.' };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, role: true}, // Changed to check for user role for admin specific actions
  });
  if (!user) {
    return { error: 'Your signed-in account could not be found.' };
  }

  // Checks for admin status from signed-in user's role
  const isAdmin = user.role === Role.ADMIN; 

  const result = await prisma.comment.deleteMany({
    where: {
      id: commentId,
      postId,
      // Changed from 'authorId: user.id'
      // If isAdmin === TRUE then comment can be deleted without needed to be the author
      ...(isAdmin ? {} : {authorId: user.id}),
    },
  });
  if (result.count !== 1) {
    return { error: 'This comment was not found or you cannot delete it.' };
  }

  revalidatePath(`/forums/${postId}`);
  return {};
}

export async function editComment(
  postId: number,
  commentId: number,
  _previousState: CommentActionState,
  formData: FormData,
): Promise<CommentActionState> {
  void _previousState;

  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { error: 'You must be signed in to edit a comment.' };
  }

  if (
    !Number.isInteger(postId)
    || postId < 1
    || !Number.isInteger(commentId)
    || commentId < 1
  ) {
    return { error: 'This comment could not be found.' };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { role: true },
  });
  if (!user || user.role !== Role.ADMIN) {
    return { error: 'Only admins can edit comments.' };
  }

  const content = formData.get('content');
  if (typeof content !== 'string' || !content.trim()) {
    return { error: 'Enter a comment before saving.' };
  }
  const trimmedContent = content.trim();
  if (trimmedContent.length > 2000) {
    return { error: 'Comments must be 2000 characters or fewer.' };
  }

  const result = await prisma.comment.updateMany({
    where: { id: commentId, postId },
    data: { content: trimmedContent },
  });
  if (result.count !== 1) {
    return { error: 'This comment could not be found.' };
  }

  revalidatePath(`/forums/${postId}`);
  return { success: 'Comment updated.' };
}

/**
 * Deletes a post from the database
 * Only allows authors of a post to delete a post
 * Admins may delete any post
 */
export async function deletePost(
  postId: number,
  _previousState: PostActionState,
): Promise<PostActionState> {
  void _previousState;

  if (!Number.isInteger(postId) || postId < 1) {
    return{error: 'This post could not be found.'};
  }

  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { error: 'You must be signed in to delete a post.' };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, role: true},
  });
  if (!user) {
    return { error: 'Your signed-in account could not be found.' };
  }

  const isAdmin = user.role === Role.ADMIN; 
  const result = await prisma.$transaction(async (transaction) => {
    const post = await transaction.post.findFirst({
      where: {
        id: postId,
        ...(isAdmin ? {} : { authorId: user.id }),
      },
      select: { id: true },
    });
    if (!post) return 0;

    await transaction.comment.deleteMany({ where: { postId } });
    await transaction.vote.deleteMany({ where: { postId } });
    await transaction.postAttachment.deleteMany({ where: { postId } });
    const deleted = await transaction.post.deleteMany({
      where: {
        id: postId,
        ...(isAdmin ? {} : { authorId: user.id }),
      },
    });
    return deleted.count;
  });

  if (result !== 1) {
    return { error: 'This post was not found or you cannot delete it.' };
  }

  revalidatePath('/forums');
  revalidatePath(`/forums/${postId}`);
  redirect('/forums');
}

/**
 * Edits an existing post in the database.
 * Makes sure the post can not be updated
 * with empty content.
 * Only authors can edit their own posts,
 * admins have access to edit any post.
 */
export async function editPost(
  postId: number,
  _previousState: PostActionState,
  formData: FormData,
): Promise<PostActionState> {
  void _previousState;

  if (!Number.isInteger(postId) || postId < 1) {
    return{error: 'This post could not be found.'};
  }

  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { error: 'You must be signed in to edit a post.' };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, role: true},
  });
  if (!user) {
    return { error: 'Your signed-in account could not be found.' };
  }

  const title = formData.get('title');
  const content = formData.get('content');
  const categoryValue = formData.get('category');
  const attachmentValue = formData.get('attachments');
  // Make sure the edited post does not have any empty fields.
  if (
    typeof title !== 'string'
    || typeof content !== 'string'
    || typeof categoryValue !== 'string'
    || typeof attachmentValue !== 'string'
  ) {
    return { error: 'All fields are required.' };
  }
  // Trimmed title and content to remove white space
  // Prevents empty titles and content that technically count as strings 
  const trimmedTitle = title.trim();
  const trimmedContent = content.trim();
  if (!trimmedTitle || !trimmedContent) {
    return { error: 'Title and content must not be empty.' };
  }

  const category = Object.values(Category).find((value) => value === categoryValue);
  if (!category) {
    return { error: 'Choose a valid post tag.' };
  }

  let attachmentInput: unknown;
  try {
    attachmentInput = JSON.parse(attachmentValue);
  } catch {
    return { error: 'The selected images could not be saved. Please try again.' };
  }

  let attachments;
  try {
    attachments = validatePostAttachments(attachmentInput);
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'One of the selected images is invalid.',
    };
  }

  const isAdmin = user.role === Role.ADMIN;
  const updated = await prisma.$transaction(async (transaction) => {
    const result = await transaction.post.updateMany({
      where: {
        id: postId,
        ...(isAdmin ? {} : { authorId: user.id }),
      },
      data: {
        title: trimmedTitle,
        content: trimmedContent,
        category,
      },
    });

    if (result.count !== 1) return false;

    await transaction.postAttachment.deleteMany({ where: { postId } });
    if (attachments.length > 0) {
      await transaction.postAttachment.createMany({
        data: attachments.map((attachment) => ({ ...attachment, postId })),
      });
    }
    return true;
  });

  if (!updated) {
    return { error: 'This post was not found or you cannot edit it.' };
  }

  revalidatePath('/forums');
  revalidatePath(`/forums/${postId}`);
  redirect(`/forums/${postId}`);
}

export async function votePost(postId: number, val: -1 | 1) {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) throw new Error('You must be signed in to vote.');
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error('Signed-in user was not found.');

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { id: true },
  });
  if (!post) throw new Error('This post could not be found.');

  const vote = await prisma.vote.findUnique({
    where: {
      userId_postId: {
        userId: user.id,
        postId,
      },
    },
  });

  let change = 0;

  if (!vote) {
    await prisma.vote.create({
      data: { postId, userId: user.id, value: val },
    });
    change = val;
  } else if (vote.value === val) {
    await prisma.vote.delete({
      where: {
        userId_postId: {
          userId: user.id,
          postId,
        },
      },
    });
    change = -val;
  } else {
    await prisma.vote.update({
      where: {
        userId_postId: {
          userId: user.id,
          postId,
        },
      },
      data: { value: val },
    });
    change = val - vote.value;
  }

  await prisma.post.update({
    where: { id: postId },
    data: {
      totalVotes: { increment: change },
    },
  });

  revalidatePath('/forums');
  revalidatePath(`/forums/${postId}`);
}

export async function createPost(data: {
  title: string;
  content: string;
  category: string;
  attachments?: unknown;
}) {
  const title = typeof data?.title === 'string' ? data.title.trim() : '';
  const content = typeof data?.content === 'string' ? data.content.trim() : '';
  const category = Object.values(Category).find((value) => value === data?.category);

  if (!title) throw new Error('A post title is required.');
  if (!content) throw new Error('Post text is required.');
  if (!category) throw new Error('Choose a valid post tag.');

  const session = await auth();
  const authorEmail = session?.user?.email;
  if (!authorEmail) throw new Error('You must be signed in to create a post.');

  const user = await prisma.user.findUnique({ where: { email: authorEmail } });
  if (!user) {
    throw new Error('Your signed-in account could not be found.');
  }

  const attachments = validatePostAttachments(data?.attachments);
  await prisma.post.create({
    data: {
      authorId: user.id,
      title,
      content,
      category,
      totalVotes: 0,
      attachments: {
        create: attachments,
      },
    },
  });

  revalidatePath('/forums');
  redirect('/forums');
}

/**
 * Edits an existing stuff in the database.
 */
export async function editStuff(stuff: Stuff) {
  await prisma.stuff.update({
    where: { id: stuff.id },
    data: {
      name: stuff.name,
      quantity: stuff.quantity,
      owner: stuff.owner,
      condition: stuff.condition,
    },
  });

  redirect('/list');
}

/**
 * Deletes an existing stuff from the database.
 */
export async function deleteStuff(id: number) {
  await prisma.stuff.delete({
    where: { id },
  });

  redirect('/list');
}

/**
 * Creates a new user in the database.
 * Validates credentials, hashes the password,
 * and handles duplicate email addresses and usernames.
 */
export async function createUser(
  credentials: { username: string; email: string; password: string },
): Promise<{ success: boolean; error?: string }> {
  const username = typeof credentials?.username === 'string'
    ? credentials.username.trim()
    : '';
  const email = typeof credentials?.email === 'string'
    ? credentials.email.trim().toLowerCase()
    : '';
  const password = credentials?.password;

  if (
    typeof username !== 'string'
    || !/^[a-zA-Z0-9_]{3,30}$/.test(username)
  ) {
    return {
      success: false,
      error: 'Username must be 3-30 characters and contain only letters, numbers, or underscores.',
    };
  }

  // Validate email
  if (
    typeof email !== 'string'
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return {
      success: false,
      error: 'Please enter a valid email address.',
    };
  }

  // Validate password
  if (
    typeof password !== 'string'
    || password.length < 6
    || password.length > 40
  ) {
    return {
      success: false,
      error: 'Password must be between 6 and 40 characters.',
    };
  }

  try {
    // Check whether the email is already registered
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return {
        success: false,
        error: 'An account with this email already exists.',
      };
    }

    const existingUsername = await prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });
    if (existingUsername) {
      return {
        success: false,
        error: 'That username is already taken.',
      };
    }

    // Hash the password before storing it
    const hashedPassword = await hash(password, 10);

    // Confirm the account exists before reporting success.
    await prisma.$transaction(async (transaction) => {
      await transaction.user.create({
        data: {
          email,
          username,
          profileImage: `/defaultProfiles/${randomInt(1, 7)}.png`,
          password: hashedPassword,
        },
      });

      const savedUser = await transaction.user.findUnique({
        where: { email },
        select: { id: true },
      });
      if (!savedUser) {
        throw new Error('Account creation could not be verified.');
      }
    });

    return { success: true };
  } catch (error) {
    // Handle duplicate email conflicts
    if (
      error instanceof Prisma.PrismaClientKnownRequestError
      && error.code === 'P2002'
    ) {
      return {
        success: false,
        error: 'That email or username is already in use.',
      };
    }

    console.error('Account registration failed:', error);

    return {
      success: false,
      error: 'Unable to create your account. Please try again.',
    };
  }
}

export async function updateProfile(
  _previousState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { error: 'You must be signed in to edit your profile.' };
  }

  const currentUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true, role: true },
  });
  if (!currentUser) {
    return { error: 'Your signed-in account could not be found.' };
  }

  const targetUserIdValue = formData.get('targetUserId');
  const targetUserId = typeof targetUserIdValue === 'string'
    ? Number(targetUserIdValue)
    : currentUser.id;
  if (!Number.isInteger(targetUserId) || targetUserId < 1) {
    return { error: 'This profile could not be found.' };
  }
  if (targetUserId !== currentUser.id && currentUser.role !== Role.ADMIN) {
    return { error: 'Only admins can edit another user\'s profile.' };
  }

  const formUsername = formData.get('username');
  if (typeof formUsername !== 'string') {
    return { error: 'Enter a valid username.' };
  }

  const username = formUsername.trim();
  if (!/^[a-zA-Z0-9_]{3,30}$/.test(username)) {
    return {
      error: 'Username must be 3-30 characters and contain only letters, numbers, or underscores.',
    };
  }

  const bioValue = formData.get('bio');
  const flairValue = formData.get('flair');
  const flairColorValue = formData.get('flairColor');
  const majorValue = formData.get('major');
  const graduationYearValue = formData.get('graduationYear');
  const locationValue = formData.get('location');
  const websiteValue = formData.get('website');

  if (
    typeof bioValue !== 'string'
    || typeof flairValue !== 'string'
    || typeof flairColorValue !== 'string'
    || typeof majorValue !== 'string'
    || typeof graduationYearValue !== 'string'
    || typeof locationValue !== 'string'
    || typeof websiteValue !== 'string'
  ) {
    return { error: 'Please complete the profile fields in the form.' };
  }

  const bio = bioValue.trim();
  const flair = flairValue.trim();
  const flairColor = flairColorValue.trim();
  const major = majorValue.trim();
  const location = locationValue.trim();
  const website = websiteValue.trim();
  const graduationYearText = graduationYearValue.trim();

  if (bio.length > 500) return { error: 'Bio must be 500 characters or fewer.' };
  if (flair.length > 30) return { error: 'User flair must be 30 characters or fewer.' };
  if (!isValidFlairColor(flairColor)) return { error: 'Choose a valid flair color.' };
  if (major.length > 100) return { error: 'Major must be 100 characters or fewer.' };
  if (location.length > 100) return { error: 'Location must be 100 characters or fewer.' };
  if (website.length > 200) return { error: 'Website must be 200 characters or fewer.' };

  let graduationYear: number | null = null;
  if (graduationYearText) {
    if (!/^\d{4}$/.test(graduationYearText)) {
      return { error: 'Enter a valid four-digit graduation year.' };
    }
    graduationYear = Number(graduationYearText);
    if (graduationYear < 1900 || graduationYear > 2100) {
      return { error: 'Graduation year must be between 1900 and 2100.' };
    }
  }

  if (website) {
    try {
      const parsedWebsite = new URL(website);
      if (!['http:', 'https:'].includes(parsedWebsite.protocol)) {
        return { error: 'Website must use http or https.' };
      }
    } catch {
      return { error: 'Enter a valid website URL.' };
    }
  }

  const user = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: {
      id: true,
      username: true,
      profileImage: true,
      flair: true,
      flairColor: true,
      bio: true,
      major: true,
      graduationYear: true,
      location: true,
      website: true,
    },
  });
  if (!user) {
    return { error: 'Your signed-in account could not be found.' };
  }

  let nextProfileImage = user.profileImage;
  const upload = formData.get('profileUpload');

  if (upload instanceof File && upload.size > 0) {
    if (upload.size > 2 * 1024 * 1024) {
      return { error: 'Profile pictures must be 2 MB or smaller.' };
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(upload.type)) {
      return { error: 'Profile pictures must be PNG, JPEG, or WebP images.' };
    }

    const bytes = Buffer.from(await upload.arrayBuffer());
    nextProfileImage = `data:${upload.type};base64,${bytes.toString('base64')}`;
  } else {
    const selectedProfile = formData.get('profileImage');
    if (typeof selectedProfile === 'string') {
      if (!/^\/defaultProfiles\/[1-6]\.png$/.test(selectedProfile)) {
        return { error: 'Please choose one of the numbered default profile pictures.' };
      }
      nextProfileImage = selectedProfile;
    }
  }

  if (user.username !== username) {
    const existingUser = await prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });
    if (existingUser) {
      return { error: 'That username is already taken.' };
    }
  }

  const usernameChanged = user.username !== username;
  const imageChanged = user.profileImage !== nextProfileImage;
  const profileChanged =
    user.flair !== flair
    || user.flairColor !== flairColor
    || user.bio !== bio
    || user.major !== major
    || user.graduationYear !== graduationYear
    || user.location !== location
    || user.website !== website;
  if (!usernameChanged && !imageChanged && !profileChanged) {
    return { success: 'Your profile is already up to date.' };
  }

  try {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(usernameChanged ? { username } : {}),
        ...(imageChanged ? { profileImage: nextProfileImage } : {}),
        ...(profileChanged
          ? { flair, flairColor, bio, major, graduationYear, location, website }
          : {}),
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError
      && error.code === 'P2002'
    ) {
      return { error: 'That username is already taken.' };
    }

    console.error('Profile update failed:', error);
    return { error: 'Unable to update your profile. Please try again.' };
  }

  revalidatePath('/profile');
  revalidatePath('/profile/[username]', 'page');
  revalidatePath('/forums');
  revalidatePath('/admin/users');
  return { success: 'Profile updated.' };
}

export async function promoteUserToAdmin(
  userId: number,
  _previousState: ProfileActionState,
): Promise<ProfileActionState> {
  void _previousState;

  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { error: 'You must be signed in to manage roles.' };
  }
  if (!Number.isInteger(userId) || userId < 1) {
    return { error: 'This user could not be found.' };
  }

  const currentUser = await prisma.user.findUnique({
    where: { email },
    select: { role: true },
  });
  if (!currentUser || currentUser.role !== Role.ADMIN) {
    return { error: 'Only admins can grant admin access.' };
  }

  const result = await prisma.user.updateMany({
    where: { id: userId, role: Role.USER },
    data: { role: Role.ADMIN },
  });
  if (result.count !== 1) {
    return { error: 'This user was not found or is already an admin.' };
  }

  revalidatePath('/admin/users');
  return { success: 'Admin access granted.' };
}

export async function deleteAccount(
  _previousState: DeleteAccountActionState,
  formData: FormData,
): Promise<DeleteAccountActionState> {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) {
    return { error: 'You must be signed in to delete your account.' };
  }

  const password = formData.get('password');
  const confirmation = formData.get('confirmation');
  if (typeof password !== 'string' || typeof confirmation !== 'string') {
    return { error: 'Enter your password and type DELETE to confirm.' };
  }
  if (confirmation !== 'DELETE') {
    return { error: 'Type DELETE exactly to confirm account deletion.' };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, password: true },
  });
  if (!user) {
    return { error: 'Your signed-in account could not be found.' };
  }

  if (!(await compare(password, user.password))) {
    return { error: 'The password you entered is incorrect.' };
  }

  try {
    await prisma.$transaction(async (transaction) => {
      const votesByPost = await transaction.vote.groupBy({
        by: ['postId'],
        where: { userId: user.id },
        _sum: { value: true },
      });

      for (const { postId, _sum } of votesByPost) {
        const voteTotalChange = _sum.value ?? 0;
        if (voteTotalChange !== 0) {
          await transaction.post.update({
            where: { id: postId },
            data: { totalVotes: { decrement: voteTotalChange } },
          });
        }
      }

      await transaction.vote.deleteMany({ where: { userId: user.id } });
      await transaction.user.delete({ where: { id: user.id } });
    });
  } catch (error) {
    console.error('Account deletion failed:', error);
    return { error: 'Unable to delete your account. Please try again.' };
  }

  revalidatePath('/forums');
  revalidatePath('/forums/[id]', 'page');
  revalidatePath('/profile');
  revalidatePath('/profile/[username]', 'page');

  await signOut({ redirectTo: '/auth/signup' });
  return { success: 'Your account was deleted.' };
}

/**
 * Changes the password of an existing user in the database.
 */
export async function changePassword(credentials: {
  email: string;
  oldpassword: string;
  password: string;
}) {
  if (!credentials.email || !credentials.oldpassword || !credentials.password) {
    return { error: 'All password fields are required.' };
  }

  if (credentials.password.length < 6 || credentials.password.length > 40) {
    return { error: 'Password must be between 6 and 40 characters.' };
  }

  const user = await prisma.user.findUnique({
    where: { email: credentials.email },
    select: { password: true },
  });
  if (!user) {
    return { error: 'Your signed-in account could not be found.' };
  }

  if (!(await compare(credentials.oldpassword, user.password))) {
    return { error: 'The current password you entered is incorrect.' };
  }

  const password = await hash(credentials.password, 10);

  await prisma.user.update({
    where: { email: credentials.email },
    data: {
      password,
    },
  });

  return { success: 'Your password has been changed.' };
}
