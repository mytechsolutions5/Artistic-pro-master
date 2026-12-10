import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createStaticClient } from '@/lib/supabase/server';
import NormalItemRouteHandlerClient from '@/src/page-components/NormalItemRouteHandler';
import { getCategoryExplainer } from '@/src/config/categoryExplainers';
import { generateSlug } from '@/src/utils/slugUtils';

interface Props {
  params: Promise<{ categorySlug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { categorySlug } = await params;
  const supabase = createStaticClient();

  let category = null;
  try {
    const { data } = await supabase
      .from('categories')
      .select('name, description, image')
      .eq('slug', categorySlug)
      .single();
    category = data;
  } catch (err) {
    console.error('Error fetching category for metadata:', err);
  }

  // Fallback if fetch fails
  const name = category?.name ?? categorySlug.replace(/-/g, ' ');
  const formattedName = name.charAt(0).toUpperCase() + name.slice(1);

  // Fetch count of active products in this category
  let count: number | null = null;
  if (category) {
    try {
      const { data: allProds } = await supabase
        .from('products')
        .select('categories')
        .eq('status', 'active');
      const targetSlug = generateSlug(categorySlug);
      count = (allProds || []).filter((p: any) =>
        Array.isArray(p.categories) && p.categories.some((c: string) => generateSlug(c) === targetSlug)
      ).length;
    } catch (err) {
      console.error('Error fetching count for metadata:', err);
    }
  }

  const titleText = `${formattedName} Digital Art Prints — Buy Online India | Lurevi`;
  const countPrefix = count ? `${count} ` : '';
  const descText = category?.description ?? 
    `Browse ${countPrefix}curated ${formattedName.toLowerCase()} digital art prints at Lurevi. Curated collection, premium quality, ships across India.`;

  return {
    title: titleText,
    description: descText,
    alternates: {
      canonical: `https://lurevi.in/categories/${categorySlug}`,
      languages: {
        'en-IN': `https://lurevi.in/categories/${categorySlug}`,
        'x-default': `https://lurevi.in/categories/${categorySlug}`,
      },
    },
    openGraph: {
      title: titleText,
      description: descText,
      url: `https://lurevi.in/categories/${categorySlug}`,
      images: category?.image ? [{ url: category.image }] : [{ url: '/logo.png' }],
    },
  };
}

export const revalidate = 3600;

export async function generateStaticParams() {
  const supabase = createStaticClient();
  const { data: categories } = await supabase
    .from('categories')
    .select('slug');

  return (categories || []).map((category) => ({
    categorySlug: category.slug,
  }));
}

export default async function CategoryPage({ params }: Props) {
  const { categorySlug } = await params;
  const supabase = createStaticClient();

  // Fetch category and its products for server-side SEO HTML
  let category = null;
  let products: any[] = [];
  try {
    const [{ data: catData }, { data: prodData }] = await Promise.all([
      supabase
        .from('categories')
        .select('id, name, slug, description, image')
        .eq('slug', categorySlug)
        .single(),
      supabase
        .from('products')
        .select('id, title, description, price, images, main_image, rating, featured, created_date, status, categories, tags, gender')
        .eq('status', 'active')
        .order('created_date', { ascending: false }),
    ]);
    category = catData;
    const targetSlug = generateSlug(categorySlug);
    products = (prodData || []).filter((p: any) => {
      const cats = Array.isArray(p.categories) ? p.categories : [];
      const combined = cats.map((c: string) => c.toLowerCase()).join(' ');
      if (
        combined.includes('food & beverage') ||
        combined.includes('f&b') ||
        combined.includes('dry fruit') ||
        combined.includes('dried fruit') ||
        combined.includes('spice')
      ) {
        return false;
      }
      const isClothing =
        p.gender === 'Men' || p.gender === 'Women' || p.gender === 'Unisex' ||
        cats.some((c: string) => /men|women|unisex|clothing|hoodie|sweatshirt|t-shirt|tshirt/i.test(c));
      if (isClothing) return false;
      return cats.some((c: string) => generateSlug(c) === targetSlug);
    });
  } catch (err) {
    console.error('Error fetching category/products for CategoryPage:', err);
  }

  if (!category) {
    return notFound();
  }

  const finalCategory = category;


  return (
    <>
      {finalCategory && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'CollectionPage',
                  '@id': `https://lurevi.in/categories/${categorySlug}/#webpage`,
                  url: `https://lurevi.in/categories/${categorySlug}`,
                  name: `${finalCategory.name} — Luxury Collection`,
                  description: finalCategory.description ?? undefined,
                  inLanguage: 'en-IN',
                  isPartOf: { '@id': 'https://lurevi.in/#website' },
                },
                {
                  '@type': 'BreadcrumbList',
                  itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://lurevi.in' },
                    { '@type': 'ListItem', position: 2, name: 'Categories', item: 'https://lurevi.in/categories' },
                    { '@type': 'ListItem', position: 3, name: finalCategory.name, item: `https://lurevi.in/categories/${categorySlug}` },
                  ],
                },
              ],
            }),
          }}
        />
      )}
      {/* Category Header for SEO & Users */}
      {finalCategory && (
        <header className="max-w-7xl mx-auto px-4 pt-6 pb-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight capitalize font-sans">
            {finalCategory.name} Digital Art Prints
          </h1>
          {finalCategory.description && (
            <p className="mt-2 text-sm sm:text-base text-gray-600 max-w-3xl leading-relaxed font-sans font-normal">
              {finalCategory.description}
            </p>
          )}
        </header>
      )}

      {/* Full interactive React page */}
      <NormalItemRouteHandlerClient 
        isCategoryPage={true} 
        initialCategory={finalCategory}
        initialProducts={products || []}
      />

      {/* Complete Category Product Links for Internal Discovery & Crawling */}
      {products.length > 8 && (
        <nav aria-label={`All ${finalCategory.name} prints`} className="max-w-7xl mx-auto px-4 pb-6 font-sans">
          <h2 className="text-sm font-semibold text-gray-800 mb-3">
            Explore All {finalCategory.name} Prints ({products.length})
          </h2>
          <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-gray-600">
            {products.map((p: any) => {
              const primaryCat = Array.isArray(p.categories) && p.categories.length > 0
                ? generateSlug(String(p.categories[0]))
                : categorySlug;
              const isClothing =
                p.gender === 'Men' || p.gender === 'Women' || p.gender === 'Unisex' ||
                (Array.isArray(p.categories) && p.categories.some((c: string) => /men|women|unisex|clothing/i.test(c)));
              const href = isClothing
                ? `/clothes/${generateSlug(p.title)}`
                : `/categories/${primaryCat}/${generateSlug(p.title)}`;
              return (
                <li key={p.id}>
                  <a href={href} className="hover:text-teal-800 hover:underline">
                    {p.title}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      {/* Category Explainer and Guide Section for Search Relevance */}
      {(() => {
        const explainer = categorySlug ? getCategoryExplainer(categorySlug) : null;
        if (!explainer) return null;
        return (
          <section className="max-w-7xl mx-auto px-4 py-8 my-8 bg-gray-50 border border-gray-100 rounded-2xl font-sans">
            <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-2">{explainer.title}</h2>
            <p className="text-sm text-gray-600 mb-4 leading-relaxed">{explainer.description}</p>
            <h3 className="text-sm font-semibold text-gray-800 mb-2">{explainer.benefitsTitle}</h3>
            <ul className="list-disc pl-5 text-xs sm:text-sm text-gray-600 space-y-1">
              {explainer.benefits.map((benefit, i) => (
                <li key={i}>{benefit}</li>
              ))}
            </ul>
          </section>
        );
      })()}
    </>
  );
}
