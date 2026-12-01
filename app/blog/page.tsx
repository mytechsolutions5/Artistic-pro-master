import type { Metadata } from 'next';
import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';
import { blogCoverUrl } from '@/lib/blogCover';
import BlogList, { BlogListItem } from './BlogList';

const SITE_URL = 'https://lurevi.in';

export const metadata: Metadata = {
  title: 'Lurevi Blog | Luxury Decor Ideas, Art Trends & Styling',
  description:
    'Read Lurevi blog articles on luxury decor ideas, digital art trends, styling inspiration, and product guides.',
  alternates: {
    canonical: `${SITE_URL}/blog`,
  },
  openGraph: {
    type: 'website',
    url: `${SITE_URL}/blog`,
    title: 'Lurevi Blog | Luxury Decor Ideas, Art Trends & Styling',
    description:
      'Read Lurevi blog articles on luxury decor ideas, digital art trends, styling inspiration, and product guides.',
    siteName: 'Lurevi',
    images: [{ url: `${SITE_URL}/logo.png`, width: 600, height: 200, alt: 'Lurevi Blog' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lurevi Blog | Luxury Decor Ideas, Art Trends & Styling',
    description:
      'Read Lurevi blog articles on luxury decor ideas, digital art trends, styling inspiration, and product guides.',
    images: [`${SITE_URL}/logo.png`],
  },
};

export const revalidate = 3600;

function getPublicSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return createClient(url, anonKey);
}

async function getPublishedPosts(): Promise<BlogListItem[]> {
  try {
    const supabase = getPublicSupabaseClient();
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('blog_posts')
      .select('id, title, slug, excerpt, cover_image, published_at, created_at, updated_at, status, tags')
      .eq('status', 'published')
      .order('published_at', { ascending: false });
    if (error) return [];
    return (data || []) as BlogListItem[];
  } catch {
    return [];
  }
}

export default async function BlogPage() {
  const posts = await getPublishedPosts();
  const listSchema = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Lurevi Blog',
    url: `${SITE_URL}/blog`,
    blogPost: posts.map((post) => ({
      '@type': 'BlogPosting',
      headline: post.title,
      url: `${SITE_URL}/blog/${post.slug}`,
      datePublished: post.published_at || post.created_at,
      image: blogCoverUrl(post.cover_image),
      description: post.excerpt || undefined,
    })),
  };

  return (
    <div className="min-h-screen bg-stone-50">
      <main className="mx-auto max-w-7xl px-4 pt-10 pb-10">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(listSchema) }} />

        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-stone-900 mb-8 text-center font-sans">
          Lurevi Blog & Insights
        </h1>

        <BlogList posts={posts} />

        {posts.length > 0 && (
          <nav aria-label="Complete Article Archive" className="mt-14 pt-8 border-t border-stone-200">
            <h2 className="text-lg font-semibold text-stone-900 mb-4 font-sans">
              All Journal Articles ({posts.length})
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2 text-sm">
              {posts.map((post) => (
                <li key={post.id} className="truncate">
                  <Link href={`/blog/${post.slug}`} className="text-stone-600 hover:text-teal-800 hover:underline">
                    {post.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </main>
    </div>
  );
}
