import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { company } from '@/content/site';
import { formatPostDate, postBySlug, posts, type BlogBlock } from '@/content/blog';
import { BlogPostingJsonLd } from '@/components/customer-site/JsonLd';
import { WaveCut } from '@/components/customer-site/WaveCut';
import { rssAlternateTypes } from '@/lib/rss';

export const dynamicParams = false;

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const post = postBySlug(params.slug);
  if (!post) return {};
  const url = `${company.siteUrl}/blog/${post.slug}`;
  const title = `${post.title} | Sea of Blue`;

  return {
    title,
    description: post.description,
    alternates: { canonical: url, types: rssAlternateTypes },
    openGraph: {
      title,
      description: post.description,
      url,
      siteName: company.name,
      locale: 'en_CA',
      type: 'article',
      publishedTime: post.date,
      images: [{ url: company.logo, alt: company.name }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: post.description,
      images: [company.logo],
    },
  };
}

function Block({ block }: { block: BlogBlock }) {
  switch (block.type) {
    case 'h2':
      return <h2>{block.text}</h2>;
    case 'h3':
      return <h3>{block.text}</h3>;
    case 'p':
      return <p>{block.text}</p>;
    case 'ul':
    case 'ol': {
      const items = block.items.map((item, i) => (
        <li key={i}>
          {item.label ? <strong>{item.label}</strong> : null}
          {item.label ? ' ' : null}
          {item.text}
        </li>
      ));
      return block.type === 'ul' ? <ul>{items}</ul> : <ol>{items}</ol>;
    }
    default:
      return null;
  }
}

export default function BlogPostPage({ params }: { params: { slug: string } }) {
  const post = postBySlug(params.slug);
  if (!post) notFound();

  return (
    <>
      <BlogPostingJsonLd
        title={post.title}
        description={post.description}
        path={`/blog/${post.slug}`}
        date={post.date}
      />

      <section className="pagehero">
        <div className="wrap">
          <span className="kicker" style={{ color: 'var(--mist)' }}>
            <Link href="/blog" style={{ color: 'inherit' }}>
              Blog
            </Link>
          </span>
          <h1 className="post-title">{post.title}</h1>
          <p>
            <time dateTime={post.date}>{formatPostDate(post.date)}</time>
          </p>
        </div>
      </section>
      <WaveCut from="var(--navy)" to="#F4EFE3" />

      <section className="cs-block">
        <div className="wrap">
          <article className="post-body">
            {post.body.map((block, i) => (
              <Block key={i} block={block} />
            ))}

            <div className="post-cta">
              <h2>{post.cta.heading}</h2>
              <p>
                {post.cta.text} You can also call us at{' '}
                <a href={company.phoneTel}>{company.phoneDisplay}</a>.
              </p>
              <div className="post-cta-links">
                <Link className="btn btn-navy" href={post.cta.href}>
                  {post.cta.label}
                </Link>
                <Link className="post-more" href={post.relatedService.href}>
                  {post.relatedService.label}
                </Link>
              </div>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
