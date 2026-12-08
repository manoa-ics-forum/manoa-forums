import { prisma } from './lib/prisma';
import { Role, Category } from '@prisma/client';
import { hash } from 'bcrypt';
import * as config from '../config/settings.development.json';

async function main() {
  console.log('Seeding the database');
  const password = await hash('changeme', 10);
  for (const account of config.defaultAccounts) {
    const role = account.role as Role || Role.USER;
    console.log(`  Creating user: ${account.email} with role: ${role}`);
    await prisma.user.upsert({
      where: { email: account.email },
      update: {
        username: account.username,
        profileImage: account.profileImage,
      },
      create: {
        email: account.email,
        username: account.username,
        profileImage: account.profileImage,
        password,
        role,
      },
    });
    // console.log(`  Created user: ${user.email} with role: ${user.role}`);
  }
  for (const [index, data] of config.defaultPosts.entries()) {
    const category = data.category as Category;
    const postId = index + 1;
    console.log(`  Adding posts: ${JSON.stringify(data)} with categories: ${category}`);

    const existingPost = await prisma.post.findUnique({
      where: { id: postId },
      select: { title: true, content: true },
    });
    if (
      existingPost?.title === data.title
      && existingPost.content === 'Random stuff about subject.'
    ) {
      await prisma.post.update({
        where: { id: postId },
        data: { content: data.content },
      });
    }

    await prisma.post.upsert({
      where: { id: postId },
      update: {},
      create: {
        title: data.title,
        content: data.content,
        totalVotes: data.totalVotes,
        author: {
          connect: { email: data.author },
        },
        category,
      },
    });
  }
}
main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
