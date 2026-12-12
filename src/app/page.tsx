import styles from './page.module.css';
import Link from 'next/link';
import { auth } from '@/lib/auth';

/** The Home page. */
const Home = async () => {
  const session = await auth();

  return (
    <main className={styles.landing}>
      <section className={styles.hero} aria-labelledby="landing-heading">
        <h1 id="landing-heading">
          A place to connect and discuss academics, campus life, and experiences in Hawaii
        </h1>
        <div className={styles.actions}>
          <Link className={styles.button} href="/forums">
            View Forums
          </Link>
          {session?.user ? (
            <Link className={styles.button} href="/create-post">
              Create Post
            </Link>
          ) : (
            <Link className={styles.button} href="/auth/signin">
              Sign In
            </Link>
          )}
        </div>
      </section>
    </main>
  );
};

export default Home;
