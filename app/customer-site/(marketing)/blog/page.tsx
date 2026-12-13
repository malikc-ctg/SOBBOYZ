import Link from 'next/link';
import { buildMetadata } from '@/lib/seo-metadata';
import { formatPostDate, sortedPosts } from '@/content/blog';
import { WaveCut } from '@/components/customer-site/WaveCut';

export const metadata = buildMetadata('/blog');

export default function BlogIndexPage() {
  const list = sortedPosts();

  return (
    <>
      <section className="pagehero">
        <div className="wrap">
          <span className="kicker" style={{ color: 'var(--mist)' }}>
            Blog
          </span>
          <h1>Cleaning guides for contractors, property managers and businesses</h1>
          <p>Practical notes from the job sites, buildings and homes we clean across the GTA.</p>
        </div>
      </section>
      <WaveCut from="var(--navy)" to="#F4EFE3" />

      <section className="cs-block">
        <div className="wrap">
          <div className="post-list">
            {list.map((post) => (
              <article key={post.slug} className="post-card">
                <time dateTime={post.date}>{formatPostDate(post.date)}</time>
                <h2>
                  <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                </h2>
                <p>{post.description}</p>
                <Link className="post-more" href={`/blog/${post.slug}`}>
                  Read the guide
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
